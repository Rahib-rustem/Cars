# ADR-0006 — Dedicated `ml` schema and R2 prefixes

- Status: Accepted
- Date: 2026-12-08

## Context
ML needs durable storage for snapshots, labels, predictions, the model registry and dataset copies, and
must not interfere with Spring's schema or files.

## Decision
- Same Postgres instance, separate `ml` schema owned by a dedicated role; migrations by Alembic.
  Spring's Flyway never touches `ml`; Alembic never touches `public` (except reading/updating
  `ml_outbox_events` processing columns through grants).
- Same R2 bucket per environment, separate prefixes `ml-dataset/` and `ml-models/`, a separate R2 token
  scoped to them (plus read on listing media), not served via the public media domain.

## Consequences
- + No new database server; backups cover ML automatically.
- + Clear ownership; independent migrations.
- − Shared instance resources; heavy ML queries must stay off peak (materialized views, batched jobs).
- Revisit (separate instance) if `ml` grows beyond ~20 % of DB load.
