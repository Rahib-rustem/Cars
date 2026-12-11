# ML Work Plan

> Each task: id · goal · deliverable · acceptance criteria · dependencies · size (S ≤ 1 day, M ≤ 3 days, L ≤ 1 week).
> A task is **done** only when its code, tests (with [CASES](CASES.md) ids) and documentation are merged together.
> Status: ⬜ not started · 🔄 in progress · ✅ done · ⏸ blocked (reason).

## Priority

**Training first.** The order below puts the vision training track (M2–M3) right after the
foundation and data capture; moderation measurement and decisions follow. The image-first listing
form (M8) is built only when the models pass its gates ([ADR-0008](adr/0008-image-first-listing-form.md)).

**Release by capability** ([ADR-0012](adr/0012-capability-level-release.md)): milestones describe
when work is built, not when it goes live. Any single capability (for example `cover.auto_replace`)
goes to production as soon as its own gates pass, independently of the rest.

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
| ML-OPS-04 | Legal: ToS/privacy clause for ML use of listing content, added when the first capability goes live (D-06); legal check on pre-launch training on listing content; retention of models trained on erased data | Written sign-off; ToS updated on site at first launch | — | M | ⬜ |

## M2 — Training platform

| Id | Task | Acceptance criteria | Deps | Size | Status |
|---|---|---|---|---|---|
| ML-LAB-01 | Label Studio self-hosted; access restricted to admins; two-way sync with `labels` (classification + boxes) | Round-trip test; annotator pseudonyms | DATA-01 | L | ⬜ |
| ML-LAB-02 | Queues: golden, conflict, active-learning, audit, pre-labelled (zero-shot) | Items flow into each queue on fixture data | LAB-01 | M | ⬜ |
| ML-LAB-03 | Annotation guidelines per task with visual examples (view left/right convention, colour confusions, twins/rebadges) | Cohen's κ ≥ 0.8 on a pilot batch | — | M | ⬜ |
| ML-DATA-08 | pgvector: `postgres:16-alpine` + pgvector image (`ml/docker/postgres`), extension in role script; bootstrap tables (migration 0002); later `media_crops`, `media_embeddings` | Migration tested incl. as `ml` role; schema privacy test; similarity query < 50 ms on 1 M rows (benchmark, with media tables); dev/prod compose switch only with approval (FND-11) | — | M | 🔄 pgvector + bootstrap tables done; media tables after DATA-01 |
| ML-DSET-01 | Dataset builder (label policy, grouped split, flip-aware augmentation metadata, manifests, determinism) | DSET-01…DSET-07 green | DATA-01 | L | ⬜ |
| ML-TRN-01 | Training pipeline: YAML config, MLflow tracking, embedding cache, head training, evaluation, ONNX export, registration | Reproducible run from config + dataset id | DSET-01, DATA-08 | L | ⬜ |
| ML-TRN-02 | Model quality test suite ([TESTING §6](TESTING.md#6-model-quality-tests)) incl. flip/left-right invariance rules | Runs in CI on model change | TRN-01 | M | ⬜ |
| ML-TRN-03 | Training hosts: Mac (MPS) profile + Runpod profile (`Dockerfile.train`), data pulled from R2 and wiped after run | Same config gives same metrics (± tolerance) on both | TRN-01 | M | ⬜ |
| ML-DATA-07 | Plate/face blurring of every dataset copy ([ADR-0013](adr/0013-face-and-plate-blurring.md), D-05) | No unblurred plate/face in dataset prefix (sampled audit); VIS-17 green | VIS-01 | S | ⬜ |
| ML-DATA-09 | Extra data sources under written consent; intake tool + licence record. Partner-dealer archives postponed (D-07); alternatives to be assessed | Consent template approved; first batch ingested with provenance | OPS-04 | M | ⏸ postponed (D-07) |
| ML-BOOT-01 | Spec [specs/bootstrap-data.md](specs/bootstrap-data.md): ordered target list (most listed first, then all), phases A–D, rate limits, provenance fields ([ADR-0014](adr/0014-bootstrap-image-data.md)) | Approved by product owner | — | S | ✅ approved 2026-12-09; discovery done (§11) |
| ML-BOOT-02 | Bootstrap collector in `ml/` (catalogue verify/sync code untouched): shared throttle with the catalogue scripts (same file and rules), breaker, timeouts, window, in-memory processing (detect → crop → variants → embed → discard), resumable per page, migration 0003 (targets, progress), CLI `entrypoints/bootstrap.py` | BOOT-01…BOOT-04, BOOT-07 green; pace/window per D-14 | BOOT-01, VIS-01, VIS-03 | L | 🔄 code + tests done 2026-12-10; real run pending: source address + reference key in `.env.local`, local pgvector DB |
| ML-BOOT-03 | Weak labels: source attributes → catalogue ids via aliases (ADR-0010); unresolved kept unlabeled | Mapping report; BOOT-05 green | BOOT-02, CAT-03 | M | ⬜ |
| ML-BOOT-04 | Source-mark handling: mark-region detector/template, in-memory masking inside crops, random erasing; on-demand re-fetch for labelling (shown, not stored) | BOOT-06, BOOT-11 green | BOOT-02 | M | 🔄 masking done 2026-12-10 (both marks, fixed position, no detector needed; BOOT-06 green); on-demand re-fetch for labelling (BOOT-11) comes with ML-LAB-01 |
| ML-BOOT-05 | Release gates for bootstrap-trained models: mark invariance < 1 %, source probe ≤ 0.55, own-photo golden set; bootstrap share per model version | BOOT-08…BOOT-10 green; gates enforced in registry | BOOT-04, TRN-02 | M | ⬜ |

## M3 — Vision models

| Id | Task | Acceptance criteria | Deps | Size | Status |
|---|---|---|---|---|---|
| ML-VIS-01 | `image.detection`: RT-DETRv2-R18 (COCO, Apache-2.0, pinned revision) exported to ONNX (`training/pipelines/export_detector.py`); runtime adapter with sha256 check; primary-vehicle selection + crops | Parity on matched detections (217 on QA photos: match 100 %, score diff < 1e-5); preprocessing identical to the checkpoint's processor; model card `ml/models/cards/`; VIS-01/19/20 green | FND-01 | M | ✅ 2026-12-10 |
| ML-VIS-01b | Detector latency for upload-time use: int8 quantisation and/or 512 input, parity + accuracy re-checked | p95 ≤ 150 ms on the production CPU (measured 2026-12-10: p50 ≈ 210 ms at 4 threads on a dev Mac, fp32 640) | VIS-01 | S | ⬜ |
| ML-VIS-02 | `image.nsfw`, `image.violence`: pretrained classifiers to ONNX | Parity; golden set v0 gates | FND-01 | S | ⬜ |
| ML-VIS-03 | Shared backbone: CLIP ViT-B/32 image encoder (OpenCLIP, LAION-2B, MIT, pinned revision) to ONNX (`training/pipelines/export_image_encoder.py`); runtime `OnnxImageEncoder` (batched, L2-normalised, sha256-checked); `center_crop` mode for full frames, `pad` mode for vehicle crops. Storage of embeddings happens in ML-BOOT-02 / media pipeline | Cosine torch vs onnx ≥ 0.9999 (measured 0.99999988 on 29 images, batch 1 and 4); preprocessing identical to the checkpoint's processor (diff 0.0); single image p50 ≈ 47 ms (4 threads, dev Mac) | VIS-01 | M | ✅ 2026-12-10 |
| ML-VIS-04 | `image.view`: CLIP zero-shot pre-labels → verification → linear-probe head | Golden set: macro-F1 target agreed (default ≥ 0.90); left/right flip test green | VIS-03, LAB-02 | L | ⬜ |
| ML-VIS-05 | `image.body_type`, `image.color` heads from seller labels | Gates; colour top-2 accuracy reported | VIS-04 | M | ⬜ |
| ML-VIS-06 | `image.quality` head | Gates | VIS-03, LAB-02 | M | ⬜ |
| ML-VIS-07 | Detector fine-tune: `licence_plate`, `text_region`, `logo_watermark` | mAP@0.5 target agreed; plate recall ≥ 0.95 | VIS-01, LAB-01 | L | ⬜ |
| ML-VIS-08 | `image.make` head (hierarchical, abstain/`other`) | Precision at autofill threshold ≥ 0.95 on golden set | VIS-03, DATA-09 | L | ⬜ |
| ML-VIS-09 | `image.model`, `image.generation` heads, per make as data allows | Same as VIS-08 per released make | VIS-08 | L | ⬜ |
| ML-VIS-10 | Listing-level aggregation: identity vote, colour vote, coverage, same-vehicle, seller-mismatch, cover suggestion | Unit tests for every rule; VIS cases green | VIS-04…08 | M | ⬜ |
| ML-VIS-11 | Backbone fine-tune (ConvNeXt/EVA) when probe plateaus | Beats probe on golden sets; MAJOR version bump plan | VIS-09 | L | ⬜ |
| ML-VIS-12 | `face` detector (pretrained, permissive licence) to ONNX | Face recall ≥ 0.95 on golden set; licence recorded | VIS-01 | S | ⬜ |
| ML-VIS-13 | Abstention analysis: reason buckets, weekly coverage report, feeds active learning (D-08) | Report per class; top buckets drive next annotation batch | MOD-07, LAB-02 | M | ⬜ |

## M4 — Shadow in production and measurement

| Id | Task | Acceptance criteria | Deps | Size | Status |
|---|---|---|---|---|---|
| ML-MOD-01 | Task catalogue + taxonomies v1 seeded | LBL-06, LBL-07 green | DATA-01 | S | ⬜ |
| ML-MOD-04 | ONNX runtime adapter: loader with sha256, session pool, warm-up, hot-swap | INF-02, INF-03 green | VIS-01 | M | ⬜ |
| ML-MOD-05 | Registry use cases + endpoints (register, promote, retire) with state machine and gates | REG-01…REG-05 green | DATA-01 | M | ⬜ |
| ML-MOD-06 | Inference use case per snapshot (images, crops, video aggregation) | INF-01, INF-11, INF-13, MED-17 green | MOD-04, MED-02 | M | ⬜ |
| ML-MOD-07 | Decision policy v1 (domain) → `ml_decisions` (SHADOW) + reason-code mapping to Spring | INF-04, INF-05, INF-07, INF-12 green; mapping filled in [API_CONTRACT §3](API_CONTRACT.md#3-reason-code-mapping) | MOD-06, VIS-10 | M | ⬜ |
| ML-MOD-09 | Register released vision models as SHADOW in prod | Every new listing has predictions (E2E) | MOD-05…07 | S | ⬜ |
| ML-CAP-01 | Capability table (capability → task, classes, threshold, stage, flag) in registry + decision policy ([ADR-0012](adr/0012-capability-level-release.md)) | CAP-01…CAP-04 green | MOD-05, MOD-07 | M | ⬜ |
| ML-CAP-02 | `cover.auto_replace` in shadow: compare with the cover sellers/admins keep | Gate report per used class | CAP-01, VIS-04 | S | ⬜ |
| ML-PRIV-01 | `privacy.blur_published` in shadow: plate/face detection on every upload, measured recall | Gate report (plate ≥ 0.98, face ≥ 0.95, false blur ≤ 2 %) | VIS-07, VIS-12 | M | ⬜ |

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
| ML-TXT-06 | `text.condition_claims`, `text.options` | Golden set: claim precision ≥ 0.90 shown to admins, recall reported (D-09) | TXT-05 | L | ⬜ |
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
| ML-UPL-01 | M7: Phase 2 upload-time check (`/check/media`); user sees only a generic message (D-03) | API-04, CAP-06 green; p95 ≤ 500 ms in load test | AUT-03 | L | ⬜ |
| ML-CAP-03 | Spring + UI: `cover.auto_replace` behind its own flag (default off), seller can override | CAP-05 green; existing cover logic unchanged when flag off | CAP-02 | M | ⬜ |
| ML-PRIV-02 | Media: blurred public derivative, private original, thumbnails from derivative, backfill job; flag default off | CAP-07, CAP-08 green; no unblurred public URL (test) | PRIV-01 | L | ⬜ |
| ML-AST-03 | Admin UI: contradiction badge (text claim ↔ photo/form) with evidence side by side (D-09) | Reviewed in browser; never blocks or rejects alone | TXT-07, AST-01 | M | ⬜ |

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
| D-01 | ✅ Decided 2026-12-09: release **per capability**, part by part, as soon as each one is ideal; gate numbers stay proposed defaults and are set per capability in its approval ([ADR-0012](adr/0012-capability-level-release.md), [MODEL_LIFECYCLE §5.2](MODEL_LIFECYCLE.md#52-what-ready-for-production-means-for-one-capability)) | M6 |
| D-02 | ✅ Decided 2026-12-09: wrongly rejecting a real seller is worse → thresholds favour approval; uncertain cases go to admin, never auto-reject | M2 |
| D-03 | ✅ Decided 2026-12-09: user sees only a generic message (e.g. "The uploaded file does not meet our standards"), never the ML reason | M7 |
| D-04 | Who annotates and how much time per week — still open. Proposal: model pre-labels, admins confirm with one click; image views first (needed by `cover.auto_replace`) | M2 |
| D-05 | ✅ Decided 2026-12-09: faces and plates are never shown — blurred in training data and automatically on published photos ([ADR-0013](adr/0013-face-and-plate-blurring.md)) | M2 |
| D-06 | ✅ Decided 2026-12-09: ToS clause added when the first capability goes live for users, not earlier. Open point: legal check on training with listing content before that ([OPERATIONS §6](OPERATIONS.md#6-privacy)) | first launch |
| D-07 | ✅ Decided 2026-12-09: no partner-dealer archives for now; alternatives later (ML-DATA-09 postponed) | — |
| D-08 | ✅ Decided 2026-12-09: autofill precision ≥ 95 % when filled, otherwise leave empty; plus a continuous abstention analysis to raise coverage (ML-VIS-13, [MODEL_LIFECYCLE §6](MODEL_LIFECYCLE.md#6-monitoring-after-release)) | M3 |
| D-09 | ✅ Decided 2026-12-09 (proposal accepted): contradictions shown to admins as a warning badge with evidence (text quote ↔ photo/form) side by side; claim precision ≥ 0.90 before showing; never rejects alone (ML-AST-03) | M5 |
| D-10 | ✅ Decided 2026-12-08: every query (precise or vague) → one structured filter object (e.g. `{brand, model, year, transmission, color, max_price}`), mapped to the search API; templates in [SEARCH §4](SEARCH.md#4-models) | M10 |
| D-11 | ✅ Decided 2026-12-08: catalogue photos are our own data and may be used for training, from verified catalogue versions only (check finishes in days) | M3 |
| D-12 | ✅ Decided 2026-12-08 (best practice): no user link, 24 h session pseudonym, raw logs 90 days, k ≥ 5 or reviewed for longer, aggregates kept; privacy-policy wording still to write | M10 |
| D-13 | ✅ Decided 2026-12-09: local-market photos via the catalogue API may be used **for training only** (never published, **no image stored in DB/R2/disk — embeddings and labels only**, provenance-tagged, source mark never learnt); legal risk explained and accepted ([ADR-0014](adr/0014-bootstrap-image-data.md)) | M2 |
| D-14 | ✅ Decided 2026-12-10: bootstrap collection runs **around the clock** at the unchanged shared pace (≤ 450 requests/hour, catalogue checks included) — phase A ≈ 8 days, longer while the catalogue check runs. Not chosen: night window only (≈ 30 nights), separate faster budget for the photo host (risk unknown) | before the first real run |
