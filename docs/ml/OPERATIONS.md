# ML Operations

> Related: [ARCHITECTURE](ARCHITECTURE.md) · [MODEL_LIFECYCLE](MODEL_LIFECYCLE.md)

## 1. Environments

| Env | Where | Bucket | Notes |
|---|---|---|---|
| Local | Developer Mac, `docker compose` | `avtoline-media-dev` | ML services optional profile `ml` |
| Production | Vatan VDS (`/opt/avtoline`), `deploy/docker-compose.yml` | `avtoline-media` (prefixes `ml-dataset/`, `ml-models/`) | Same host as backend |
| Training | Mac or Runpod (on demand) | reads `ml-dataset/`, writes `ml-models/` | Never has write access to listing media |

No staging environment exists today; phase 1 is shadow-only, so production shadow acts as staging.
A staging environment is required before phase 3 ([TODO ML-OPS-06](TODO.md)).

## 2. Deployment

- Images built on the server like the backend (`docker compose build ml-api …`), tagged with the git SHA.
- `ml-api`, `ml-consumer`, `ml-worker`, `ml-beat` are added to `deploy/docker-compose.yml`; internal network only; no Caddy route.
- Alembic `upgrade head` runs as a one-shot `ml-migrate` service before the others start (`depends_on: service_completed_successfully`).
- Migrations are backward compatible for one release (expand → migrate → contract), so rollback = previous image.
- Spring flag `app.ml.outbox.enabled` is turned on only after ML is deployed and healthy.
- Resource limits (compose): `ml-worker` 2 GB / 2 CPUs, `ml-api` 512 MB, `ml-consumer` 256 MB.

## 3. Monitoring

### Metrics (Prometheus format, `/metrics`)

| Metric | Type | Labels |
|---|---|---|
| `ml_outbox_backlog` | gauge | `event_type` |
| `ml_outbox_oldest_unprocessed_seconds` | gauge | |
| `ml_events_processed_total` | counter | `event_type`, `status` |
| `ml_inference_seconds` | histogram | `task`, `model_version` |
| `ml_predictions_total` | counter | `task`, `model_version`, `top_class` |
| `ml_media_failures_total` | counter | `reason` (`unreadable`, `missing`, `too_large`, `timeout`) |
| `ml_agreement_ratio` | gauge | `task`, `against` (`llm`, `admin`), `window` |
| `ml_drift_psi` | gauge | `task`, `model_version` |
| `ml_erasure_lag_seconds` | gauge | |

### Dashboards

1. **Admin accuracy dashboard** (admin panel, via Spring proxy): agreement over time, confusion matrix,
   false rejects/approves with drill-down to listings, per-model comparison. Product-facing.
2. **Operational dashboard** (Grafana, later): backlog, latency, errors, resource usage. Engineering-facing.

### Alerts

| Alert | Condition | Severity |
|---|---|---|
| Backlog stuck | oldest unprocessed > 15 min | high |
| Dead letters | any `DEAD` event in last hour | high |
| Erasure lag | > 24 h | high |
| Agreement drop | agreement vs admin < baseline − 5 pp (7-day window) | medium |
| Drift | PSI > 0.2 | medium |
| Media failures | > 5 % of media in 1 h | medium |
| Model load failure | readiness false > 5 min | high |

Alert channel: Telegram admin bot (existing notification path), to be wired in ML-OPS-02.

## 4. Logging

- JSON via `structlog`; fields: `ts`, `level`, `service`, `event`, `request_id`, `event_id`, `snapshot_id`, `task`, `model_version`.
- Never logged: raw description text, phone numbers, e-mails, tokens, seller ids (only `seller_key`).
- Retention follows existing Docker log rotation.

## 5. Security

| Threat | Control |
|---|---|
| Public exposure of ML API | Internal Docker network only; no Caddy route; `X-Internal-Token` |
| Excessive storage rights | Separate R2 API token: read listing media, read/write `ml-*` prefixes only |
| Excessive DB rights | Dedicated DB role: owner of `ml` schema; `SELECT` + limited `UPDATE` on `public.ml_outbox_events`; nothing else in `public` |
| Malicious media (decompression bombs, crafted video) | Pillow `MAX_IMAGE_PIXELS`, size caps, ffmpeg in subprocess with timeout and limited codecs, non-root, read-only FS |
| Tampered model artefact | sha256 verified on load against registry |
| Supply chain | `uv.lock` pinned hashes, licence allow-list, Dependabot/Renovate, image scan (Trivy) |
| Secrets in git | `detect-secrets` pre-commit; secrets only in `deploy/.env` (never committed) |
| PII leakage into datasets | Masking at intake; seller pseudonyms; no raw text in logs |

## 6. Privacy

- **Legal basis and Terms of Service** must cover using listing content to improve moderation and
  features. Product decision D-06: the ToS clause is added when the first ML capability goes live for
  users, not earlier ([TODO ML-OPS-04](TODO.md)). Open point for legal review: whether listing content
  may be used for training before that clause exists. Until confirmed, capture can run but training uses
  only our own catalogue data (D-11) and data covered by consent.
- Erasure within 24 h of deletion events ([DATA_MODEL §5](DATA_MODEL.md#5-data-lifecycle-and-retention)).
- Licence plates and faces: blurred in every dataset copy and, once capability `privacy.blur_published`
  is live, on public photos ([ADR-0013](adr/0013-face-and-plate-blurring.md), D-05).
- Data never leaves our infrastructure except to the training host (Mac / Runpod), which receives only
  dataset copies and deletes its working copy after a run.

## 7. Cost

| Item | Estimate |
|---|---|
| Inference | Existing VDS CPU — no extra cost while load is low |
| R2 storage | ~0.015 $/GB-month; 100 k images ≈ 30 GB ≈ 0.5 $/month |
| Training | Runpod GPU on demand, ~0.3–2 $/hour; a typical fine-tune < 10 $ |
| Gemini | Unchanged until the LLM gate passes |

## 8. Runbooks (to be written with the code)

- Outbox backlog growing · Dead-lettered event · Model rollback · Erasure request by hand · Rotating the internal token · Restoring the `ml` schema from backup.
