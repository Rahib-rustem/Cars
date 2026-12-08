# Text Pipeline — what the models learn from descriptions

> Related: [CATALOG](CATALOG.md) · [SEARCH](SEARCH.md) · [DATA_MODEL §3.7](DATA_MODEL.md#task-catalogue) ·
> [CASES — TXT](CASES.md#txt--text-handling)

## 1. Purpose

The seller's description is the second richest signal after photos. The text models answer:

1. **Is the text acceptable?** (on topic, no insults, no contact details or links that bypass the site, no fraud patterns)
2. **What does the text say about the car?** (make/model/generation mentions, condition claims, options, history)
3. **Does the text agree with the form and the photos?** (e.g. form says "not hit", text says "arxa qapı dəyişilib")
4. **Later:** draft a good description from the form + photos (M9), and power natural-language search ([SEARCH](SEARCH.md)).

## 2. Input and normalisation

- Input: `description` from `listing.submitted`, max 4000 chars; languages az, ru, en and mixed.
- Before storage: PII masking (`<PHONE>`, `<EMAIL>`, `<URL>`), Unicode normalisation, az/ru transliteration
  variants unified, language tag ([CASES TXT-01…07](CASES.md#txt--text-handling)).
- Raw text is never stored or logged; only the masked version.

## 3. Tasks

| Task | Output | Labels come from | Notes |
|---|---|---|---|
| `text.topic` | `vehicle_ad`, `off_topic` | admin decisions, Gemini reason codes | existing plan (M5) |
| `text.toxicity` | `ok`, `insult`, `sexual`, `violence`, `hate` (multi-label) | admin + annotators | existing plan (M5) |
| `text.contact_evasion` | `none`, `phone`, `messenger`, `link`, `obfuscated` (e.g. "sıfır əlli…") | regex hits + admin rejects | complements masking: detects spelled-out numbers |
| `text.fraud` | `ok`, `suspicious` (+ pattern: prepayment, too-good price, foreign seller story) | admin rejects with fraud codes | later |
| `text.entities` | spans: `make`, `model`, `generation_code`, `year`, `engine`, `mileage`, `price`, `color`, `option`, `damage_part` | catalogue gazetteer (weak) + annotators | token classification; ids resolved via [CATALOG §3](CATALOG.md#3-name--id-resolution) |
| `text.condition_claims` | `accident_free`, `not_painted`, `painted_parts[]`, `replaced_parts[]`, `customs_cleared`, `one_owner`, `service_history` | annotators; form flags as weak labels | compared with `hasHit` / `painted` / photos |
| `text.options` | catalogue `EXTRA` ids (sunroof, leather, camera …) | form extras as weak labels | feeds autofill of extras |
| `text.consistency` | contradictions with form/photos, each with a reason | derived from entities + claims + vision | moderation signal, never auto-reject alone |
| `text.quality` | `informative`, `too_short`, `copy_paste_template`, `keyword_spam` | annotators | seller advice, ranking |
| `text.embedding` | vector (multilingual) | self-supervised | used by search and duplicate detection |

## 4. Model design

- One multilingual encoder (XLM-R base or smaller distilled variant, MIT/Apache licence), fine-tuned with
  several heads: sequence classification (topic, toxicity, fraud, quality), token classification
  (entities), multi-label (claims, options).
- ONNX export, int8 quantisation, CPU inference; target p95 ≤ 60 ms per description.
- Catalogue gazetteer is applied before the model (candidate spans) and after (id resolution, hierarchy check).

## 5. Training data

| Source | Gives | Notes |
|---|---|---|
| Own listings (masked text) + admin decisions | topic, toxicity, fraud, contact evasion | strongest labels |
| Form fields of the same listing | weak labels for entities, claims, options | noisy; cleaned with catalogue constraints |
| Annotators (Label Studio) | spans, claims, golden sets | κ ≥ 0.8 required |
| Catalogue names, aliases, option names | gazetteer, synthetic sentences for rare makes | no external scraping |

Splits are grouped by seller (templates repeat per seller) and by near-duplicate text.

## 6. Training order

1. `text.contact_evasion` + `text.topic` (direct moderation value, easy labels)
2. `text.entities` (needed by search and consistency)
3. `text.condition_claims`, `text.options`
4. `text.toxicity`, `text.fraud`
5. `text.consistency` (needs 2, 3 and the vision tasks)
6. Description drafting (M9, separate spec)

## 7. Measurement

Same shadow/assist gates as vision ([MODEL_LIFECYCLE §5](MODEL_LIFECYCLE.md#5-release-stages)): agreement
with admin and Gemini per task, per language, per seller type; golden sets frozen per language.
