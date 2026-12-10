# ML Service Structure

> Related: [ARCHITECTURE](ARCHITECTURE.md) · [TESTING](TESTING.md) · [ADR-0001](adr/0001-separate-python-service.md)

## 1. Repository placement

The service lives in the monorepo as a top-level sibling of `backend/`:

```
cars/
├── backend/            Spring Boot (existing)
├── apps/               Next.js public/admin, Flutter mobile (existing)
├── packages/           Shared TS packages (existing)
├── contracts/
│   └── ml-events/      JSON Schemas shared by Spring and ML (single source of truth)
├── ml/                 Python ML service (new)
└── deploy/             docker-compose (ml services added here)
```

## 2. `ml/` layout

```
ml/
├── pyproject.toml              Project metadata, dependencies, tool config (ruff, mypy, pytest, coverage, import-linter)
├── uv.lock                     Locked dependency graph (committed)
├── .python-version             3.12
├── README.md                   How to run, test, train — short; links to docs/ml
├── Dockerfile                  Multi-stage: runtime image (no torch) for api/consumer/worker
├── Dockerfile.train            Training image (torch, CUDA) — never deployed to prod
├── alembic.ini
├── migrations/                 Alembic migrations for the `ml` schema only
│   └── versions/
├── src/avtoline_ml/
│   ├── __init__.py
│   ├── config.py               Settings (pydantic-settings), the only place env vars are read
│   ├── domain/                 Pure business logic — no I/O, no frameworks
│   │   ├── common/             ids, clock port, result types, errors
│   │   ├── listings/           ListingSnapshot, Revision, SellerKey, text masking rules
│   │   ├── media/              MediaAsset, ContentHash, PerceptualHash, MediaKind
│   │   ├── labels/             Label, LabelSource, precedence + conflict resolution
│   │   ├── tasks/              Task catalogue, taxonomies, label schemas
│   │   ├── models/             ModelVersion, status state machine, promotion rules
│   │   ├── moderation/         Decision policy: predictions → APPROVE/REJECT/REVIEW + reason codes
│   │   └── datasets/           Split assignment, leakage rules, dataset manifest
│   ├── application/            Use cases; orchestrate domain + ports
│   │   ├── ports.py            Protocols: repositories, object storage, model runtime, queue, clock
│   │   ├── ingest/             handle_listing_submitted, handle_moderation_decided, handle_admin_decided
│   │   ├── media/              fetch_and_normalise_media, extract_video_frames
│   │   ├── inference/          run_inference_for_snapshot, decide_listing
│   │   ├── erasure/            erase_listing, erase_user
│   │   ├── stats/              agreement metrics, confusion matrices, drift
│   │   └── registry/           register_model, promote_model, retire_model
│   ├── infrastructure/         Adapters implementing ports
│   │   ├── db/                 SQLAlchemy models, session/UoW, repositories
│   │   ├── outbox/             Outbox poller (SKIP LOCKED, leader lock, retries, dead-lettering)
│   │   ├── storage/            R2 client (boto3), key builders
│   │   ├── runtime/            ONNX Runtime session pool, model loader (sha256 check), warm-up
│   │   ├── imaging/            Pillow decode, EXIF orientation, resize, pHash
│   │   ├── video/              ffmpeg frame extraction (subprocess, timeouts)
│   │   ├── text/               language detection, normalisation, PII masking implementation
│   │   ├── queue/              Celery app, task definitions (thin wrappers over use cases)
│   │   └── observability/      structlog setup, Prometheus metrics, trace/correlation ids
│   ├── api/                    FastAPI delivery layer
│   │   ├── app.py              App factory
│   │   ├── dependencies.py     DI wiring (use cases ← adapters)
│   │   ├── auth.py             Internal token verification (constant-time compare)
│   │   ├── errors.py           Domain/app errors → RFC 9457 problem+json
│   │   ├── routers/            health.py, stats.py, predictions.py, models.py, check.py (phase 2)
│   │   └── schemas/            Pydantic request/response DTOs (never domain objects)
│   └── entrypoints/            api.py, consumer.py, worker.py, beat.py, cli.py (Typer admin CLI)
├── training/                   Offline training code — imported by nothing under src/
│   ├── configs/                One YAML per experiment (hyper-parameters, dataset version, seed)
│   ├── datasets/               PyTorch Dataset classes reading manifests
│   ├── pipelines/              build_dataset.py, train.py, evaluate.py, export_onnx.py, register.py
│   └── notebooks/              Exploration only; never imported, outputs stripped (nbstripout)
├── tests/
│   ├── unit/                   domain + application with fakes; mirrors src/ tree
│   ├── integration/            Postgres, Redis, MinIO via Testcontainers; ffmpeg; ONNX
│   ├── contract/               Event JSON Schemas, OpenAPI snapshot
│   ├── model/                  Golden-set quality gates, invariance, ONNX parity, latency
│   ├── e2e/                    outbox row → prediction row, against docker-compose
│   ├── fakes/                  In-memory port implementations
│   ├── factories/              Test data builders (polyfactory)
│   └── fixtures/               Small licence-clean sample images/videos/texts (+ LICENSES.md)
└── scripts/                    Dev helpers (seed, load test); not imported by src/
```

## 3. Layers and dependency rules

```
api / entrypoints / infrastructure.queue   ← delivery
            │
            ▼
       application                         ← use cases, ports (Protocols)
            │
            ▼
         domain                            ← pure logic
            ▲
            │ implements ports
      infrastructure                       ← adapters (DB, R2, ONNX, ffmpeg)
```

| Rule | Enforcement |
|---|---|
| `domain` imports only the standard library and itself | `import-linter` contract in CI |
| `application` imports `domain` and its own `ports`; never `infrastructure`, `api`, SQLAlchemy, boto3, onnxruntime | `import-linter` |
| `infrastructure` may import `domain` and `application.ports`; never `api` | `import-linter` |
| `api` never touches the DB session or storage directly — only use cases | `import-linter` + review |
| `training/` is never imported by `src/`; `src/` must not depend on torch | `import-linter` + runtime image has no torch |
| Pydantic DTOs stay in `api/schemas`; domain objects are frozen `dataclass(slots=True)` | review |
| Wiring happens only in `api/dependencies.py` and `entrypoints/*` (composition root) | review |

## 4. Key patterns

| Concern | Pattern |
|---|---|
| Transactions | Unit of Work per use-case invocation; one DB transaction per event |
| Idempotency | Insert-if-absent on natural keys (`event_id`, `sha256`, prediction unique key) |
| Retries | Outbox: exponential backoff 1 s → 30 min, max 10 attempts, then `DEAD` + alert. Celery: `acks_late`, `autoretry_for` transient errors only |
| Poison messages | Validation errors are not retried; marked `DEAD` immediately with reason |
| Concurrency | Outbox leader via `pg_try_advisory_lock`; per-snapshot work keyed so two workers never process the same snapshot simultaneously |
| Time | `Clock` port; never `datetime.now()` in domain/application |
| IDs | `uuid7()` generator behind a port (deterministic in tests) |
| Config | `pydantic-settings`, prefix `ML_`; secrets only from env; startup fails on missing/invalid config |
| Errors | Typed exceptions per layer; API maps to RFC 9457 problem details with stable `code` |
| Model loading | Loaded once per process, sha256-verified, warmed up; hot-swap on registry change with atomic reference swap |
| Resource limits | Max image 40 MP, max video 5 min/200 MB, ffmpeg timeout 30 s, decompression-bomb guard |

## 5. Coding standards

| Area | Standard |
|---|---|
| Python | 3.12; type hints everywhere; `mypy --strict` |
| Lint/format | `ruff check` + `ruff format` (line length 100) |
| Naming | modules `snake_case`; use cases are verbs (`erase_listing`); no abbreviations in public names |
| Docstrings | Required on public functions of `domain` and `application`; Google style |
| Logging | `structlog` JSON; every log line has `event_id` / `snapshot_id` / `model_version` where relevant; never log PII, tokens or raw text |
| Dependencies | Added only via `uv add`; licence checked (`pip-licenses` in CI, allow-list in [ADR-0005](adr/0005-licensing-policy.md)) |
| Commits | Conventional Commits (`feat(ml): …`), same rules as the rest of the repo |
| Pre-commit | ruff, mypy, nbstripout, detect-secrets |

## 6. Runtime processes and images

| Service (compose) | Image | Command |
|---|---|---|
| `ml-api` | `ml` (runtime) | `python -m avtoline_ml.entrypoints.api` |
| `ml-consumer` | `ml` (runtime) | `python -m avtoline_ml.entrypoints.consumer` |
| `ml-worker` | `ml` (runtime) | `celery -A avtoline_ml.infrastructure.queue worker` |
| `ml-beat` | `ml` (runtime) | `celery -A avtoline_ml.infrastructure.queue beat` |
| Training | `ml-train` | `python -m training.pipelines.train --config …` (Mac/Runpod only) |

Runtime image (`ml/Dockerfile`): `python:3.12-slim-bookworm`, non-root user (uid 10001), read-only root
filesystem, no compilers, target size ≤ 600 MB (M0: 74 MB). ffmpeg is added with video support (ML-MED-02).

Compose services are behind the `ml` profile, so a normal deploy never starts them; `ml-migrate` runs
`alembic upgrade head` as the least-privilege `ml` role before `ml-api` starts.
