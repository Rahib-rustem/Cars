# ADR-0009 — ML is integrated as an observer only

- Status: Accepted (product owner, 2026-12-08)
- Date: 2026-12-08
- Supersedes: the failure semantics of [ADR-0002](0002-outbox-integration.md) ("if the outbox insert
  fails, the domain transaction rolls back"). Everything else in ADR-0002 stays in force.

## Context
The product owner requires that the existing process — listing creation, rules/Gemini moderation,
admin approve/reject, deletion, API responses and UI — stays exactly as it is. ML only watches and
learns. ADR-0002 made the outbox insert atomic with the domain change, which means a failure on the ML
table could roll back a moderation decision: an ML problem would change the existing flow.

## Decision
- Spring writes the outbox row inside the domain transaction, **isolated by a savepoint**:
  - the domain change rolls back ⇒ the event rolls back with it (no event for something that did not happen);
  - the outbox insert fails ⇒ only the savepoint rolls back; the failure is logged and counted
    (`ml_outbox_publish_failures_total`); the domain transaction commits exactly as without ML.
- `MlOutboxPublisher` never throws into its caller (serialisation or schema problems: log, count, skip).
- Everything is behind `app.ml.outbox.enabled`, default `false`; when off, no code path changes.
- A daily reconciliation job erases ML data of listings and users that no longer exist in Spring, so a
  lost erasure event cannot keep personal data (ML-ERA-02).
- ML does not influence any outcome. Assist/auto stages ([ADR-0004](0004-shadow-mode-and-llm-gate.md))
  need a separate product decision and are out of scope until then.
- New ML-powered features (NL search, image-first form, price) are **additive**: they ship as new,
  flagged entry points and never replace an existing path without a separate decision.

## Consequences
- + The existing process is unchanged: same outcomes, same responses, no new failure mode.
- + Proven by Spring tests OBS-01…OBS-05 ([CASES](../CASES.md#obs--observer-guarantee-spring-side)).
- − An outbox failure loses that one event. Training tolerates rare gaps; erasure is backed by reconciliation.

## Alternatives considered
- **Keep ADR-0002 atomicity:** no lost events, but an ML table problem can fail moderation. Rejected.
- **Publish after commit (`@TransactionalEventListener(AFTER_COMMIT)` + new transaction):** also safe for
  the main flow, but loses events on a crash between commit and publish more often than the savepoint
  variant and needs a second transaction per decision. Kept as fallback if savepoints prove impractical
  with the JPA transaction manager.
