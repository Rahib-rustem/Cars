# ML Data Model

> Related: [ARCHITECTURE](ARCHITECTURE.md) · [API_CONTRACT](API_CONTRACT.md) · [CASES](CASES.md) · [ADR-0006](adr/0006-data-ownership.md)

## 1. Principles

1. **Separate ownership.** The `public` schema belongs to Spring (Flyway). The `ml` schema belongs to
   the ML service (Alembic). The ML service **does not read** `public` tables; everything it needs
   arrives in outbox events (event-carried state transfer), so Spring schema changes cannot break ML.
2. **Append-only.** Snapshots, labels and predictions are never updated; corrections are new rows
   (`superseded_by`). The single exception is erasure.
3. **Everything is versioned**: model, dataset, label taxonomy and preprocessing. Every prediction
   references all of them.
4. **Content-addressed media.** Files are identified by `sha256`; an image used by a thousand listings is stored once.
5. **Privacy by design.** Phones/e-mails/URLs in text are masked before storage; sellers are stored
   only as a pseudonym (`seller_key`); an erasure event removes every trace.
6. **Time is always `timestamptz` in UTC.** Own IDs are `uuid` v7 (time-ordered); Spring IDs are stored as `bigint`.

## 2. `public` schema (owned by Spring)

### `ml_outbox_events`

| Column | Type | Null | Notes |
|---|---|---|---|
| `id` | `uuid` PK | no | Event id = idempotency key |
| `event_type` | `varchar(64)` | no | `listing.submitted`, `moderation.decided`, `admin.decided`, `listing.erased`, `user.erased` |
| `schema_version` | `smallint` | no | Event schema version ([API_CONTRACT](API_CONTRACT.md)) |
| `aggregate_id` | `bigint` | no | `car_id` or `user_id` |
| `payload` | `jsonb` | no | Conforms to the JSON Schema |
| `occurred_at` | `timestamptz` | no | When it happened in Spring |
| `created_at` | `timestamptz` | no | default `now()` |
| `processed_at` | `timestamptz` | yes | Set by ML after processing |
| `attempts` | `int` | no | default 0 |
| `last_error` | `text` | yes | Last error (truncated, no PII) |

Indexes: partial `(created_at) WHERE processed_at IS NULL` (the queue), `(aggregate_id, occurred_at)`.
Retention: processed rows deleted after 30 days (Spring scheduled job).
Privileges: only Spring inserts; the ML DB role has `SELECT` and `UPDATE (processed_at, attempts, last_error)` only.

## 3. `ml` schema

### 3.1 ER diagram

```mermaid
erDiagram
  ingest_events ||--o| listing_snapshots : creates
  listing_snapshots ||--o{ snapshot_media : contains
  media_assets ||--o{ snapshot_media : ""
  media_assets ||--o{ video_frames : "video to frames"
  media_assets ||--o{ media_crops : "detected boxes"
  media_assets ||--o{ media_embeddings : ""
  listing_snapshots ||--o{ labels : "subject=snapshot"
  media_assets ||--o{ labels : "subject=media"
  model_versions ||--o{ predictions : ""
  listing_snapshots ||--o{ ml_decisions : ""
  dataset_versions ||--o{ dataset_items : ""
  dataset_versions ||--o{ model_versions : "trained on"
  tasks ||--o{ model_versions : ""
  tasks ||--o{ labels : ""
```

### 3.2 `ingest_events` — intake journal

| Column | Type | Notes |
|---|---|---|
| `event_id` | `uuid` PK | Outbox `id`; **unique** → a replayed event is never written twice |
| `event_type` | `text` | |
| `schema_version` | `smallint` | |
| `aggregate_id` | `bigint` | |
| `occurred_at` | `timestamptz` | |
| `received_at` | `timestamptz` | |
| `status` | enum `ingest_status` | `RECEIVED`, `PROCESSED`, `SKIPPED_STALE`, `FAILED`, `DEAD` |
| `error` | `text` | |

The raw payload is not stored here (duplication and PII); the snapshot tables are its normalised form.

### 3.3 `listing_snapshots` — frozen copy of a listing

| Column | Type | Null | Notes |
|---|---|---|---|
| `id` | `uuid` PK | | |
| `car_id` | `bigint` | no | Spring id |
| `revision` | `int` | no | Submission counter of the listing (provided in the payload) |
| `event_id` | `uuid` FK → `ingest_events` | no | |
| `seller_key` | `char(64)` | no | `HMAC-SHA256(secret, user_id)` — pseudonym |
| `seller_type` | enum | no | `PRIVATE`, `DEALER` |
| `submitted_at` | `timestamptz` | no | |
| `make_id`, `model_id`, `generation_id`, `modification_id` | `text` | yes | Catalogue ids (seller's choice) |
| `make_name`, `model_name` | `text` | yes | Names as sent by Spring |
| `catalogue_version` | `char(64)` | yes | Catalogue version used to resolve ids ([CATALOG](CATALOG.md)) |
| `resolution` | enum | no | `exact`, `alias`, `unresolved` — unresolved names give no identity label |
| `year` | `smallint` | yes | |
| `body_type`, `color`, `fuel_type`, `transmission`, `drivetrain` | `text` | yes | |
| `mileage_km` | `int` | yes | Miles converted to km |
| `price_amount` | `numeric(14,2)` | yes | |
| `price_currency` | `char(3)` | yes | |
| `price_azn` | `numeric(14,2)` | yes | At the submission-time exchange rate |
| `condition_flags` | `jsonb` | no | `hasHit`, `painted`, `forParts` … |
| `description_masked` | `text` | yes | Phones/e-mails/URLs replaced by `<PHONE>`, `<EMAIL>`, `<URL>` |
| `description_lang` | `text` | yes | `az`, `ru`, `en`, `mixed`, `unknown` |
| `text_hash` | `char(64)` | yes | sha256 of the masked text (duplicate-text detection) |
| `erased_at` | `timestamptz` | yes | Set on erasure; text columns nulled |

Unique: `(car_id, revision)`. Indexes: `(seller_key)`, `(make_id, model_id)`, `(submitted_at)`.

**Why snapshots?** A listing can be edited after a decision. A label ("admin rejected") belongs to
the **submitted revision**, not to whatever the listing looks like now.

### 3.4 `media_assets` — content-addressed files

| Column | Type | Null | Notes |
|---|---|---|---|
| `id` | `uuid` PK | | |
| `sha256` | `char(64)` | no | **Unique**; hash of the original bytes |
| `phash` | `bigint` | yes | 64-bit perceptual hash (near-duplicates) |
| `kind` | enum | no | `IMAGE`, `VIDEO`, `VIDEO_FRAME` |
| `mime` | `text` | no | From magic bytes (file names are not trusted) |
| `width`, `height` | `int` | yes | After EXIF orientation |
| `duration_ms` | `int` | yes | Video only |
| `bytes` | `bigint` | no | |
| `storage_key` | `text` | yes | `ml-dataset/media/<sha256[0:2]>/<sha256>.<ext>`; NULL = not copied yet |
| `status` | enum | no | `PENDING`, `READY`, `UNREADABLE`, `MISSING_SOURCE`, `ERASED` |
| `first_seen_at` | `timestamptz` | no | |
| `erased_at` | `timestamptz` | yes | |

Near-duplicate lookup by Hamming distance: `bit_count(phash # $1) <= 6` (with a BK-tree in the application if volume requires).

### 3.5 `snapshot_media`

| Column | Type | Notes |
|---|---|---|
| `snapshot_id` | `uuid` FK | |
| `asset_id` | `uuid` FK | |
| `position` | `smallint` | Order in the listing (0 = cover) |
| `source_s3_key` | `text` | Spring's R2 key (to download from) |
| PK | `(snapshot_id, position)` | |

### 3.6 `video_frames`

| Column | Type | Notes |
|---|---|---|
| `video_asset_id` | `uuid` FK | |
| `frame_index` | `smallint` | |
| `timestamp_ms` | `int` | |
| `frame_asset_id` | `uuid` FK → `media_assets(kind=VIDEO_FRAME)` | |
| `extractor_version` | `text` | Version of the frame-sampling algorithm |
| PK | `(video_asset_id, extractor_version, frame_index)` | |

### 3.7 `tasks`

| Column | Type | Notes |
|---|---|---|
| `code` | `text` PK | see catalogue below |
| `subject_kind` | enum | `MEDIA`, `SNAPSHOT` |
| `label_schema` | `jsonb` | JSON Schema of the label value |
| `taxonomy_version` | `int` | Bumped whenever classes change |
| `description` | `text` | |

#### Task catalogue

| Code | Subject | Classes / output (taxonomy v1) | Starts |
|---|---|---|---|
| `image.detection` | MEDIA | boxes: `car`, `truck`, `bus`, `motorcycle`, `person`; later `licence_plate`, `text_region`, `logo_watermark` | pretrained, now |
| `image.nsfw` | MEDIA | `safe`, `suggestive`, `explicit` | pretrained, now |
| `image.violence` | MEDIA | `safe`, `weapon`, `gore` | pretrained, now |
| `image.view` | MEDIA | 8 exterior + 7 interior + 6 detail views, `document`, `other_vehicle`, `not_vehicle` ([VISION_PIPELINE §3.2](VISION_PIPELINE.md#32-imageview--which-part-of-the-vehicle-first-model-we-train)) | first trained model |
| `image.body_type` | MEDIA (crop) | catalogue body types | trained |
| `image.color` | MEDIA (crop) | catalogue colours (top-2) | trained |
| `image.quality` | MEDIA | `ok`, `blurry`, `too_dark`, `screenshot`, `photo_of_screen`, `collage`, `watermark_other_site`, `stock_or_render` | trained |
| `image.make` | MEDIA (crop) | catalogue `make_id` + `other` | trained |
| `image.model` | MEDIA (crop) | catalogue `model_id` (masked by make) + `other` | trained |
| `image.generation` | MEDIA (crop) | catalogue `generation_id` (masked by model) | trained |
| `image.framing` | MEDIA | `full_vehicle`, `partial_vehicle`, `closeup`, `multiple_vehicles` + `setting`, `light` | trained |
| `image.ocr` | MEDIA (box) | recognised text + type (`phone`, `odometer`, `other`) | later |
| `image.damage`, `image.interior_color` | MEDIA | — | later |
| `video.*` | MEDIA (VIDEO) | aggregate of frame results for each image task | with image tasks |
| `text.topic` | SNAPSHOT | `vehicle_ad`, `off_topic` | trained |
| `text.toxicity` | SNAPSHOT | `ok`, `insult`, `sexual`, `violence`, `hate` (multi-label) | trained |
| `text.fraud` | SNAPSHOT | `ok`, `suspicious` | later |
| `text.contact_evasion` | SNAPSHOT | `none`, `phone`, `messenger`, `link`, `obfuscated` | trained ([TEXT_PIPELINE](TEXT_PIPELINE.md)) |
| `text.entities` | SNAPSHOT | spans → catalogue ids / values (make, model, generation code, year, engine, mileage, price, colour, option, damage part) | trained |
| `text.condition_claims` | SNAPSHOT | multi-label claims (accident-free, painted/replaced parts, customs, owners, service) | trained |
| `text.options` | SNAPSHOT | catalogue `EXTRA` ids | trained |
| `text.consistency` | SNAPSHOT | contradictions with form/photos + reason | aggregate |
| `text.quality` | SNAPSHOT | `informative`, `too_short`, `copy_paste_template`, `keyword_spam` | trained |
| `search.slots` | QUERY | filter slots → existing search parameters ([SEARCH](SEARCH.md)) | trained |
| `search.attributes` | QUERY | vague wishes (`ECONOMICAL`, `FAMILY`, …) → curated filter templates | trained |
| `search.embedding` | QUERY / SNAPSHOT | vector for semantic re-ranking | trained |
| `listing.identity` | SNAPSHOT | aggregated make/model/generation + confidence | aggregate |
| `listing.color`, `listing.photo_coverage`, `listing.same_vehicle`, `listing.seller_mismatch` | SNAPSHOT | see [VISION_PIPELINE §2](VISION_PIPELINE.md#listing-level-aggregation-per-snapshot) | aggregate |
| `listing.moderation` | SNAPSHOT | `approve`, `reject`, `review` + reason codes | aggregate |
| `listing.price` | SNAPSHOT | regression on `price_azn` | later |

Interior, detail and document views are **not violations** — they are legitimate in a car listing.
"Not a vehicle" is decided at listing level: no image has an exterior view with a vehicle detection → suspicious.

### 3.7a `media_crops` and `media_embeddings`

`media_crops`: `id` uuid PK, `asset_id` FK, `detection_prediction_id` FK → `predictions`, `class`, `box`
(`x1,y1,x2,y2` normalised 0–1), `score`, `is_primary` bool, `crop_asset_id` FK → `media_assets` (derived JPEG, optional).
Unique `(detection_prediction_id, box)`; at most one `is_primary` per `(asset_id, detection_prediction_id)`.

`media_embeddings`: `subject_id` (asset or crop), `backbone_version` text, `vector` `halfvec(512)` (pgvector, float16),
`created_at`. PK `(subject_id, backbone_version)`. HNSW index for similarity search (duplicates, same-vehicle,
active learning). A backbone change produces a new `backbone_version`; old rows are dropped after migration.

### 3.7b Bootstrap training data (`bootstrap_photos`, `bootstrap_photo_refs`, `bootstrap_embeddings`)

Local-market photos processed in memory only ([ADR-0014](adr/0014-bootstrap-image-data.md)). Columns
and constraints: [specs/bootstrap-data.md §7](specs/bootstrap-data.md#7-what-is-stored-ml-schema-migration-0002).
No pixels, files or URLs; vectors are `halfvec(512)` (float16). Requires pgvector, created once by the DB
owner in `ml/sql/create_ml_role.sql`; the Postgres image is `postgres:16-alpine` + pgvector built from
`ml/docker/postgres/Dockerfile` (same base as production, so the data directory stays compatible).

### 3.8 `labels` — multi-source labels

| Column | Type | Null | Notes |
|---|---|---|---|
| `id` | `uuid` PK | | |
| `task_code` | `text` FK | no | |
| `taxonomy_version` | `int` | no | |
| `subject_kind` | enum | no | `MEDIA`, `SNAPSHOT` |
| `subject_id` | `uuid` | no | `media_assets.id` or `listing_snapshots.id` |
| `value` | `jsonb` | no | Conforms to `label_schema` (e.g. `{"class":"front_left"}`) |
| `source` | enum `label_source` | no | see below |
| `source_ref` | `text` | yes | e.g. `ai_moderation_events.id`, annotator pseudonym, model version |
| `confidence` | `real` | yes | Source's own confidence (LLM/model) |
| `created_at` | `timestamptz` | no | |
| `superseded_by` | `uuid` FK → `labels` | yes | Set when the same source changes its mind |

Indexes: `(task_code, subject_id)`, `(source)`.

#### Label sources and precedence

| `source` | From | Rank | Notes |
|---|---|---|---|
| `ADMIN` | Admin approve/reject | 1 (highest) | Source of truth; admins make mistakes too → audit sampling |
| `ANNOTATOR` | Manual labelling in Label Studio | 2 | The golden set is built only from these (2 annotators + agreement) |
| `LLM` | Gemini/OpenAI decision | 3 | Noisy; down-weighted in training |
| `SELLER` | Make/model/colour chosen by the seller | 4 | For `image.make_model`; expect ~5–10 % noise |
| `MODEL` | Bootstrap model (CLIP zero-shot) | 5 | Initial labels only; never treated as truth |

**Effective label** (`ml.effective_labels` view): for each `(task, subject)`, the highest-ranked
non-superseded label. Disagreement at the same rank → `CONFLICT`: excluded from training and sent
to the annotation queue.

### 3.9 `model_versions` — model registry

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` PK | |
| `task_code` | `text` FK | |
| `name` | `text` | e.g. `image-view-clip-vitb32-probe` |
| `version` | `text` | SemVer: MAJOR = taxonomy or input change |
| `artifact_key` | `text` | `ml-models/<task>/<version>/model.onnx` |
| `artifact_sha256` | `char(64)` | Verified on load |
| `preprocess_version` | `text` | |
| `base_model` | `text` | e.g. `openclip/ViT-B-32/laion2b_s34b_b79k` |
| `base_license` | `text` | SPDX id, e.g. `MIT` ([ADR-0005](adr/0005-licensing-policy.md)) |
| `dataset_version_id` | `uuid` FK | NULL for zero-shot models |
| `metrics` | `jsonb` | Golden-set results |
| `thresholds` | `jsonb` | Per-class decision thresholds |
| `status` | enum | `TRAINED`, `SHADOW`, `ASSIST`, `AUTO`, `RETIRED`, `REJECTED` |
| `created_at`, `promoted_at`, `retired_at` | `timestamptz` | |
| `promoted_by` | `text` | Who approved the promotion |

Invariant: at most **one** `ASSIST` or `AUTO` model per `task_code` (partial unique index). Several `SHADOW` models are allowed.

### 3.10 `predictions`

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` PK | |
| `model_version_id` | `uuid` FK | |
| `subject_kind`, `subject_id` | | |
| `input_hash` | `char(64)` | Hash of input + preprocess version (recompute, caching) |
| `output` | `jsonb` | Scores for all classes |
| `top_class` | `text` | |
| `top_score` | `real` | |
| `latency_ms` | `int` | |
| `created_at` | `timestamptz` | |

Unique: `(model_version_id, subject_id, input_hash)` → the same prediction is never stored twice.
Partitioned monthly by `created_at`; retained 18 months.

### 3.11 `ml_decisions` — listing-level ML decision

| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` PK | |
| `snapshot_id` | `uuid` FK | |
| `policy_version` | `text` | Version of the decision policy (domain code) |
| `decision` | enum | `APPROVE`, `REJECT`, `REVIEW`, `FAILED` (same as Spring's enum) |
| `reason_codes` | `text[]` | Mapped to Spring `RejectionReasons` codes |
| `mode` | enum | `SHADOW`, `ASSIST`, `AUTO` |
| `prediction_ids` | `uuid[]` | Predictions the decision was based on |
| `created_at` | `timestamptz` | |

### 3.12 Statistics

`ml.decision_comparison` (materialized view, refreshed every 15 min): `snapshot_id`, `ml_decision`,
`llm_decision`, `admin_decision`, `agree_ml_llm`, `agree_ml_admin`, `submitted_at`, `seller_type`.
The dashboard is built on it ([OPERATIONS §3](OPERATIONS.md#3-monitoring)).

### 3.13 Dataset versions

`dataset_versions`: `id`, `task_code`, `taxonomy_version`, `created_at`, `cutoff_at` (data up to this instant only),
`split_seed`, `manifest_key` (R2: `ml-dataset/manifests/<task>/<id>.parquet`), `manifest_sha256`,
`counts jsonb` (class × split), `label_policy jsonb` (which sources, which weights), `status` (`BUILDING`, `FROZEN`).

`dataset_items`: `dataset_version_id`, `subject_id`, `split` (`TRAIN`, `VAL`, `TEST`, `GOLDEN`), `label jsonb`,
`label_source`, `weight real`, `tombstoned_at` (after erasure). PK `(dataset_version_id, subject_id)`.

**Split rules (to prevent leakage):**
- Splits are **grouped by seller** (`seller_key`): all of a seller's listings land in one split.
- Near-duplicates (`phash` Hamming ≤ 6) form a cluster and land in the same split.
- `GOLDEN` is separate, human-verified and **frozen**; it is never used for training.
- Splits are deterministic: `hash(seller_key, split_seed) mod 100`.

### 3.14 `erasure_log`

`id`, `event_id`, `scope` (`LISTING`, `USER`), `aggregate_id`, `requested_at`, `completed_at`,
`counts jsonb` (snapshots, labels, predictions, files removed), `status`.
Only the subject id is kept (proof of erasure); no personal data.

## 4. R2 layout

```
<listing bucket>/…                          Spring's listing files (ML reads only)
ml-dataset/media/<ab>/<sha256>.<ext>        Dataset copies (content-addressed)
ml-dataset/manifests/<task>/<dataset_id>.parquet
ml-models/<task>/<version>/model.onnx
ml-models/<task>/<version>/model-card.md    Model card (data, metrics, licence, limitations)
ml-models/<task>/<version>/metrics.json
```

Buckets: prod `avtoline-media` (separate prefixes), dev `avtoline-media-dev`. `ml-*` prefixes are
**never served** through the public domain (blocked by a Cloudflare rule).

## 5. Data lifecycle and retention

| Data | Retention | Removed by |
|---|---|---|
| Processed outbox rows | 30 days | automatic |
| `ingest_events` | 180 days | automatic |
| Snapshots, labels | Until the listing/account is deleted | erasure event |
| Media copies | While referenced by a snapshot | ref count 0 → deleted |
| Predictions | 18 months (partition drop) | automatic |
| Frozen dataset manifests | While a model trained on them is in use | tombstones; absent from next version |
| Model artefacts | 12 months after `RETIRED` | manual |

**Open legal question:** may a model already trained on since-deleted data be kept? Current plan: keep
the model; the data is excluded from the next training run. Requires legal sign-off ([TODO ML-OPS-04](TODO.md)).

## 6. Invariants (enforced by tests)

1. `ingest_events.event_id` is unique; one event can never create two snapshots.
2. `listing_snapshots (car_id, revision)` is unique.
3. At most one `ASSIST|AUTO` model per task.
4. A subject in a `GOLDEN` split never appears in any `TRAIN|VAL` split (across all dataset versions).
5. A `seller_key` appears in only one split within a dataset version.
6. A snapshot with `erased_at` set has NULL text columns and receives no new predictions.
7. `predictions.model_version_id` never references a `REJECTED` model (at write time).
8. `labels.value` always validates against `tasks.label_schema` (checked before insert).
