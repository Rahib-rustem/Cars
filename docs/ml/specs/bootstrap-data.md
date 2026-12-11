# Spec: Local-market bootstrap data (ML-BOOT-01)

- Status: Approved by the product owner 2026-12-09 (§13 answered)
- Decision: D-13, [ADR-0014](../adr/0014-bootstrap-image-data.md)
- Tasks: ML-BOOT-01…05 in [TODO](../TODO.md); cases BOOT-01…BOOT-11 in [CASES](../CASES.md)

## 1. Goal

Train the first vision models on photos of the **vehicles actually sold in Azerbaijan** before
Avtoline has enough listings of its own, without keeping any copy of those photos.

Success = the first capability (`cover.auto_replace`, using `image.view`) passes its gate on a
golden set made **only of our own users' photos**.

## 2. Scope

| In scope | Out of scope |
|---|---|
| Listing photos of the local market, read through the existing external catalogue API | Any public use of the photos (site, apps, catalogue, SEO) |
| Embeddings + labels for `image.view`, `image.make`/`model`/`generation`, `image.color`, `image.body_type` | Storing pixels, thumbnails or files anywhere |
| Weak labels from listing attributes, mapped to our catalogue | Text of third-party listings (descriptions, seller data, phones, prices) |
| Golden sets | Changing catalogue verify/sync code or its schedule |

## 3. Source

- **Endpoint**: the listings endpoint already known to the backend (`ExternalCatalogEndpoints.autosUrl()`,
  filtered by make and model, paginated). Base URL comes from config
  (`ML_BOOTSTRAP_SOURCE_BASE_URL`, env only), never hard-coded and never written to the DB or logs.
- **Fields read per listing**: make id, model id, year, body type, colour, fuel, transmission, photo
  list. Everything else in the response is ignored and not kept.
- **Discovery step** (first run, one request): confirm the photo field names and the number of photos
  per listing; record the result in §11 of this spec. No other request is made until this spec is
  approved.
- The catalogue's own generation photos are **not** fetched again — we already hold them (D-11).

## 4. Target list — what "local market" means

1. Take the make/model list with listing counts from the source (`ad_count` already exists in
   `vehicle_makes`; model-level counts come from the first page of each model query).
2. Sort models by listing count, most listed first. Collection goes down this list in phases (§5) and
   finally covers **every model** with listings at the source — the more photos processed, the better
   (product owner, 2026-12-09).
3. Within each model, split by generation (via year → our catalogue generation). Generations with
   fewer than 20 listings at the source are merged into the model level for training.
4. The ordered list is stored as `bootstrap_target_list_v1` and refreshed every 3 months; new models
   are appended at their rank.

## 5. Quotas

No total cap: more processed photos are better. Order and balance are controlled by phases.

| Phase | Models | Listings per model-generation | Purpose |
|---|---|---|---|
| A | top 50 by listing count | ≤ 150 (newest first) | ~80 k photos (≈ 11 per listing); enough for `image.view`; validates the pipeline end to end |
| B | models covering 90 % of listings | ≤ 300 | make/model/generation for the core market |
| C | every model with listings | all available | long tail; rare models reach ≥ 50 examples where the source has them |
| D (continuous) | all | new listings since the last run | keeps the data current |

- Photos per listing: all, ≤ 20 (different views of the same car — needed for `image.view`).
- Balance is handled at training time (class weights / sampling), not by dropping data.
- Each phase starts only after the previous phase's quality checks (§10) pass.

## 6. Processing (in memory only)

```
listing page ──► for each photo:
                  fetch bytes (in RAM, size cap 8 MB)
                  ├─ decode + sha256 (dedup; skip if seen)
                  ├─ detect vehicle (image.detection) → primary vehicle box
                  ├─ locate both source marks (fixed pixels, §11); other photo format → photo skipped
                  ├─ blur faces/plates (ADR-0013)
                  ├─ build 5 variants of the vehicle crop:
                  │    1 base crop  2 masked crop (mark region grey)  3 horizontal flip (left/right labels swapped)
                  │    4 crop jitter  5 random erasing
                  ├─ embed each variant (OpenCLIP ViT-B/32, ONNX; crop variants in `pad` mode)
                  ├─ full-frame embedding for image.view (`center_crop` mode)
                  └─ write embeddings + labels → discard bytes (buffer zeroed, never written to disk)
```

- No temp files: decoding works from `BytesIO`; the container has no writable volume for this job.
- Encoder modes are not interchangeable (cosine ≈ 0.65 between modes for the same photo): crop
  variants always use `pad`, `full_frame` always uses `center_crop`, and heads are trained and served
  with the same mode.
- Source marks: both are painted over with a flat colour on the full frame **before** anything is cut
  from it, so `masked`, `flip`, `jitter`, `erase` and `full_frame` can never show them. `base` is the
  only variant with the mark; it exists for the invariance gate (§10) and is never trained on.
- The flat patch is itself always in the same place. Own photos get the same patch at training time,
  and the source probe (§10) decides whether that is enough (ML-BOOT-05).
- Memory bound: at most 8 photos in flight per worker.

## 7. What is stored (`ml` schema, migration `0002`)

Three tables; the same photo found in two listings is stored once with two references (BOOT-03).

`bootstrap_photos` — one row per distinct photo:

| Column | Notes |
|---|---|
| `id` | UUID |
| `source` | always `bootstrap` (check constraint) |
| `sha256` | of the photo bytes, 32 bytes, unique (dedup) |
| `width`, `height` | > 0 |
| `vehicle_box` | 4 normalised coordinates, nullable |
| `mark_boxes` | 4 coordinates per source mark, two marks (migration `0004`; before: one `mark_box`) |
| `view_label`, `view_label_source` | `zero_shot` / `model` / `human`; both set or both null |
| `pipeline_version`, `fetched_at` | |

`bootstrap_photo_refs` — one row per occurrence of a photo in a source listing:

| Column | Notes |
|---|---|
| `source_ref_hash` | PK; HMAC-SHA256 of source listing id + photo index (resume; not reversible without the key) |
| `photo_id` | FK → `bootstrap_photos`, cascade delete |
| `make_id`, `model_id`, `generation_id`, `year`, `body_type`, `color`, `fuel`, `transmission` | our catalogue ids (text, as in Spring); null when unmapped |
| `catalogue_version`, `fetched_at` | |

`bootstrap_embeddings` — PK `(photo_id, variant, backbone)`: `variant`
(`base`/`masked`/`flip`/`jitter`/`erase`/`full_frame`), `backbone`, `vector` `halfvec(512)`, cascade delete.

Never stored: pixels, thumbnails, URLs, listing text, prices, seller data. A schema test fails if any
column could hold them (only the two 32-byte hash columns are binary).

## 8. Labels

- Make/model/year/body/colour/fuel/transmission from the listing → our catalogue through aliases
  ([ADR-0010](../adr/0010-catalogue-as-label-space.md)). Unmapped values stay null and are reported.
- Generation = our catalogue generation whose year range contains the year; if two generations overlap
  (restyling year), the label is left as "one of two" and excluded from generation training.
- View: CLIP zero-shot pre-label → a reviewed sample per class in Label Studio (photo fetched again
  on demand, shown, not stored) → linear probe.
- Seller-given attributes are weak labels: per-class noise is measured on a reviewed sample of 200.

## 9. Politeness and robustness

Revised 2026-12-10 after reading the catalogue scripts' experience with the same source: 2 s spacing
ended in 411 × HTTP 403 (2026-10-19), and ~3–4 k requests in a morning caused a soft block. The
original "1 request per second" of this spec would have blocked us and the catalogue checks (same IP).

- **One shared budget**: every request takes a slot from the throttle file the catalogue scripts use
  (`~/.cache/avtoline/source-throttle.json`, same state format and rules as
  `scripts/fetch-external-autocatalog.py`). Default pace: 6 s + random 0–4 s between requests
  (~8 s average), at most 450 requests per hour — for all processes together, catalogue checks included.
- **Catalogue checks come first** (2026-12-10). Our own limits are waited for inside the collector and
  never written to the shared file: after our request the next caller waits the checks' pace
  (`source-pace.json`), and when the hour's total reaches our cap the collector steps back until the
  hour ends. Before, both went into the shared slot and held the checks up. Simulated with both real
  throttles (checks at 950/h; requests per hour):

  | Collector | Checks | Collector requests |
  |---|---|---|
  | off | 950 | 0 |
  | before, cap 450 | 225 (−76 %) | 225 |
  | now, cap 450 (default) | 822 (−14 %) | 128 |
  | now, cap 200 | 893 (−6 %) | 57 |
  | now, cap 100 | 922 (−3 %) | 29 |

  `ML_BOOTSTRAP_HOURLY_CAP` sets the cap. Without running checks the collector gets the full cap.
- **Breaker**: the first 403/429/503 opens a shared cool-down (1 h; 12 h for a repeat within 24 h) for
  everyone and stops the run; no retries on a refusal.
- **Timeouts**: idle read 20 s and total deadline 30 s per request (stalled connections are a known
  pattern); timeouts and other 5xx are retried twice (10 s, 30 s), then the item is skipped.
- **Window**: around the clock by default (D-14, 2026-12-10; before: 01:00–07:00 Baku time).
  `ML_BOOTSTRAP_WINDOW_START` / `_END` narrow it (equal values = all day); `--ignore-window` only for an
  approved manual run. The pace and the hourly cap do not change.
- **Resume**: progress is saved per page; refs already stored are skipped as seen (BOOT-01).
- **Logging**: no addresses in logs, errors or the DB; only make/model ids and counts.

## 10. Quality checks per run

| Check | Target |
|---|---|
| Mapping rate to our catalogue (make/model) | ≥ 95 % |
| Duplicate rate (sha256) | reported |
| Vehicle detected in photo | reported per view class |
| No image bytes anywhere after the run (DB, R2, disk, logs scan) | 0 (BOOT-07) |
| No URL in DB or logs | 0 (BOOT-04) |
| Mark invariance on held-out sample (masked vs base embedding → same prediction) | > 99 % |
| Source probe (bootstrap vs own embeddings) | balanced accuracy ≤ 0.55 |

## 11. Discovery results

One request on 2026-12-09 (make Toyota, model Prius, page 1), processed in memory, nothing stored:

| Item | Result |
|---|---|
| Status | 200, JSON |
| Top-level fields | `ads_count` (total for the filter), `ads` (page), `vips`, `favorite_filter_id` |
| Listings per page | 24 |
| Photo fields | `photos` — list of image addresses (strings); `photo` — single cover |
| Photos per listing | 3–18 on the sample (median ≈ 11) |
| Label fields used | `make`, `model`, `year`, `category` (body), `color`, `fuel_type`, `gear`, `transmission` |
| Fields present but never read or kept | `contact`, `description`, `price*`, `region`, `uri`, `id` (only hashed, §7) and all others |

Consequences: `ads_count` gives model-level counts for the target list (§4) without extra crawling;
photos per listing are higher than assumed, so the per-listing cap is raised to 20 (§5).

### Source marks (2026-12-10)

Measured without any request, on 762 source photos already on the development machine (47 sizes):
averaging the high-pass signal cancels the scenes and leaves what is drawn on every photo.

| Mark | Size | Position |
|---|---|---|
| Centre | 252 × 46 px | from the image centre: x −126…126, y −22…24 |
| Corner | 94 × 20 px | from the bottom right corner: x −99…−5, y −31…−11 |

The offsets are identical in every size, so no detector is needed (`source_marks`, 4 px margin).
Outside the masked boxes no trace is left (≤ 4.7 × background noise; inside up to 36 ×). Known format:
photos scaled to fit 1024 × 768 (or 768 × 1024). Any other size is skipped and counted as failed,
never embedded unmasked.

## 12. Effort and cost

- Throughput is set by the shared budget, not by CPU: 450 requests/hour at most, shared with the
  catalogue checks (each photo = 1 request; listing pages add < 1 %).
  - Night window only (6 h): ≤ 2 700 photos per night → phase A (~80 k photos) ≈ 30 nights.
  - Around the clock (chosen, D-14): ≤ 10 800 photos per day → phase A ≈ 8 days. While the
    catalogue checks run: ~128 photos per hour (§9) → phase A ≈ 26 days.
- CPU per photo ≈ 0.5 s (detector ~210 ms + 6 embeddings), far below the ~8 s request spacing.
- Storage: vectors are stored as `halfvec` (float16, 1 KB each): ~6 KB per photo → ~480 MB for phase A,
  ~6 GB per million photos. Disk usage is alerted at 70 % of the DB volume; above that, `jitter` and
  `erase` variants are dropped first (re-creatable on a re-fetch).
- Known limitation until ML-VIS-07 / ML-VIS-12 exist: faces and plates are not yet blurred before
  embedding (no pixels are stored either way; ADR-0013 blurring is applied once the detectors exist,
  and embeddings made before that are re-computed or excluded from training).

## 13. Product-owner answers (2026-12-09)

1. Start with the most listed models, then cover all of them; the more photos processed, the better.
2. Nightly window 01:00–07:00 Baku time: accepted; replaced on 2026-12-10 by around the clock (D-14).
3. Phase A first (top 50 models), then extend: accepted.
