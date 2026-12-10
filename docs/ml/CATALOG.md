# Catalogue in ML — label space and vehicle knowledge

> Related: [ADR-0010](adr/0010-catalogue-as-label-space.md) · [VISION_PIPELINE](VISION_PIPELINE.md) ·
> [TEXT_PIPELINE](TEXT_PIPELINE.md) · [SEARCH](SEARCH.md) · [DATA_MODEL](DATA_MODEL.md)

## 1. Why the catalogue matters

The models must recognise vehicles the way **our** product describes them. The catalogue already holds
that knowledge, curated and being verified now:

| Level | Spring table | What ML learns / uses |
|---|---|---|
| Category | `vehicle_categories` | car vs. moto vs. truck …; first split for detection and view |
| Make | `vehicle_makes` | `image.make`, text/search entity `make` |
| Model group | `vehicle_model_groups` | coarse class when the exact model is uncertain (e.g. "3 Series") |
| Model | `vehicle_models` | `image.model` (masked by make), entity `model` |
| Generation (incl. restyling) | `vehicle_generations` (`year_from`, `year_to`, `offered_years`, names per category) | `image.generation`; year range; restyling = its own generation, so pre/post-facelift are distinct classes |
| Modification | `vehicle_modifications` (fuel, gear, transmission, engine volume, power, seats, doors) | consistency constraints; autofill of technical fields once the generation is known |
| Reference options | `vehicle_reference_options` (`COLOR`, `FUEL_TYPE`, `TRANSMISSION`, `MARKET`, `EXTRA`, …) | colour classes, enum vocabularies for text and search |

## 2. How it gets to ML (read-only, versioned)

```
Spring Flyway (additive): CREATE VIEW ml_catalog_makes / _models / _generations / _modifications / _options
        │  SELECT granted to the ml role only; no change to tables or to the verify/sync code
        ▼
ml catalogue sync (nightly + on demand) ──► ml.catalog_versions (hash, created_at, node counts)
                                          └► ml.catalog_nodes (version, level, catalogue_id, parent_id, names, attrs jsonb)
                                          └► ml.catalog_remaps (from_version, to_version, from_id, to_id, reason)
```

- A new version is created only when the content hash changes.
- `vehicle_catalog_deletions` and id changes between versions produce `catalog_remaps`
  (`merged`, `renamed`, `deleted`). A deleted node without a successor turns its labels into
  `needs_review`; they are never silently dropped.
- Photo/thumbnail columns are copied as **keys in our own storage only**; external URLs are never
  stored or fetched.

## 3. Name → id resolution

`listing.submitted` carries `make` / `model` names and optional `generationId` / `modificationId`.
On intake ML resolves names to catalogue ids:

1. Exact match on normalised name (case, diacritics, `-`/space, Cyrillic ↔ Latin transliteration).
2. Alias table `ml.catalog_aliases` (curated + learned from search/edits): `Mers` → Mercedes-Benz,
   `Kamri` → Camry, `Prado` → Land Cruiser Prado, `E39` → 5 Series generation E39.
3. If still ambiguous: store the name, `resolution = unresolved`, no identity label from the seller.

Resolution outcome is stored on the snapshot (`resolution` ∈ `exact`, `alias`, `unresolved`) so weak
labels from unresolved names are never used for training.

## 4. Catalogue knowledge as training signal

| Use | How |
|---|---|
| Hierarchy masking | `image.model` scores only models of the predicted make; `image.generation` only generations of the model |
| Year constraint | `listing.year` must fall in the generation's years / `offered_years`; violation → `listing.seller_mismatch` signal |
| Technical constraints | fuel, transmission, engine volume, power, seats, doors must exist in some modification of the generation; doors only from the body name (existing rule) |
| Label cleaning | seller labels that violate constraints get lower weight or go to review |
| Hard negatives | sibling generations (pre vs post restyling), twins and rebadges (e.g. Toyota/Lexus, Hyundai/Kia platforms) are sampled together in training batches |
| Text vocabulary | names, aliases, generation codes and option names feed the tokenizer gazetteer for [TEXT_PIPELINE](TEXT_PIPELINE.md) and [SEARCH](SEARCH.md) |
| Zero/few-shot start | catalogue names as CLIP text prompts give first pre-labels for make/body/colour before enough listings exist |
| Reference photos | generation/modification photos are **our own data** (D-11): one or more clean reference images per generation — prototypes for few-shot recognition, hard negatives between restyling pairs, and annotator references. Used only from verified catalogue versions |

## 5. Verified-first rule

The catalogue check runs daily and is expected to finish within days. A fine-grained head (model,
generation) for a make, and any use of its reference photos, starts only from a catalogue version where
that make is verified; until the check finishes, catalogue data is synced but not used for training. Make-level and body/colour heads do not wait.
Training never modifies the catalogue; disagreements found by models are reported to the catalogue owners
as a list (e.g. "generation X photos look like generation Y") for a human decision.

## 6. What is not allowed

- Using third-party photos outside the rules of [ADR-0014](adr/0014-bootstrap-image-data.md) (training
  only, private, provenance-tagged, never published).
- Writing to catalogue tables or calling the catalogue verify/sync code from ML.
- Storing or fetching external image URLs.
