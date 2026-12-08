# ADR-0002 — Transactional outbox for Spring → ML integration

- Status: Accepted · failure semantics superseded by [ADR-0009](0009-observer-only-integration.md)
- Date: 2026-12-08

## Context
ML needs every submission, moderation decision, admin decision and deletion. It must never slow down
or break moderation, and it must never miss an event (labels and erasure depend on it).

## Decision
Spring inserts events into `public.ml_outbox_events` in the same transaction as the domain change.
The ML consumer polls with `FOR UPDATE SKIP LOCKED`, processes idempotently by event id, and marks rows
processed. Payloads carry the full state needed (event-carried state transfer); ML does not read other
`public` tables. Synchronous HTTP is used only for read-only stats (phase 1) and upload checks (phase 2).

## Consequences
- + No lost events (atomic with the domain change); no dual-write problem.
- + ML can be down for hours; it catches up.
- + No new infrastructure (Postgres already exists).
- − Polling latency (seconds) — acceptable for shadow mode.
- − Spring must maintain publishers on every relevant path (covered by integration tests, ML-INT-03).

## Alternatives considered
- **Direct HTTP call from Spring:** loses events when ML is down, adds latency. Rejected.
- **Kafka / RabbitMQ:** new infrastructure for a small volume. Revisit if volume exceeds ~50 events/s.
- **CDC (Debezium) on existing tables:** couples ML to Spring's internal schema. Rejected.
- **ML reads `public` tables directly:** same coupling problem. Rejected.
