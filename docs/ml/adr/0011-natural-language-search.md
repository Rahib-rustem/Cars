# ADR-0011 — Natural-language search with own models

- Status: Proposed
- Date: 2026-12-08

## Context
Users will be able to type a search in their own words, e.g. *"2015-dən təzə ağ Prado, dizel, 40 min
manata qədər"* or *"ailə üçün qənaətcil sedan"*. New AI features are built on own models, not on an LLM
(product decision). The existing filter search (`CarSpecification.filter`) must keep working unchanged.

## Decision
1. **The model never writes SQL.** It turns the text into a **structured filter object** whose fields are
   exactly the existing search API parameters (make, model, yearMin/Max, priceMin/Max, fuelType,
   transmission, bodyType, color, mileage, drivetrain, …) with catalogue ids and enum constants. Spring
   validates it and runs the existing, parameterised search. No new query path, no injection surface.
2. **Hybrid parser, own models only:**
   - deterministic layer: number/currency/unit/range grammar (`40 min`, `40k`, `$`, `2015-dən`, `-ə qədər`),
     catalogue gazetteer with aliases and typo tolerance;
   - learned layer: a small multilingual token-classification model (XLM-R family, ONNX, CPU) for slot
     tagging, plus an intent/attribute classifier for vague wishes ("qənaətcil", "ailə üçün", "təzə");
   - semantic fallback: text embeddings + pgvector over listing text and catalogue names for what filters
     cannot express; results are ranked, never invented.
3. **Show what was understood.** The UI shows the parsed filters as removable chips; the user can edit
   them. Each edit is a training label.
4. **Additive and flagged.** A new entry point next to the existing search, behind a flag
   ([ADR-0009](0009-observer-only-integration.md)). If the parser fails or is slow (> 150 ms p95), the
   request falls back to plain keyword search.
5. **Privacy (data minimisation, D-12).**
   - Never linked to a user account; a random session pseudonym that rotates every 24 h; no IP, no device id.
   - PII (phones, e-mails, names in free text) masked before storage.
   - **Raw query logs** (masked text, parsed filters, chip edits, clicks): **90 days**, then deleted.
   - **Training examples** kept longer only if non-identifying: either the same normalised query came from
     ≥ 5 distinct sessions (k-anonymity), or a human reviewed it into the golden set.
   - Aggregates (counts per filter, per day) kept indefinitely.
   - Stated in the privacy policy before the feature goes live.

## Consequences
- + Same results quality and security as the current search; only the input becomes easier.
- + Every user correction improves the model; no per-query LLM cost.
- − Needs a labelled query set (bootstrapped from catalogue templates, then real queries + chip edits).
- − Vague wishes need a curated attribute map, expressed in the same filter object as precise queries
  (D-10, [SEARCH §4](../SEARCH.md#4-models)); multi-value wishes become ranking boosts, never hidden results.

## Alternatives considered
- **LLM text-to-SQL:** cost per query, injection and hallucination risk, contradicts the own-models decision. Rejected.
- **LLM text-to-filters:** safer, still per-query cost and external dependency. Allowed only as an offline
  labelling aid, never in the serving path.
- **Pure keyword search:** cannot handle ranges, synonyms and Azerbaijani morphology. Kept as fallback.
