# ML Work Plan

> Each task: id · goal · deliverable · acceptance criteria · dependencies · size (S ≤ 1 day, M ≤ 3 days, L ≤ 1 week).
> A task is **done** only when its code, tests (with [CASES](CASES.md) ids) and documentation are merged together.
> Status: ⬜ not started · 🔄 in progress · ✅ done · ⏸ blocked (reason).

## Priority

**Training first.** The order below puts the vision training track (M2–M3) right after the
foundation and data capture; moderation measurement and decisions follow. The image-first listing
form (M8) is built only when the models pass its gates ([ADR-0008](adr/0008-image-first-listing-form.md)).

## Milestones

| Milestone | Outcome | Exit criteria |
|---|---|---|
| **M0 Foundation** | Production-grade service skeleton deployed | CI green; `ml-api` `/readyz` 200 in prod; no business logic yet |
| **M1 Data capture** | Every submission, decision and erasure reaches the `ml` schema; photos copied to the dataset store | 7 days of prod events with 0 dead letters; erasure verified |
| **M2 Training platform** | Labelling, dataset versions, embeddings store, reproducible training and evaluation | A dummy head trains end-to-end from a frozen dataset and registers in the registry |
| **M3 Vision models** | Detection, view, body type, colour, quality, plates, make → model → generation ([VISION_PIPELINE §6](VISION_PIPELINE.md#6-training-order)) | Each model passes offline gates and runs in SHADOW |
| **M4 Shadow in production + measurement** | All vision models run on every new listing; accuracy dashboard | Product owner reads agreement/confusion per task |
| **M5 Text understanding** | Moderation (`topic`, `toxicity`, `contact_evasion`) and understanding (`entities`, `condition_claims`, `options`, `consistency`) in shadow ([TEXT_PIPELINE](TEXT_PIPELINE.md)) | Same as M4 for text |
| **M6 Assist → Auto → LLM gate** | ML hints for admins, then auto-decisions, then per-check LLM decision | Gates in [MODEL_LIFECYCLE §5](MODEL_LIFECYCLE.md#5-release-stages) |
| **M7 Upload-time checks** | Phase-2 synchronous checks on upload | p95 ≤ 500 ms, fail-open |
| **M8 Image-first listing form** | Photos first, autofill on web and mobile | ADR-0008 gates; A/B result reviewed |
| **M9 Price & description** | Separate specs approved and delivered | Per spec |
| **M10 Natural-language search** | Typed wishes → existing search filters, chips, learning loop ([SEARCH](SEARCH.md)) | Gates in SEARCH §6; flagged rollout |

## M0 — Foundation

| Id | Task | Acceptance criteria | Deps | Size | Status |
|---|---|---|---|---|---|
| ML-FND-01 | Scaffold `ml/` per [SERVICE_STRUCTURE](SERVICE_STRUCTURE.md): uv, pyproject, src layout, entrypoints | `uv run pytest` passes on an empty suite; layout matches doc | — | S | ✅ |
| ML-FND-02 | Tooling: ruff, mypy --strict, import-linter contracts, coverage config (pre-push via husky instead of pre-commit) | Violating import fails CI; mypy clean | 01 | S | ✅ |
| ML-FND-03 | Config via pydantic-settings; startup validation | Missing env → process exits with clear message (test) | 01 | S | ✅ |
| ML-FND-04 | Observability: structlog JSON, request/correlation ids, Prometheus `/metrics` | Log line contains ids; PII scrub test (ERA-06) | 01 | S | ✅ |
| ML-FND-05 | FastAPI app factory, `/healthz`, `/readyz`, internal token auth, problem+json errors | API-01, API-02, API-05 green | 03 | S | ✅ |
| ML-FND-06 | Alembic setup, `ml` schema, DB role and grants (`ml/sql/create_ml_role.sql`) | Migration tests (upgrade/downgrade, least-privilege role) green | 01 | M | ✅ |
| ML-FND-07 | Testcontainers harness (Postgres, Redis); fakes. MinIO and factories move to ML-MED-01 / ML-ING-02, where first used | One integration test per container passes | 06 | M | ✅ |
| ML-FND-08 | Dockerfile (runtime, non-root, read-only), compose services incl. `ml-migrate` behind profile `ml` | Image ≤ 600 MB (74 MB); container smoke test: readyz 503 → migrate as `ml` → 200 | 05, 06 | M | ✅ |
| ML-FND-09 | CI pipeline per [TESTING §8](TESTING.md#8-ci-pipeline) + husky pre-push hook for `ml/` | PR shows all jobs; failing test blocks push | 02, 07 | M | 🔄 workflow written; first GitHub run pending push |
| ML-FND-10 | Licence check (`pip-licenses` allow-list), secret scan, Trivy image scan | Disallowed licence fails CI | 09 | S | 🔄 licences + Trivy done; secret scan pending |
| ML-FND-11 | Deploy to prod (no traffic): R2 token with scoped rights, DB role, env in `deploy/.env` | `/readyz` 200 on server; ML not reachable from internet (verified) | 08 | M | ⬜ |

## M1 — Data capture

| Id | Task | Acceptance criteria | Deps | Size | Status |
|---|---|---|---|---|---|
| ML-INT-01 | `contracts/ml-events/` JSON Schemas v1 + examples for all 5 event types | Schemas validate examples; reviewed by backend owner | — | S | 🔄 6 schemas, 9 valid + 13 invalid examples and contract tests done; awaiting backend-owner review |
| ML-INT-02 | Spring: Flyway `ml_outbox_events`, `MlOutboxPublisher` (savepoint-isolated, never throws), feature flag | Unit + JUnit contract test vs schemas; flag default off; OBS-01…OBS-05 green | INT-01 | M | ⬜ |
| ML-INT-03 | Spring: publish from moderation stages, admin decisions, deletions (listing, draft expiry, account) — same TX, savepoint | Rollback of moderation TX ⇒ no event; broken outbox ⇒ identical moderation outcome; every path emits; existing Spring tests unchanged and green | INT-02 | M | ⬜ |
| ML-INT-04 | Spring: revision counter per listing submission | Resubmit increments; covered by test | INT-02 | S | ⬜ |
| ML-ING-01 | Outbox poller: SKIP LOCKED, leader lock, batching, backoff, DEAD state | ING-01…ING-11 green | FND-07, INT-01 | L | ⬜ |
| ML-ING-02 | Intake use cases → snapshots, snapshot_media, labels(LLM/ADMIN/SELLER) | ING-12, LBL-01, LBL-02, LBL-08 green | ING-01, DATA-01 | M | ⬜ |
| ML-DATA-01 | Alembic models for all [DATA_MODEL](DATA_MODEL.md) tables + invariants 1–8 | Invariant tests green | FND-06 | L | ⬜ |
| ML-DATA-02 | Text normalisation + PII masking + language detection | TXT-01…TXT-07 green (hypothesis) | FND-01 | M | ⬜ |
| ML-DATA-03 | Seller pseudonymisation (HMAC, key in env, rotation plan documented) | Raw ids never stored (test) | FND-03 | S | ⬜ |
| ML-MED-01 | Media fetch + normalise (magic bytes, EXIF, RGB, limits), sha256, pHash, dataset copy | MED-01…MED-11, MED-16 green | ING-02 | L | ⬜ |
| ML-MED-02 | Video frame extraction (ffmpeg, sampling policy, timeouts) | MED-12…MED-15 green | MED-01 | M | ⬜ |
| ML-ERA-01 | Erasure use cases + R2 ref-count deletion + erasure_log | ERA-01…ERA-05 green; lag metric | ING-02, MED-01 | M | ⬜ |
| ML-ERA-02 | Daily reconciliation: erase ML data of listings/users that no longer exist in Spring (covers lost erasure events) | ERA-07 green | ERA-01 | S | ⬜ |
| ML-CAT-01 | Spring: additive read-only `ml_catalog_*` views + grant to the ml role ([ADR-0010](adr/0010-catalogue-as-label-space.md)) | Views return the full catalogue; no change to tables or verify/sync code; existing tests green | — | S | ⬜ |
| ML-CAT-02 | ML catalogue sync: `catalog_versions`, `catalog_nodes`, `catalog_remaps` (hash-based versions) | CAT-01…CAT-04 green | CAT-01, DATA-01 | M | ⬜ |
| ML-CAT-03 | Name → id resolution + `catalog_aliases` (normalisation, transliteration) on intake | CAT-05…CAT-07 green | CAT-02, ING-02 | M | ⬜ |
| ML-CAT-04 | Catalogue constraints library (hierarchy, years, modification specs, doors from body name) | CAT-08…CAT-09 green | CAT-02 | M | ⬜ |
| ML-OPS-01 | Enable outbox flag in prod; 7-day soak | Exit criteria of M1 met | all above | S | ⬜ |
| ML-OPS-04 | Legal: ToS/privacy update for ML use of listing content; retention of models trained on erased data | Written sign-off; ToS updated on site | — | M | ⬜ |

## M2 — Training platform

| Id | Task | Acceptance criteria | Deps | Size | Status |
|---|---|---|---|---|---|
| ML-LAB-01 | Label Studio self-hosted; access restricted to admins; two-way sync with `labels` (classification + boxes) | Round-trip test; annotator pseudonyms | DATA-01 | L | ⬜ |
| ML-LAB-02 | Queues: golden, conflict, active-learning, audit, pre-labelled (zero-shot) | Items flow into each queue on fixture data | LAB-01 | M | ⬜ |
| ML-LAB-03 | Annotation guidelines per task with visual examples (view left/right convention, colour confusions, twins/rebadges) | Cohen's κ ≥ 0.8 on a pilot batch | — | M | ⬜ |
| ML-DATA-08 | pgvector in Postgres (image switch `pgvector/pgvector`), `media_crops`, `media_embeddings` | Migration tested; similarity query < 50 ms on 1 M rows (benchmark) | DATA-01 | M | ⬜ |
| ML-DSET-01 | Dataset builder (label policy, grouped split, flip-aware augmentation metadata, manifests, determinism) | DSET-01…DSET-07 green | DATA-01 | L | ⬜ |
| ML-TRN-01 | Training pipeline: YAML config, MLflow tracking, embedding cache, head training, evaluation, ONNX export, registration | Reproducible run from config + dataset id | DSET-01, DATA-08 | L | ⬜ |
| ML-TRN-02 | Model quality test suite ([TESTING §6](TESTING.md#6-model-quality-tests)) incl. flip/left-right invariance rules | Runs in CI on model change | TRN-01 | M | ⬜ |
| ML-TRN-03 | Training hosts: Mac (MPS) profile + Runpod profile (`Dockerfile.train`), data pulled from R2 and wiped after run | Same config gives same metrics (± tolerance) on both | TRN-01 | M | ⬜ |
| ML-DATA-07 | Plate/face blurring policy for dataset copies (ADR) | Decision recorded and implemented if yes | — | S | ⬜ |
| ML-DATA-09 | Extra data sources: partner-dealer archives and own photography under written consent; intake tool + licence record | Consent template approved; first batch ingested with provenance | OPS-04 | M | ⬜ |

## M3 — Vision models

| Id | Task | Acceptance criteria | Deps | Size | Status |
|---|---|---|---|---|---|
| ML-VIS-01 | `image.detection`: export RT-DETR/D-FINE (COCO) to ONNX; primary-vehicle selection + crops | Parity test; licence recorded; crop selection unit-tested (VIS cases) | FND-01 | M | ⬜ |
| ML-VIS-02 | `image.nsfw`, `image.violence`: pretrained classifiers to ONNX | Parity; golden set v0 gates | FND-01 | S | ⬜ |
| ML-VIS-03 | Shared backbone (OpenCLIP ViT-B/32) ONNX + embedding job for all assets/crops | Embeddings stored; latency budget met | VIS-01, DATA-08 | M | ⬜ |
| ML-VIS-04 | `image.view`: CLIP zero-shot pre-labels → verification → linear-probe head | Golden set: macro-F1 target agreed (default ≥ 0.90); left/right flip test green | VIS-03, LAB-02 | L | ⬜ |
| ML-VIS-05 | `image.body_type`, `image.color` heads from seller labels | Gates; colour top-2 accuracy reported | VIS-04 | M | ⬜ |
| ML-VIS-06 | `image.quality` head | Gates | VIS-03, LAB-02 | M | ⬜ |
| ML-VIS-07 | Detector fine-tune: `licence_plate`, `text_region`, `logo_watermark` | mAP@0.5 target agreed; plate recall ≥ 0.95 | VIS-01, LAB-01 | L | ⬜ |
| ML-VIS-08 | `image.make` head (hierarchical, abstain/`other`) | Precision at autofill threshold ≥ 0.95 on golden set | VIS-03, DATA-09 | L | ⬜ |
| ML-VIS-09 | `image.model`, `image.generation` heads, per make as data allows | Same as VIS-08 per released make | VIS-08 | L | ⬜ |
| ML-VIS-10 | Listing-level aggregation: identity vote, colour vote, coverage, same-vehicle, seller-mismatch, cover suggestion | Unit tests for every rule; VIS cases green | VIS-04…08 | M | ⬜ |
| ML-VIS-11 | Backbone fine-tune (ConvNeXt/EVA) when probe plateaus | Beats probe on golden sets; MAJOR version bump plan | VIS-09 | L | ⬜ |

## M4 — Shadow in production and measurement

| Id | Task | Acceptance criteria | Deps | Size | Status |
|---|---|---|---|---|---|
| ML-MOD-01 | Task catalogue + taxonomies v1 seeded | LBL-06, LBL-07 green | DATA-01 | S | ⬜ |
| ML-MOD-04 | ONNX runtime adapter: loader with sha256, session pool, warm-up, hot-swap | INF-02, INF-03 green | VIS-01 | M | ⬜ |
| ML-MOD-05 | Registry use cases + endpoints (register, promote, retire) with state machine and gates | REG-01…REG-05 green | DATA-01 | M | ⬜ |
| ML-MOD-06 | Inference use case per snapshot (images, crops, video aggregation) | INF-01, INF-11, INF-13, MED-17 green | MOD-04, MED-02 | M | ⬜ |
| ML-MOD-07 | Decision policy v1 (domain) → `ml_decisions` (SHADOW) + reason-code mapping to Spring | INF-04, INF-05, INF-07, INF-12 green; mapping filled in [API_CONTRACT §3](API_CONTRACT.md#3-reason-code-mapping) | MOD-06, VIS-10 | M | ⬜ |
| ML-MOD-09 | Register released vision models as SHADOW in prod | Every new listing has predictions (E2E) | MOD-05…07 | S | ⬜ |

### Measurement

| Id | Task | Acceptance criteria | Deps | Size | Status |
|---|---|---|---|---|---|
| ML-STAT-01 | `decision_comparison` materialized view + refresh job | Correct on fixture data (integration) | MOD-07 | M | ⬜ |
| ML-STAT-02 | Stats endpoints (agreement, confusion, pipeline, listing drill-down) | API-03 green; OpenAPI snapshot | STAT-01 | M | ⬜ |
| ML-STAT-03 | Spring `AdminMlController` proxy + `ML_READ` permission | Auth tests; non-admin 403 | STAT-02 | S | ⬜ |
| ML-STAT-04 | Admin UI: accuracy dashboard (agreement trend, confusion, disagreement list → listing) | Reviewed in browser (desktop + mobile width) | STAT-03 | L | ⬜ |
| ML-STAT-05 | Drift metrics (PSI) + alerts wiring to Telegram | Alert fires on synthetic drift | STAT-01 | M | ⬜ |
| ML-OPS-02 | Alerts from [OPERATIONS §3](OPERATIONS.md#alerts) | Each alert tested once | STAT-05 | S | ⬜ |
| ML-OPS-03 | Runbooks from [OPERATIONS §8](OPERATIONS.md#8-runbooks-to-be-written-with-the-code) | Reviewed | OPS-02 | S | ⬜ |

## M5 — Text moderation

| Id | Task | Acceptance criteria | Deps | Size | Status |
|---|---|---|---|---|---|
| ML-TXT-01 | Golden sets for `text.topic`, `text.toxicity` (az/ru/en) | Frozen; κ ≥ 0.8 | LAB-03 | L | ⬜ |
| ML-TXT-02 | XLM-R fine-tune, ONNX export (int8 quantised), register SHADOW | Offline gates; TXT-08 green | TXT-01, TRN-01 | L | ⬜ |
| ML-TXT-03 | Include text in decision policy v2 | Policy tests updated | TXT-02 | S | ⬜ |
| ML-TXT-04 | `text.contact_evasion` (spelled-out numbers, messengers, obfuscation) | Golden set F1 ≥ 0.95; TXT-09 green | DATA-02 | M | ⬜ |
| ML-TXT-05 | `text.entities` with catalogue gazetteer (token classification) | Entity F1 ≥ 0.90 (az/ru); ids resolved via CAT-03 | CAT-03, LAB-03 | L | ⬜ |
| ML-TXT-06 | `text.condition_claims`, `text.options` | Golden set targets agreed (D-09) | TXT-05 | L | ⬜ |
| ML-TXT-07 | `text.consistency` (text ↔ form ↔ photos) | TXT-10, TXT-11 green; never rejects alone | TXT-06, VIS-10 | M | ⬜ |

## M6 — Assist, Auto, LLM gate

| Id | Task | Acceptance criteria | Deps | Size | Status |
|---|---|---|---|---|---|
| ML-AST-01 | Spring + admin UI: show ML hint (decision, reasons, scores) in review queue | Admin can see and act; reviewed in browser | STAT-03 | M | ⬜ |
| ML-AST-02 | Promote first task to ASSIST via gates | Gate report attached | AST-01 | S | ⬜ |
| ML-AUT-01 | Spring: consume ML AUTO decisions (API or outbox reply), kill switch, fallback to admin | Integration tests; INF-12 E2E | AST-02 | L | ⬜ |
| ML-AUT-02 | Staging environment (ML-OPS-06) | Separate env with anonymised data | — | L | ⬜ |
| ML-AUT-03 | Promote first task to AUTO | Gate report; admin queue volume tracked | AUT-01, AUT-02 | S | ⬜ |
| ML-LLM-01 | LLM gate report per check ([ADR-0004](adr/0004-shadow-mode-and-llm-gate.md)) | Product owner decision recorded | AUT-03 | M | ⬜ |
| ML-UPL-01 | M7: Phase 2 upload-time check (`/check/media`) | API-04 green; p95 ≤ 500 ms in load test | AUT-03 | L | ⬜ |

## M8 — Image-first listing form

| Id | Task | Acceptance criteria | Deps | Size | Status |
|---|---|---|---|---|---|
| ML-FORM-01 | Spec `docs/ml/specs/image-first-listing.md` (web + mobile flows, confidence bands, errors, slow network, accessibility) | Approved by product owner | VIS-10 | M | ⬜ |
| ML-FORM-02 | Autofill API (`POST /internal/v1/autofill`) + Spring endpoint | Contract tests; p95 within budget | FORM-01, UPL-01 | L | ⬜ |
| ML-FORM-03 | Web and mobile form behind a flag; corrections stored as labels | E2E on both platforms; A/B instrumentation | FORM-02 | L | ⬜ |
| ML-FORM-04 | A/B evaluation and switch decision | Report: acceptance/correction rates, completion time | FORM-03 | M | ⬜ |

## M9 — Price and description

Separate specifications first: `docs/ml/specs/price.md`, `docs/ml/specs/description.md` (goal, flow,
data, cost, test set, acceptance threshold, failure modes).

## M10 — Natural-language search

| Id | Task | Acceptance criteria | Deps | Size | Status |
|---|---|---|---|---|---|
| ML-SRCH-01 | Spec + `contracts/ml-search/` filter schema mirroring the existing search parameters | Approved; schema contract test vs `CarSpecification.filter` params | CAT-03 | M | ⬜ |
| ML-SRCH-02 | Rule layer: numbers, ranges, currency, units, years (az/ru/en) | SRCH-01…SRCH-06 green (hypothesis) | SRCH-01 | M | ⬜ |
| ML-SRCH-03 | Synthetic query set from catalogue templates + golden set of real queries | Frozen per language | CAT-02 | M | ⬜ |
| ML-SRCH-04 | `search.slots` + `search.attributes` models, ONNX | Gates in [SEARCH §6](SEARCH.md#6-quality-gates) | SRCH-03, TXT-05 | L | ⬜ |
| ML-SRCH-05 | Spring endpoint + UI chips behind a flag; fallback to keyword search | SRCH-07…SRCH-10 green; existing search unchanged | SRCH-04 | L | ⬜ |
| ML-SRCH-06 | Learning loop: chip edits, clicks → labels (no user id, rotating session pseudonym) | Raw logs purged after 90 days (test); k ≥ 5 rule for kept examples; privacy policy updated | SRCH-05 | M | ⬜ |

## Open decisions (owner: product)

| Id | Decision | Needed by |
|---|---|---|
| D-01 | Confirm promotion gate numbers ([MODEL_LIFECYCLE §5](MODEL_LIFECYCLE.md#5-release-stages)) | M6 |
| D-02 | Which error is worse: wrongly rejecting a real seller or wrongly publishing bad content (sets thresholds) | M2 |
| D-03 | Show upload-time rejection reasons to users? | M8 |
| D-04 | Who annotates (admins vs contractors) and how much time per week | M4 |
| D-05 | Blur plates/faces (ML-DATA-07) | M4 |
| D-06 | ToS/legal (ML-OPS-04) | before training on prod data |
| D-07 | Approach partner dealers for photo archives under consent (ML-DATA-09) | M2 |
| D-08 | Accuracy targets per autofill field (e.g. make ≥ 95 % precision when filled) | M3 |
| D-09 | Targets for `text.condition_claims` / `text.options` and how contradictions are shown to admins | M5 |
| D-10 | ✅ Decided 2026-12-08: every query (precise or vague) → one structured filter object (e.g. `{brand, model, year, transmission, color, max_price}`), mapped to the search API; templates in [SEARCH §4](SEARCH.md#4-models) | M10 |
| D-11 | ✅ Decided 2026-12-08: catalogue photos are our own data and may be used for training, from verified catalogue versions only (check finishes in days) | M3 |
| D-12 | ✅ Decided 2026-12-08 (best practice): no user link, 24 h session pseudonym, raw logs 90 days, k ≥ 5 or reviewed for longer, aggregates kept; privacy-policy wording still to write | M10 |
