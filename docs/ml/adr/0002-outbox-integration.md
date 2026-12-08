# ADR-0002 — Transactional outbox for Spring → ML integration

- Status: Accepted
- Date: 2026-12-08

## Context
ML needs every submission, moderation decision, admin decision and deletion. ML is integrated
**strictly as an observer** (product decision, 2026-12-08): the existing listing, moderation, admin and
deletion flow must not change in any way, and a problem on the ML side must never slow down, fail or
alter it. Losing an occasional training event is acceptable; changing a moderation outcome is not.

## Decision
- Spring inserts events into `public.ml_outbox_events` inside the transaction of the domain change,
  **isolated by a savepoint**:
  - domain change rolls back ⇒ the event rolls back with it (no event for something that did not happen);
  - outbox insert fails ⇒ only the savepoint is rolled back, the error is logged and counted
    (`ml_outbox_publish_failures_total`), and the domain transaction commits exactly as before.
- The publisher never throws into the caller: serialisation or schema problems are logged and skipped.
- The whole publisher is behind `app.ml.outbox.enabled` (default `false`); when off, no code path changes.
- Missed erasure events are covered by a daily reconciliation job: ML erases snapshots of listings and
  users that no longer exist in Spring (ML-ERA-02).
- The ML consumer polls with `FOR UPDATE SKIP LOCKED`, processes idempotently by event id, and marks rows
  processed. Payloads carry the full state needed (event-carried state transfer); ML does not read other
  `public` tables. Synchronous HTTP is used only for read-only stats (phase 1) and upload checks (phase 2,
  only after a separate product decision).

## Consequences
- + The existing process is unchanged: same outcomes, same responses, no new failure mode.
- + No phantom events (an event exists only if its domain change committed).
- + ML can be down for hours; it catches up.
- + No new infrastructure (Postgres already exists).
- − An outbox failure loses that event (rare; DB-level failure only). Training tolerates it; erasure is
  backed by reconciliation.
- − Polling latency (seconds) — acceptable for an observer.
- − Spring must maintain publishers on every relevant path (covered by integration tests, ML-INT-03).

## Alternatives considered
- **Direct HTTP call from Spring:** loses events when ML is down, adds latency. Rejected.
- **Kafka / RabbitMQ:** new infrastructure for a small volume. Revisit if volume exceeds ~50 events/s.
- **CDC (Debezium) on existing tables:** couples ML to Spring's internal schema. Rejected.
- **ML reads `public` tables directly:** same coupling problem. Rejected.
