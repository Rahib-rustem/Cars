# Vision Pipeline

> Related: [DATA_MODEL §3.7](DATA_MODEL.md#task-catalogue) · [MODEL_LIFECYCLE](MODEL_LIFECYCLE.md) · [ADR-0007](adr/0007-detection-first-shared-backbone.md) · [ADR-0008](adr/0008-image-first-listing-form.md)

## 1. Purpose

The vision pipeline turns listing photos into structured facts:

1. **Is this really a vehicle, and what exactly is in the photo?** (object detection)
2. **Which part of the vehicle is shown, and how was the photo taken?** (view: front, rear, sides, the four
   corners, interior, dashboard, lights, wheels …; framing: whole vehicle, partial, close-up)
3. **Which vehicle is it?** (make → model → generation incl. restyling → year range, body type — always as catalogue ids, [CATALOG](CATALOG.md))
4. **What does it look like?** (exterior colour, later interior colour)
5. **Is the photo acceptable?** (quality, screenshots, watermarks, text/phone numbers in the image, plates)

These facts serve two products:
- **Moderation** (now): reject non-vehicle, unsafe or fraudulent photos with minimal admin work.
- **Image-first listing creation** (future, [ADR-0008](adr/0008-image-first-listing-form.md)): the seller
  uploads photos first and the form is pre-filled from them.

**Current priority: model training.** The image-first form is designed now so data and models are built
for it, but the form itself changes only when the models meet the release gates.

## 2. Per-image flow

```
image
 │
 ├─ S0  Technical checks (no ML): decode, size, blur (Laplacian variance), exposure, sha256/pHash duplicates
 │
 ├─ S1  Safety (whole image): image.nsfw, image.violence
 │
 ├─ S2  Object detection (whole image): image.detection
 │        classes: car, truck, bus, motorcycle, person, licence_plate*, text_region*, logo_watermark*
 │        → primary vehicle = largest box whose centre is in the central 60 % of the frame
 │        → primary crop (box + 10 % margin)                     (* = trained by us, later)
 │
 ├─ S3  Shared backbone on (a) whole image and (b) primary crop → embeddings
 │        heads on the whole-image embedding: image.view, image.quality
 │        heads on the crop embedding (exterior views only): image.make, image.model,
 │                                         image.generation, image.color, image.body_type
 │
 └─ S4  Post-processing: plate/face blurring (dataset copies; published photos via ADR-0013), OCR on text_region boxes (image.ocr)
```

### Listing-level aggregation (per snapshot)

| Output | Rule |
|---|---|
| `listing.is_vehicle` | At least one image with view ∈ exterior views and a vehicle detection above threshold |
| `listing.identity` | Confidence-weighted vote over exterior images for make/model/generation; hierarchical consistency enforced (model must belong to make) |
| `listing.color` | Vote over exterior images; top-2 kept when the margin is small |
| `listing.same_vehicle` | Pairwise embedding similarity of exterior crops; outlier image → "mixed vehicles" flag |
| `listing.seller_mismatch` | Predicted identity contradicts the seller's catalogue choice with high confidence |
| `listing.photo_coverage` | Which views are present (front, rear, side, dashboard, odometer …) → seller advice, cover choice |
| `listing.cover_suggestion` | Best front-3/4 exterior image by quality score |
| `listing.duplicate_photos` | Same pHash in another seller's listing → fraud signal |

## 3. Tasks and classes

### 3.1 `image.detection` — what is in the photo

- Start: pretrained **RT-DETR** or **D-FINE** (Apache-2.0) trained on COCO; uses COCO classes
  `car`, `truck`, `bus`, `motorcycle`, `person` without any training.
- Later fine-tune adds `licence_plate`, `text_region` (phone numbers written on paper or the car),
  `logo_watermark` — requires ~1 000–2 000 images with drawn boxes.
- `face`: pretrained face detector (permissive licence) for privacy blurring
  ([ADR-0013](adr/0013-face-and-plate-blurring.md)).
- **Not used:** Ultralytics YOLO (AGPL-3.0, see [ADR-0005](adr/0005-licensing-policy.md)).

### 3.2 `image.view` — which part of the vehicle (first model we train)

| Group | Classes |
|---|---|
| Exterior | `front`, `front_left`, `front_right`, `left`, `right`, `rear`, `rear_left`, `rear_right` |
| Interior | `dashboard`, `instrument_cluster` (odometer), `front_seats`, `rear_seats`, `trunk`, `roof_sunroof`, `steering_wheel_closeup` |
| Details | `engine_bay`, `wheel_rim`, `lights`, `badge`, `damage_closeup`, `undercarriage` |
| Other | `document`, `other_vehicle`, `not_vehicle` |

Notes:
- "left/right" means the **vehicle's** left/right (driver-side convention documented in the annotation guide).
- Horizontal-flip augmentation **must swap** left/right labels (`front_left ↔ front_right`, …).
- Labels: CLIP zero-shot pre-labels → human verification in Label Studio → fine-tune.
- Data needed: 200–500 verified images per class (~5–10 k images total).

### 3.3 `image.make`, `image.model`, `image.generation` — which vehicle

- Input: primary crop of exterior views only.
- Hierarchical heads: make → model (masked to the predicted make's models) → generation (masked to the model's generations).
  Output ids are always **our catalogue ids**.
- Year is not predicted directly: generation gives a year range (e.g. 2018–2021); restyling is a separate generation in our catalogue.
- Labels: the seller's catalogue choice (weak label, ~5–10 % noise) + admin corrections + annotator audit.
- Classes with < 50 listings are trained as `other` and the model abstains (no autofill) for them.
- Twins and rebadges (e.g. Chevrolet/Daewoo, Lada/Renault, Toyota/Lexus platform siblings) are tracked as
  known confusion pairs; abstain unless the badge is visible.
- Rollout order: make first, then models of the most frequent makes, then generations.

### 3.4 `image.color` — exterior colour

- Input: primary crop, exterior views. Classes = our catalogue colours.
- Labels: seller's colour choice. Known confusions (silver/grey, white/pearl, dark blue/black) → top-2 output.
- Edge cases: two-tone, wrapped/matte, dirty or snow-covered cars, night photos → abstain if low confidence.

### 3.5 `image.body_type`

- Input: primary crop. Classes = catalogue body types (sedan, hatchback, SUV, wagon, coupe, pickup, minivan …).
- Labels derived from the seller's catalogue modification (body type is known per modification).
- Also used as a consistency check for make/model predictions.

### 3.6 `image.quality`

- Classes: `ok`, `blurry`, `too_dark`, `screenshot`, `photo_of_screen`, `collage`, `watermark_other_site`, `stock_or_render`.
- S0 metrics handle blur/exposure without ML; the model covers the rest.

### 3.6a `image.framing` — how the photo was taken

- Classes: `full_vehicle`, `partial_vehicle` (vehicle cut by the frame), `closeup`, `multiple_vehicles`.
- Plus two light attributes from the same head: `setting` (`outdoor`, `indoor_showroom`, `indoor_other`)
  and `light` (`day`, `night_or_dark`).
- Derived from the detection box (position, size, truncation) + a small head; used for cover choice,
  seller photo advice and to weight images in `listing.identity` (full exterior views count most).

### 3.6b Product uses of view and framing (released per capability, [ADR-0012](adr/0012-capability-level-release.md))

- **`cover.auto_replace`**: when the seller's cover (thumbnail) photo is not a good exterior view
  (e.g. `trunk`, `rear`, `interior`, `closeup`, `not_vehicle`), the system uses the best
  `front`/`front_left`/`front_right` `full_vehicle` photo of the same listing instead. Never replaces with
  a photo of another listing; if no good front view exists, the seller's cover stays. Goes live only
  when the classes it uses pass their gates; until then it runs in shadow and is measured against the
  cover sellers and admins actually choose.
- Seller photo advice ("add a front photo") in the listing form, later (M8).

### 3.7 `image.ocr` (later)

- Text recognition on `text_region` and `instrument_cluster` crops: phone numbers in images (rule evasion),
  odometer reading vs. declared mileage.
- Engine: open OCR (licence-checked, e.g. PaddleOCR Apache-2.0).

### 3.8 Later tasks

`image.damage` (visible damage vs. "not damaged" claim), `image.interior_color`, `image.steering_side`.

## 4. Model design

One **shared image backbone** produces an embedding once per image/crop; small task heads sit on top
([ADR-0007](adr/0007-detection-first-shared-backbone.md)).

| Component | Choice | Licence |
|---|---|---|
| Detector | RT-DETR / D-FINE (COCO-pretrained) | Apache-2.0 |
| Backbone (phase 1) | OpenCLIP ViT-B/32 image encoder (frozen) | MIT |
| Backbone (later) | ConvNeXt-T / EVA-02 via `timm`, fine-tuned — weights checked individually | per model card |
| Heads | Linear / 2-layer MLP per task, trained on cached embeddings | ours |
| Safety | Separate NSFW classifier (different data domain) | Apache-2.0 |

Training approach in steps:
1. **Linear probe**: backbone frozen, embeddings cached once, heads trained in minutes on CPU/Mac.
2. **Partial fine-tune**: unfreeze the last blocks when probe accuracy plateaus (GPU, Runpod).
3. **Distillation/quantisation**: int8 ONNX for CPU serving, parity-tested.

Cost on CPU per image (target): detector ~60 ms + backbone ×2 (image + crop) ~80 ms + heads < 5 ms.
Backbone measured 2026-12-10 (CLIP ViT-B/32 LAION-2B, fp32, ONNX, 4 threads, dev Mac): ≈ 47 ms per
image. Full frames use the checkpoint's centre crop; vehicle crops are padded to a square instead, so a
wide car keeps its front and rear. The two modes are not interchangeable for a head.
Measured 2026-12-10 (RT-DETRv2-R18, fp32, 640 input, dev Mac): detector p50 ≈ 210 ms at 4 threads —
fine for nightly bootstrap; upload-time use waits for ML-VIS-01b (int8 / smaller input).
Note: on interior photos the COCO detector boxes the whole frame as a vehicle (often the wrong class);
interior vs exterior is decided by `image.view`, and the listing's vehicle category only from exterior photos.

## 5. Training data — where it comes from

| Source | Usable for | Constraint |
|---|---|---|
| Our listings (photos + seller choices) | all tasks | Main source; volume is currently low |
| Admin decisions | moderation labels | Automatic |
| Catalogue generation/modification photos (own data, [CATALOG §4](CATALOG.md#4-catalogue-knowledge-as-training-signal)) | make/model/generation reference images, restyling pairs | Only from verified catalogue versions |
| Annotators (Label Studio) | view, quality, golden sets, boxes | Time cost |
| Partner dealers' photo archives | make/model/colour/view | Only with written consent and a licence to use for training |
| Own photography (team at dealerships/markets) | view, make/model | Consent of the owner; plates blurred |
| Public datasets | only those with commercial licences | Stanford Cars, CompCars, VMMRdb are research/non-commercial → **not used** |
| Local-market bootstrap photos via the catalogue API ([ADR-0014](adr/0014-bootstrap-image-data.md)) | view, make/model/generation, colour, body type — local fleet | Training only; **no image stored anywhere** — processed in memory, only embeddings + labels kept; `source = bootstrap`; crop + mark masking; never published |

The bottleneck is data volume, not compute. The plan therefore starts with tasks that need little
data (view, colour, body type, make) and adds model/generation as listings accumulate.

## 6. Training order

| # | Task | Needs training? | Starts when |
|---|---|---|---|
| 1 | `image.detection` (COCO classes), `image.nsfw` | No — pretrained | Immediately |
| 2 | `image.view` | Yes — first own model | ~5 k verified images |
| 3 | `image.body_type`, `image.color` | Yes — seller labels | ~3 k listings |
| 4 | `image.quality` | Yes | ~2 k labelled images |
| 5 | `image.detection` + plate/text/logo | Yes — boxes | ~1–2 k boxed images |
| 6 | `image.make` | Yes | ≥ 50 listings for the top makes |
| 7 | `image.model`, `image.generation` | Yes | per model, ≥ 50 listings |
| 8 | `image.ocr`, `image.damage` | Yes | after 1–7 |

## 7. Future: image-first listing form

See [ADR-0008](adr/0008-image-first-listing-form.md). Summary:

```
1. Seller uploads photos (first step of the form)
2. Upload-time checks: safety, is-vehicle, quality → blocking only at very high confidence
3. Vision pipeline → listing-level identity, colour, body type, coverage
4. Form pre-filled with confidence-dependent UX:
     ≥ high threshold   → field filled, marked "detected from photos", seller can change
     medium             → top-3 suggestions, seller picks
     low / abstain      → field empty, normal catalogue picker
5. Seller confirms or corrects every pre-filled field
6. Corrections are stored as labels (strongest seller signal) → next training round
```

Rules: the seller always has the final word; nothing is published from predictions alone; the
old form remains available behind a flag until the new flow proves better (completion rate, time to
publish, correction rate).

Metrics that decide the switch: autofill acceptance rate per field, correction rate, form completion
time, listing completion rate, moderation reject rate.
