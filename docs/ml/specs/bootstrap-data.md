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
| A | top 50 by listing count | ≤ 150 (newest first) | ~30 k photos; enough for `image.view`; validates the pipeline end to end |
| B | models covering 90 % of listings | ≤ 300 | make/model/generation for the core market |
| C | every model with listings | all available | long tail; rare models reach ≥ 50 examples where the source has them |
| D (continuous) | all | new listings since the last run | keeps the data current |

- Photos per listing: all, ≤ 12 (different views of the same car — needed for `image.view`).
- Balance is handled at training time (class weights / sampling), not by dropping data.
- Each phase starts only after the previous phase's quality checks (§10) pass.

## 6. Processing (in memory only)

```
listing page ──► for each photo:
                  fetch bytes (in RAM, size cap 8 MB)
                  ├─ decode + sha256 (dedup; skip if seen)
                  ├─ detect vehicle (image.detection) → primary vehicle box
                  ├─ detect source-mark box (template/detector, ML-BOOT-04)
                  ├─ blur faces/plates (ADR-0013)
                  ├─ build 5 variants of the vehicle crop:
                  │    1 base crop  2 masked crop (mark region grey)  3 horizontal flip (left/right labels swapped)
                  │    4 crop jitter  5 random erasing
                  ├─ embed each variant (OpenCLIP ViT-B/32, ONNX) + full-frame embedding for image.view
                  └─ write embeddings + labels → discard bytes (buffer zeroed, never written to disk)
```

- No temp files: decoding works from `BytesIO`; the container has no writable volume for this job.
- Memory bound: at most 8 photos in flight per worker.

## 7. What is stored (`ml` schema)

`bootstrap_examples` — one row per photo:

| Column | Notes |
|---|---|
| `id` | UUID |
| `source` | always `bootstrap` |
| `source_ref_hash` | HMAC-SHA256 of the source listing id + photo index (resume and dedup; not reversible without the key) |
| `sha256` | of the photo bytes (dedup) |
| `width`, `height` | |
| `vehicle_box`, `mark_box` | normalised coordinates |
| `make_id`, `model_id`, `generation_id`, `year`, `body_type`, `color`, `fuel`, `transmission` | our catalogue ids; null when unmapped |
| `view_label`, `view_label_source` | `zero_shot` / `model` / `human` |
| `catalogue_version` | version used for mapping |
| `fetched_at`, `pipeline_version` | |

`bootstrap_embeddings` — one row per variant: `example_id`, `variant`
(`base`/`masked`/`flip`/`jitter`/`erase`/`full_frame`), `model_id` (backbone), `vector` (pgvector 512).

Never stored: pixels, thumbnails, URLs, listing text, prices, seller data.

## 8. Labels

- Make/model/year/body/colour/fuel/transmission from the listing → our catalogue through aliases
  ([ADR-0010](../adr/0010-catalogue-as-label-space.md)). Unmapped values stay null and are reported.
- Generation = our catalogue generation whose year range contains the year; if two generations overlap
  (restyling year), the label is left as "one of two" and excluded from generation training.
- View: CLIP zero-shot pre-label → a reviewed sample per class in Label Studio (photo fetched again
  on demand, shown, not stored) → linear probe.
- Seller-given attributes are weak labels: per-class noise is measured on a reviewed sample of 200.

## 9. Politeness and robustness

- **Rate**: one global budget of 1 request per second (listing pages and photos together), shared by
  all workers; run in a nightly window (01:00–07:00 Baku time).
- **Never in parallel with catalogue verification**: the job checks the catalogue jobs' lock and waits.
- **Timeouts**: connect 10 s; idle read 30 s (the known stalled-connection pattern); total per request
  60 s; retry with backoff (10 s, 30 s, 90 s), then skip the item.
- **Stop conditions**: HTTP 403/429 or 5 consecutive failures → stop the run and alert; no retries
  that increase the load.
- **Resume**: progress is the set of `source_ref_hash` already processed; a restart continues from there.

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

_To be filled after the single discovery request (photo field names, photos per listing, image sizes)._

## 12. Effort and cost

- Throughput: 1 req/s in a 6-hour window ≈ 21 k requests per night (photos + listing pages).
  Phase A (~30 k photos) ≈ 2 nights; each further 100 k photos ≈ 5 nights. CPU embedding ≈ 6 variants
  × ~25 ms ≈ 0.2 s per photo, within the window.
- Storage: vectors are stored as `halfvec` (float16, 1 KB each): ~6 KB per photo → ~180 MB for phase A,
  ~6 GB per million photos. Disk usage is alerted at 70 % of the DB volume; above that, `jitter` and
  `erase` variants are dropped first (re-creatable on a re-fetch).

## 13. Product-owner answers (2026-12-09)

1. Start with the most listed models, then cover all of them; the more photos processed, the better.
2. Nightly window 01:00–07:00 Baku time: accepted.
3. Phase A first (top 50 models), then extend: accepted.
