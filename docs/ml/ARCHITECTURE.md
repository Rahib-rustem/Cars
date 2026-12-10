# ML Architecture

> Related: [DATA_MODEL](DATA_MODEL.md) · [API_CONTRACT](API_CONTRACT.md) · [ADRs](adr/)

## 1. Context

Today moderation lives entirely in Spring Boot (`backend/src/main/java/com/cars/ai/ListingModerationService.java`):

```
submit → RULES (ListingRuleChecker) → price outlier → SAFETY (OpenAI moderation)
       → POLICY (Gemini; OpenAI fallback) → TRUST_GATE → ACTIVE | PENDING_REVIEW | REJECTED
```

Every stage writes its outcome to `ai_moderation_events` (`stage`, `decision`, `provider`,
`reason_codes`, `raw_json`). Admin decisions land in the same table with `stage=ADMIN`. Listing
photos and videos are in `car_media` (`s3_key`, `media_type` = `IMAGE|VIDEO`); the files are in R2.

The ML system attaches **alongside** this pipeline without changing it.

## 2. Components

```mermaid
flowchart LR
  subgraph Spring["backend (Spring Boot, existing)"]
    MOD[ListingModerationService]
    ADM[Admin decisions]
    DEL[Listing / account deletion]
    OB[(ml_outbox_events<br/>public schema)]
    PROXY[AdminMlController<br/>stats proxy]
  end

  subgraph ML["ml (Python, new)"]
    CONS[outbox consumer]
    Q[(Redis / Celery)]
    WRK[inference worker]
    API[ml-api<br/>FastAPI, internal]
    DB[(Postgres<br/>ml schema)]
  end

  R2[(R2<br/>listing media · ml-dataset/ · ml-models/)]
  TRAIN[Training<br/>Mac / Runpod, offline]
  ADMINUI[Admin panel<br/>accuracy dashboard]

  MOD -- same TX, savepoint --> OB
  ADM -- same TX, savepoint --> OB
  DEL -- same TX, savepoint --> OB
  OB -- SKIP LOCKED poll --> CONS
  CONS --> DB
  CONS --> Q --> WRK
  WRK -- read --> R2
  WRK -- dataset copy --> R2
  WRK --> DB
  API --> DB
  PROXY -- HTTP + internal token --> API
  ADMINUI --> PROXY
  TRAIN -- read manifests --> R2
  TRAIN -- write artefacts --> R2
  WRK -- load active models --> R2
```

| Component | Process | Responsibility | Scaling |
|---|---|---|---|
| `ml-api` | Uvicorn (FastAPI) | Internal read API (stats, predictions, model registry), health, metrics; synchronous checks in phase 2 | Stateless, N replicas |
| `ml-consumer` | Python process | Reads outbox events, writes them idempotently, enqueues Celery tasks | 1 active (leader via Postgres advisory lock) |
| `ml-worker` | Celery worker | Media download, normalisation, dedup, inference, dataset copies | Concurrency = CPU cores |
| `ml-beat` | Celery beat | Periodic jobs: stats aggregation, drift metrics, retention cleanup | Exactly 1 |
| Training | CLI (`ml/training`) | Build dataset versions, train, evaluate, export ONNX, register | Offline, GPU |

## 3. End-to-end flows

### 3.1 Listing submitted → shadow prediction (phase 1)

```mermaid
sequenceDiagram
  participant S as Spring (CarService)
  participant M as ListingModerationService
  participant O as ml_outbox_events
  participant C as ml-consumer
  participant W as ml-worker
  participant R as R2
  participant D as ml schema

  S->>M: moderateAfterSubmitAsync(carId)
  M->>M: RULES → SAFETY → POLICY → TRUST_GATE
  M->>O: INSERT listing.submitted (snapshot) [same TX, savepoint]
  M->>O: INSERT moderation.decided (per stage) [same TX, savepoint]
  C->>O: SELECT … FOR UPDATE SKIP LOCKED
  C->>D: ingest_events (unique event_id) + listing_snapshots + labels(LLM)
  C->>W: Celery: process_snapshot(snapshot_id)
  W->>R: GET objects (s3_key)
  W->>W: decode, EXIF, sha256, pHash, video frames
  W->>R: PUT ml-dataset/media/<sha256> (new only)
  W->>W: ONNX inference (assist/auto + shadow models)
  W->>D: predictions + ml_decision (shadow)
  C->>O: processed_at = now()
```

Rules:
- **ML is an observer only.** The existing flow (create, rules/Gemini moderation, admin decision,
  deletion, API responses, UI) is unchanged; ML never blocks, delays or alters an outcome.
- Spring's moderation outcome **never** waits for or depends on ML.
- The outbox write is one INSERT in the moderation transaction, isolated by a savepoint: if the
  moderation rolls back, the event goes with it; if the INSERT fails, only the savepoint rolls back,
  the failure is logged and counted, and moderation commits exactly as it would without ML
  ([ADR-0009](adr/0009-observer-only-integration.md)). There is no network call.
- With `app.ml.outbox.enabled=false` (default) the publisher does nothing at all.
- If ML is down, events accumulate in the outbox and are processed in order when it returns.

### 3.2 Admin decision → label

```
Admin approve/reject → ai_moderation_events(stage=ADMIN) + outbox admin.decided [same TX, savepoint]
→ consumer → labels(source=ADMIN, subject=snapshot) → stats refreshed
```

The admin decision is the **strongest label** (source of truth). If an admin later reverses it,
the new label supersedes the old one via `superseded_by`; history is never deleted.

### 3.3 Listing / account deleted → erasure

```
Spring deletes → outbox listing.erased | user.erased [same TX, savepoint]
             (a lost erasure event is caught by the daily reconciliation job, ML-ERA-02)
→ consumer → erasure task:
   1. delete (or anonymise) ml.listing_snapshots, labels, predictions tied to the subject
   2. delete ml-dataset/ copies from R2 whose reference count drops to zero
   3. tombstone items in frozen dataset versions; they are excluded from the next version
   4. write erasure_log (what, when, how many objects)
```

### 3.4 Training and release (offline)

```
dataset build (task, cutoff) → manifest to R2 → train (Mac/Runpod) → evaluate (golden set)
→ ONNX export + parity test → model_versions(status=TRAINED) → human approval
→ SHADOW → (statistical gates) → ASSIST → AUTO
```

Details: [MODEL_LIFECYCLE.md](MODEL_LIFECYCLE.md).

### 3.5 Admin accuracy dashboard

```
Admin UI → Spring AdminMlController (admin auth, RBAC) → ml-api GET /internal/v1/stats/... (internal token)
```

The admin panel never talks to ml-api directly: authentication and authorisation remain in Spring.

### 3.6 Phase 2 — upload-time check (not enabled yet)

```
media presign → upload → Spring POST ml-api /internal/v1/check/media (timeout 800 ms)
  ├─ BLOCK (high confidence) → file rejected, reason shown to the user
  ├─ ALLOW / UNCERTAIN       → continue
  └─ timeout / error          → continue (fail-open); the listing still goes through normal moderation
```

Phase 2 opens only after the gates in [MODEL_LIFECYCLE §5](MODEL_LIFECYCLE.md#5-release-stages) are passed.

## 4. Phase map

| Phase | What runs | Effect on decisions |
|---|---|---|
| 0 | Data capture only, no models | none |
| 1 | Shadow: `image.detection`, `image.view`, `image.nsfw`, `image.violence`, video variants ([VISION_PIPELINE](VISION_PIPELINE.md)) | none — logs and stats only |
| 2 | Assist: ML output shown to admins as a hint in the review queue | speeds up admins |
| 3 | Auto: ML rejects/approves on its own at high confidence; Gemini still runs | partial |
| 4 | Gemini switched off (only when the [gate](adr/0004-shadow-mode-and-llm-gate.md) passes) | full |
| 5 | Image-first listing form: photos first, make/model/generation/colour/body autofilled ([ADR-0008](adr/0008-image-first-listing-form.md)); price, description | listing creation flow |

## 5. Quality attributes (non-functional requirements)

| Attribute | Target |
|---|---|
| Impact on Spring | ≤ 5 ms added to moderation (one outbox INSERT) |
| Processing latency (phase 1) | event → prediction p95 ≤ 2 min under normal load |
| Inference (one image, CPU) | p95 ≤ 150 ms; video (≤ 16 frames) p95 ≤ 3 s |
| Phase 2 synchronous check | p95 ≤ 500 ms, timeout 800 ms, fail-open |
| Availability | ML outage never blocks Spring; no data loss (outbox) |
| Idempotency | Processing the same event N times yields the same state |
| Reproducibility | Every prediction is recomputable from model version + input hash |
| Memory | `ml-worker` ≤ 2 GB RSS on the current VDS |
| Privacy | Data of deleted listings/accounts removed from ML within 24 h |

## 6. Required changes on the Spring side

| Change | Location | Notes |
|---|---|---|
| `ml_outbox_events` table | Flyway migration | [DATA_MODEL §2](DATA_MODEL.md#2-public-schema-owned-by-spring) |
| `MlOutboxPublisher` | new `com.cars.ml` package | INSERT only, inside a savepoint; never throws to the caller; no-op when the flag is off |
| Publish calls in moderation, admin decision and deletion paths | `ListingModerationService`, `AdminService`, deletion services | One added call per path; no existing logic, order or response changes |
| `AdminMlController` | `com.cars.admin` | Stats proxy, new `ML_READ` permission |
| Feature flag `app.ml.outbox.enabled` | `application.yml` | Default `false`; enabled in prod when ML is deployed |
