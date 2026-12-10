# ADR-0014: Bootstrap image data from the local market for training only

- Status: Accepted (product decision D-13, 2026-12-09)
- Supersedes: the dataset rule "no scraping of third-party sites" in [ADR-0005](0005-licensing-policy.md)
  for **vehicle photos used in training**; every other rule of ADR-0005 stays.
- Related: [ADR-0006](0006-data-ownership.md), [ADR-0010](0010-catalogue-as-label-space.md),
  [ADR-0012](0012-capability-level-release.md), [ADR-0013](0013-face-and-plate-blurring.md)

## Context

Avtoline has few listings yet, so our own photos cannot train vision models for the Azerbaijani market
(which makes, models, generations and photo styles are common here). The global catalogue gives the
label space, but not enough real photos of the local fleet. The product owner decided to start
training with vehicle photos of the local market obtained through the existing catalogue API, and
to move to our users' photos as they accumulate.

The product owner was informed that this carries legal risk (copyright of the photos, the source's
terms of use) that does not disappear because the photos are never published, and accepted it.

## Decision

1. **Purpose limit**: bootstrap photos are used only to train and evaluate models. They are never
   shown on the site or in apps, never served from a public path, never used as catalogue or
   listing images.
2. **Source**: fetched through the existing catalogue API. The catalogue verify/sync code is not
   changed; the collector is a separate ML job (rate-limited, resumable).
3. **No image is ever stored** — not in the DB, not in R2, not on disk, not in backups or logs. Each
   photo is processed in memory and discarded within the same job step:
   fetch → detect vehicle → crop → mask source mark → augment → embed → **discard the bytes**.
   The source mark is never removed or altered on any file, because no file is kept.
4. **What is stored** (`ml` schema): embedding vectors (pgvector) for 4–6 augmented variants per photo
   (crop jitter, horizontal flip with left/right labels swapped, mark-masked and unmasked), labels
   mapped to catalogue ids, vehicle and mark boxes, sha256 (dedup), size, `fetched_at` and
   `source = bootstrap`. Never an external URL; never pixels or thumbnails.
5. **Provenance**: every row carries `source = bootstrap`; catalogue reference photos (D-11) carry
   their own tag, so every training example can be traced and excluded.
6. **The model must not learn the source mark**: embeddings are taken from the vehicle crop, the mark
   region inside the crop is masked before embedding, random erasing is applied, and our own users'
   photos are mixed in as they arrive.
7. **Labelling**: when an annotator needs to see a bootstrap photo, it is fetched again on demand,
   shown in memory and not stored. If it is no longer available at the source, the example stays
   with its existing labels or is dropped.
8. **Release gates** (in addition to the capability gates of ADR-0012) — a model trained with
   bootstrap data is released only if:
   - **mark invariance**: prediction for the masked and the unmasked embedding of the same photo
     differs on < 1 % of a held-out sample;
   - **source probe**: a linear probe on the model's embeddings cannot tell bootstrap from own photos
     better than chance + 5 pp (balanced accuracy ≤ 0.55);
   - **own-photo check**: the capability's gate is met on a golden set made only of our users' photos.
9. **Limits accepted**: no backbone fine-tuning on bootstrap data (embeddings only). Backbone
   fine-tuning (ML-VIS-11) uses only our own photos. A backbone change requires re-fetching and
   re-embedding; photos no longer at the source are lost to that run.
10. **Transition**: the share of bootstrap data is reported per model version. As own data per class
   reaches the minimum ([MODEL_LIFECYCLE §2](../MODEL_LIFECYCLE.md#minimum-data-before-training-a-task)),
   training for that class shifts to own photos.

## Consequences

- Vision work can start before our own listing volume exists, focused on the local market.
- No copies of third-party photos exist anywhere in our systems; exposure is limited to processing.
- Extra pipeline steps: in-memory detector crop, mark masking, multi-variant embedding, invariance and
  source-probe tests.
- Fine-grained tasks (generation, restyling) reach their ceiling sooner on bootstrap data; they rely on
  own photos and catalogue reference photos to go further.
- The legal risk is accepted by the product owner; if it materialises, the provenance tag allows every
  bootstrap embedding and every model version trained on it to be identified and retired.
- `image.quality` class `watermark_other_site` must be trained only on labelled examples, not on the
  bootstrap set as a whole, so the source mark is not learnt as "normal".

## Alternatives considered

- **Remove the source mark from the image (inpainting)**: rejected — removing ownership marks is a
  separate legal problem and hides provenance.
- **Store the original files privately in R2**: allows backbone fine-tuning and easier labelling,
  but keeps copies of third-party photos. Rejected by the product owner.
- **Wait for own data only**: too slow for the local market. Rejected.
