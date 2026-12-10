# ML Testing Strategy

> Related: [SERVICE_STRUCTURE](SERVICE_STRUCTURE.md) · [CASES](CASES.md) · [MODEL_LIFECYCLE §4](MODEL_LIFECYCLE.md#4-evaluation-offline-gates--trained)

## 1. Principles

1. **Test behaviour, not implementation.** Tests call use cases and public functions; they do not assert on private helpers.
2. **The pyramid holds.** Most tests are fast unit tests; fewer integration tests; a handful of end-to-end tests.
3. **Real dependencies in integration tests.** Postgres, Redis and S3 run in containers (Testcontainers) — no mocking of SQL.
4. **Every case in [CASES.md](CASES.md) has a test id**, and every bug fix starts with a failing test.
5. **Tests must fail when the code is wrong.** Critical logic is checked with mutation testing.
6. **Deterministic.** Fixed clock, fixed UUID generator, fixed seeds; no network access to the internet; no sleeps.
7. **Fast feedback.** Unit suite < 30 s; integration < 5 min; model suite runs on demand and on model changes.

## 2. Test types

| Type | Folder | Scope | Dependencies | Runs |
|---|---|---|---|---|
| Unit | `tests/unit` | `domain`, `application` (with fakes) | none | every commit (pre-push) |
| Property-based | `tests/unit` (`hypothesis`) | masking, splitting, label precedence, hashing | none | every commit |
| Integration | `tests/integration` | repositories, outbox poller, R2 adapter, ffmpeg, ONNX runtime, Celery tasks | Testcontainers: Postgres 16, Redis 7, MinIO | CI on every PR |
| Contract | `tests/contract` | event JSON Schemas, OpenAPI snapshot | none | every commit; Spring side too |
| Model quality | `tests/model` (marker `model`; skipped when the artefact is absent) | golden-set gates, invariance, parity, latency | model artefacts from R2 (cached); locally `ml/artifacts/` | on model/preprocess change, nightly |
| End-to-end | `tests/e2e` | outbox row → prediction → stats endpoint | docker-compose stack | CI on main, before deploy |
| Migration | `tests/integration/migrations` | Alembic upgrade from empty, upgrade/downgrade per revision, model ↔ schema drift | Postgres | CI on every PR |
| Load | `scripts/load` (Locust) | API latency, worker throughput | staging | before phase changes |

## 3. Unit tests

- Use **fakes** (in-memory implementations of ports from `tests/fakes`), not `MagicMock`, for repositories,
  storage and runtime. Mocks are allowed only to assert an interaction that has no observable state.
- Builders via `polyfactory` (`tests/factories`) — tests state only the fields that matter.
- Naming: `test_<unit>__<scenario>__<expected>()`; one behaviour per test; Arrange-Act-Assert.
- Parametrise case tables with `pytest.mark.parametrize` and ids taken from [CASES.md](CASES.md) (e.g. `ING-03`).

Examples of required unit coverage:
- Label precedence and conflict detection for every pair of sources.
- Decision policy: every threshold boundary (score exactly at threshold, ±ε).
- Model status state machine: every allowed and forbidden transition.
- Split assignment: same seller → same split; golden never leaks; determinism across runs.
- PII masking: phone formats (+994, 050-, spaced, obfuscated digits), e-mails, URLs, in az/ru/en.

## 4. Contract tests

- `contracts/ml-events/*.schema.json` is the single source of truth.
- **ML side:** every example payload in `contracts/ml-events/examples/` validates; the consumer parses every example into domain objects.
- **Spring side:** a JUnit test serialises the real `MlOutboxPublisher` output for each event type and validates it against the same schema files.
- **Compatibility check:** CI fails if a schema change is breaking without a version bump (diff against `main`).
- OpenAPI: `tests/contract/test_openapi_snapshot.py` fails on unreviewed API changes.

## 5. Integration tests

- One Postgres container per test session; each test runs in a transaction rolled back at the end
  (or a fresh schema for tests that need commits, e.g. the outbox poller).
- Outbox poller tests cover: concurrent pollers (only one processes an event), crash between processing and
  `processed_at` update (replay is idempotent), poison event → `DEAD`, backoff schedule.
- R2 adapter against MinIO: missing object, partial upload, large object streaming.
- ffmpeg: corrupt video, zero-length, very long video (frame cap), rotation metadata.
- ONNX runtime: load with wrong sha256 → refuse; concurrent sessions; hot-swap while inferring.

## 6. Model quality tests

| Test | What it proves |
|---|---|
| Golden-set gates | Metrics meet [MODEL_LIFECYCLE §4](MODEL_LIFECYCLE.md#4-evaluation-offline-gates--trained) |
| Invariance | Resize, re-encode, EXIF-rotate, small crop do not change the top class |
| Directional | Adding a known NSFW overlay must increase the NSFW score |
| Parity | ONNX vs PyTorch logits within 1e-3 |
| Determinism | Same input twice → bit-identical output on the same runtime |
| Latency budget | p95 on the CI runner within budget (scaled factor documented) |
| Slice report | Metrics per slice are written as a CI artefact for review |

Golden-set images are licence-clean and stored in R2 (not in git); a 30-image smoke subset lives in `tests/fixtures`.

## 7. Coverage and mutation

| Metric | Gate |
|---|---|
| Line + branch coverage, `domain` | ≥ 95 % |
| Line + branch coverage, `application` | ≥ 90 % |
| Line coverage, overall | ≥ 85 % |
| Mutation score (`mutmut`), `domain/moderation`, `domain/labels`, `domain/datasets` | ≥ 80 %, run nightly |

Coverage is a floor, not a goal: PRs that add logic without tests are rejected in review regardless of the number.

## 8. CI pipeline

```
lint (ruff) ─┐
types (mypy) ├─► unit + property + contract ─► integration + migrations ─► e2e (main only) ─► image build
imports      ┘                                         │
licences ──────────────────────────────────────────────┘
model suite: triggered by changes in training/, runtime/, imaging/, or a new model version
```

- Local pre-push (husky, existing): `ruff`, `mypy`, unit + contract tests for `ml/` when files under `ml/` changed.
- A failing test is never skipped to merge; `xfail` requires a linked TODO id and an expiry date.

## 9. Test data rules

- No real user data in git, ever. Fixtures are synthetic or licence-clean (sources listed in `tests/fixtures/LICENSES.md`).
- No third-party images in git or anywhere else (bootstrap photos are never stored, ADR-0014).
- Tests that need production-like data run against anonymised staging snapshots, not prod.
