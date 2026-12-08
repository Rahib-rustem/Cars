# Natural-language Search

> Related: [ADR-0011](adr/0011-natural-language-search.md) · [CATALOG](CATALOG.md) · [TEXT_PIPELINE](TEXT_PIPELINE.md)

## 1. Goal

Let a user type what they want in az, ru or en — *"2015-dən təzə ağ Prado dizel 40 min manata qədər"* —
and get the same results the filter form would give, with the understood filters shown as chips.
The existing filter search stays unchanged; NL search is a new, flagged entry point in front of it.

## 2. Flow

```
user text
  │
  ▼
normalise (case, transliteration, typos, numbers "40 min" → 40000, "40k", "$")
  │
  ▼
parse ──► rules: ranges, units, currency, years ("2015-dən", "-ə qədər", "arası")
      ──► catalogue gazetteer + aliases → make / model / generation ids
      ──► search.slots model (token classification) → colour, fuel, body, transmission, drivetrain …
      ──► search.attributes model → vague wishes → curated filter templates
  │
  ▼
SearchFilters (validated against the existing search API parameters)
  │
  ├── Spring runs the existing parameterised search (no SQL from ML)
  └── leftover words with no filter → semantic re-ranking (text embeddings, pgvector)
  │
  ▼
results + chips "Toyota Land Cruiser Prado · 2015+ · ağ · dizel · ≤ 40 000 AZN" (each removable)
```

## 3. Output contract (`search.query`)

Agreed format (product owner, D-10): every query — precise or vague — becomes **one structured filter
object**, e.g. *"2015 qara Prius avtomat, 15 min-ə qədər"* →

```json
{ "brand": "Toyota", "model": "Prius", "year": 2015, "transmission": "automatic", "color": "black", "max_price": 15000 }
```

The service emits the same content in the names and values the existing search API accepts (mapping
table below), so Spring runs it without translation:

| Product field | Search API parameter | Value rule |
|---|---|---|
| `brand` | `make` | catalogue make name/id |
| `model` | `model` | catalogue model name/id, must belong to `make` |
| `year` | `yearMin` = `yearMax` | a bare year means that year; "2015-dən" → `yearMin` only; "2015-2018" → both |
| `min_price` / `max_price` | `priceMin` / `priceMax` (+ currency) | AZN unless a currency is named |
| `transmission` | `transmission` | enum: `MANUAL`, `AUTOMATIC`, `SEMI_AUTOMATIC`, `CVT` |
| `fuel` | `fuelType` | enum: `GASOLINE`, `DIESEL`, `ELECTRIC`, `HYBRID`, `PLUG_IN_HYBRID`, `LPG`, `CNG` |
| `color`, `body_type`, `drivetrain` | `color`, `bodyType`, `drivetrain` | catalogue reference values |
| `max_mileage` | `mileageMax` | km; miles converted |

```json
{
  "filters": {
    "make": "Toyota", "model": "Land Cruiser Prado",
    "yearMin": 2015, "priceMax": 40000, "priceCurrency": "AZN",
    "fuelType": "DIESEL", "color": "white"
  },
  "unparsed": ["təzə"],
  "attributes": [{ "code": "LOW_MILEAGE", "confidence": 0.74 }],
  "confidence": 0.88,
  "modelVersion": "search-slots-v1"
}
```

- Field names and values are exactly those accepted by `CarSpecification.filter` (enum constants,
  catalogue names/ids). A JSON Schema in `contracts/ml-search/` (with the API work) enforces it.
- Low confidence for a slot → the slot is left out (never guess a filter that hides results).

## 4. Models

| Task | Type | Labels come from |
|---|---|---|
| `search.slots` | token classification (XLM-R small, ONNX, CPU) | synthetic queries from catalogue templates → real queries + chip edits |
| `search.attributes` | multi-label: `ECONOMICAL`, `FAMILY`, `NEW`, `LOW_MILEAGE`, `CHEAP`, `PREMIUM`, `OFFROAD` … | curated map agreed with product; clicks |
| `search.embedding` | bi-encoder for semantic re-ranking | listing title/description (masked) ↔ query, from clicks |
| `search.spelling` | character model / symspell over the catalogue vocabulary | catalogue + query logs |

Vague wishes are mapped into the **same filter object** (D-10). Starting templates (versioned config, not
model weights; tuned from chip edits and clicks):

| Attribute | Example words | Becomes |
|---|---|---|
| `ECONOMICAL` | qənaətcil, az yanan, экономичный | `engineSizeMax: 1600`; hybrid/electric ranked first |
| `FAMILY` | ailə üçün, geniş, семейный | `seats: 7` if "7 yerlik", else body ∈ suv/minivan/wagon ranked first |
| `NEW` | təzə, yeni, свежий | `yearMin: current year − 3` |
| `LOW_MILEAGE` | az sürülüb, маленький пробег | `mileageMax: 60000` |
| `CHEAP` | ucuz, büdcəli | `priceMax`: 25th percentile of the matched segment |
| `PREMIUM` | premium, lüks | premium makes ranked first |
| `OFFROAD` | yolsuzluq, джип | `drivetrain: AWD/4WD` ranked first, body suv/pickup |

Rule: where the search API takes a single value but the wish means several (e.g. "hybrid **or** electric"),
the wish becomes a **ranking boost**, not a filter — a vague word must never hide matching listings.
Every applied template is shown as a removable chip.

## 5. Learning loop

- Every query stores: masked text, parsed filters, chips the user removed/added, clicked and contacted
  listings — no user id, no IP; a session pseudonym rotating every 24 h.
- Retention (D-12): raw logs **90 days**; longer only for queries seen from ≥ 5 distinct sessions or
  reviewed into the golden set; daily aggregates kept ([ADR-0011](adr/0011-natural-language-search.md)).
- Removed chip ⇒ negative label for that slot; added filter ⇒ missing slot label; click/contact ⇒
  relevance label for re-ranking.
- Weekly evaluation on a frozen golden set of real queries per language.

## 6. Quality gates

| Metric | Gate before public rollout |
|---|---|
| Slot F1 on golden set (az / ru / en) | ≥ 0.92 / 0.90 / 0.90 |
| Exact-filter match rate | ≥ 0.80 |
| "Zero results caused by a wrong filter" | ≤ 2 % of queries |
| Latency p95 (parse) | ≤ 150 ms, fallback to keyword search above it |

## 7. Edge cases

Listed in [CASES — SRCH](CASES.md#srch--natural-language-search): contradictory ranges, unknown models,
ambiguous names (e.g. "Prado" vs model list), mixed languages, prices in USD/EUR, mileage in miles,
queries with phone numbers or abuse, empty/one-word queries, injection-looking input.
