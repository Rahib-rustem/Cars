# ML events contract

JSON Schemas (draft 2020-12) for the events Spring writes to `public.ml_outbox_events` and the
ML service consumes. **These files are the single source of truth**: both sides validate against
them in tests. Background: [docs/ml/API_CONTRACT.md](../../docs/ml/API_CONTRACT.md),
[ADR-0002](../../docs/ml/adr/0002-outbox-integration.md).

## Files

| File | What it describes |
|---|---|
| `envelope.v1.schema.json` | One outbox row: `id`, `eventType`, `schemaVersion`, `aggregateId`, `occurredAt`, `payload` |
| `listing.submitted.v1.schema.json` | Listing entered moderation (create or resubmit); full listing state |
| `moderation.decided.v1.schema.json` | One automated moderation stage (`RULES`, `SAFETY`, `POLICY`, `TRUST_GATE`) |
| `admin.decided.v1.schema.json` | Admin approved or rejected a listing |
| `listing.erased.v1.schema.json` | Listing deleted; ML erases every trace of it |
| `user.erased.v1.schema.json` | Account deleted; ML erases every trace of the user's listings |
| `examples/valid/*.json` | Payloads that must validate |
| `examples/invalid/*.json` | Payloads that must be rejected, one defect each |

Example files are named `<eventType>.v<N>.<case>.json`; the prefix selects the schema.

## Rules

- **Naming.** A schema file is `<eventType>.v<N>.schema.json`; its `$id` is
  `urn:avtoline:ml-events:<eventType>:v<N>`.
- **Closed objects.** Every object has `additionalProperties: false`, so a field Spring sends
  by mistake (for example a phone number) fails the Spring contract test instead of reaching ML.
  The ML consumer itself still ignores unknown fields at runtime.
- **Versioning.** Adding an optional field: update the schema, keep the version. Renaming,
  removing, changing a type or adding a required field: new file `v<N+1>`. Spring publishes a new
  version only after ML supports it; ML supports the current and the previous version.
- **No personal data beyond ids.** Seller and admin ids are pseudonymised by ML on intake.
  Free-text moderation messages, raw provider output, contact details and admin notes are never
  part of an event. `description` is the only free text; ML masks it before storage.
- **No URLs.** Media are referenced only by the object key in our own bucket (`s3Key`). The key
  pattern rejects schemes, hosts, leading slashes and `..`.
- **Time.** Timestamps are RFC 3339 `date-time`; Spring sends UTC.
- **Enums mirror Spring.** `fuelType`, `transmission`, `condition`, `currency`, `mileageUnit`,
  `stage`, `decision` and `kind` use exactly the Java enum constants. A new constant in Spring is a
  schema change.

## Checking

ML side (runs in the pre-push hook and CI):

```bash
cd ml && uv run pytest tests/contract -q
```

Spring side: a JUnit test validates the real `MlOutboxPublisher` output for every event type
against these files (ML-INT-02).
