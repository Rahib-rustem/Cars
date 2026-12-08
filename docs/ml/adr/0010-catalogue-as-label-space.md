# ADR-0010 — The vehicle catalogue is the label space and the knowledge base

- Status: Proposed
- Date: 2026-12-08

## Context
Avtoline has its own vehicle catalogue: make → model group → model → generation (restyling is a separate
generation, with year range) → modification (fuel, gear, transmission, engine volume, power, seats,
doors), plus reference options (colours, fuel types, transmissions, markets, extras). It is being verified
and corrected right now. Every ML output that the product uses (autofill, moderation consistency, search
filters) must speak the same ids as the listing form and the search API, and the models must "know cars"
— not only from photos but from what the catalogue says about each vehicle.

## Decision
1. **One label space.** Every vehicle-identity output (`image.make/model/generation`, `text.entities`,
   `search.query` filters, `listing.identity`) uses **catalogue ids**. Free-text names are resolved to ids
   on intake (see [CATALOG](../CATALOG.md#3-name--id-resolution)).
2. **Versioned copy, read-only.** ML does not read Spring's catalogue tables directly (ADR-0002 rule).
   Spring exposes a stable, read-only set of `ml_catalog_*` SQL views (additive Flyway migration, no
   change to existing tables or to the catalogue verify/sync code); ML copies them into
   `ml.catalog_versions` / `ml.catalog_nodes` nightly and on demand, keyed by a content hash.
3. **Labels pin a catalogue version.** Every label and prediction stores `catalogue_version`. Catalogue
   corrections (merges, renames, deletions — `vehicle_catalog_deletions`) produce an id remap; datasets
   are rebuilt through the remap, never edited in place.
4. **Catalogue knowledge is training signal**, not just a list of classes:
   - hierarchy masks (a model belongs to one make; a generation to one model);
   - constraints (year ∈ generation years; body type, doors, seats, fuel, engine, power per modification;
     doors come only from the body name — existing rule);
   - names and aliases in az/ru/en and colloquial forms for text and search;
   - catalogue generation/modification photos: **owned by Avtoline and stored in our own storage**
     (product owner, 2026-12-08, D-11) — used for training as reference images per generation, subject to
     the verified-first rule below.
5. **Verified-first.** A fine-grained head (model, generation) for a make is trained only from a catalogue
   version in which that make is marked verified by the ongoing catalogue check.

## Consequences
- + Predictions plug straight into the form, search and moderation without mapping layers.
- + Catalogue fixes improve models instead of silently corrupting old labels.
- − Needs a small Spring migration (views) and a remap pipeline in ML.
- − Makes still under verification wait for fine-grained heads.

## Alternatives considered
- **ML reads catalogue tables directly:** couples ML to internal columns that are changing now. Rejected.
- **Own ML taxonomy mapped to the catalogue later:** two sources of truth. Rejected.
- **Catalogue export file in R2:** workable, but views give the same isolation with less code. Revisit if
  ML moves to a separate database.
