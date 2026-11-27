# Vehicle Catalog — Architecture, Data & Operations

> Internal smart catalog for Avtoline listing creation. Progressive cascade is owned by Avtoline (`cars-catalog`). Temporary import scripts may still name an external marketplace; those scripts are deleted after the import phase.

---

## Table of Contents

1. [Overview](#1-overview)
2. [Data Sources](#2-data-sources)
3. [What We Have (Complete)](#3-what-we-have-complete)
4. [Known Catalog Gaps](#4-known-catalog-gaps)
5. [On-Disk Data Layout](#5-on-disk-data-layout)
6. [REST API](#6-rest-api)
7. [Smart Cascade Flow](#7-smart-cascade-flow)
8. [Makes UI — Popular vs All](#8-makes-ui--popular-vs-all)
9. [Fetch Pipeline & Commands](#9-fetch-pipeline--commands)
10. [Coverage Report](#10-coverage-report)
11. [Fallback Behaviour](#11-fallback-behaviour)
12. [Operational Notes](#12-operational-notes)
13. [Future: Vehicle Kind Categories (Minik / Yük / Motosiklet)](#13-future-vehicle-kind-categories-minik--yük--motosiklet)

---

## 1. Overview

The vehicle catalog powers the **progressive listing form** (create/edit listing). Each step only shows options valid for prior selections.

```
Marka → Model → İl → Vəziyyət → Ban növü → Nəsil → Mühərrik → Ötürücü → Sürətlər qutusu → Modifikasiya → Yer sayı → Rəng → Bazar
```

| Layer | Responsibility |
|-------|----------------|
| **Import scripts** (temporary) | Pull external catalog data, normalize, write JSON under `backend/src/main/resources/data/` |
| **VehicleCatalogService** | Load JSON at startup, server-side cascade filtering |
| **Optional live sync** | `ExternalCatalog*` clients — off by default (`VEHICLE_CATALOG_LIVE_SYNC=false`) |
| **Frontend progressive flow** | `VehicleProgressiveFlow`, pickers, `useVehicleCascadeProfile` |

---

## 2. Data Sources

### Source A — Catalog metadata (makes, models, meta)

**Script:** `scripts/fetch-external-catalog.py`  
**Output:** `vehicle-catalog.json`

| Field | Description |
|-------|-------------|
| `makes[]` | All car makes + nested `models[]` |
| `popularMakeIds[]` | Popular makes (12 IDs) |
| `categories` | Body types (Sedan, SUV, …) |
| `colors`, `fuel_types`, `transmissions` | Global option lists |
| `gears` | Drivetrain: Arxa / Tam / Ön |
| `markets` | Import market: Amerika, Avropa, Koreya, … |
| `extras` | Equipment: ABS, kamera, dəri salon, … |
| `seats_number`, `engine_volumes`, `years` | Reference lists |

**Kurasiya qorunur (2026-10-18).** Mənbə hansı modellərin olduğunu və adlı qrupları (BMW "5-series"…) müəyyən edir; **bizim** populyar sıramız — qruplarda `popular`/`sortOrder` və tək-modelli populyar qruplar (commit `253e6c2a`, picker-də Sonata, Elantra… əvvəldə) — hər yenilənmədə saxlanılır (`preserve_curated`, test: `python3 -m unittest scripts/test_fetch_external_catalog.py`).

| | Əvvəl | Sonra |
|---|---|---|
| `fetch-external-catalog.py` | faylı mənbədən sıfırdan yazırdı → 12 oktyabr yenilənməsi 19 markada populyar sıranı sildi (Hyundai 6 qrup → 1, picker əlifba ilə: Accent, Aslan, Atos…) | əvvəlki faylın kurasiyasını yeni dataya tətbiq edir; mənbədən itən model geri qaytarılmır; `--merge-only --previous <fayl>` şəbəkəsiz bərpa |
| 8 model (Chevrolet Damas, IM LS8/LS9 EREV, Isuzu Remax, Mercedes Metris / S580 e 4MATIC, UAZ 452 / Profi) | kataloqda | mənbədə yoxdur, heç bir elanda istifadə olunmur → çıxarıldı (IM: "LS8 EREV" mənbədə "Max+"/"Ultra" variantlarına bölünüb) |

**Yanacaq növləri nəsil üzrə (2026-10-18, kod xətası).** `VehicleCatalogService.supplementModificationsFromSpecs` elanlardan yığılmış model-səviyyəli `vehicle-model-specs.json` variantlarını **hər nəslə** süni modifikasiya kimi əlavə edirdi → 665 nəsil / 213 model həmin nəsildə olmayan yanacaq göstərirdi (2012 Kia Sorento → Hibrid / Plug-in Hibrid; mənbədə Benzin, Dizel, Qaz). İndi yalnız real modifikasiyası olmayan nəslə əlavə olunur (test `modelProfile_generationWithRealMods_offersOnlyItsOwnFuelTypes`).

**Uyğunluq yoxlaması (2026-10-18).** `scripts/verify-catalog-vs-external.py` (yalnız oxuyur) hər modeli mənbə ilə müqayisə edir — JSON və **işləyən API-nin dilerə təklif etdiyi** (`SAYT …` sətirləri) — və hər marka üçün `docs/catalog-parity/<marka>/NOTES.md` (açıq / həll olunmuş, ilk görülmə tarixi), `FACTS.md` (bizdəki şəkil) yazır; populyar olmayanlar `docs/catalog-parity/others/`. Hər gecə 03:00 `launchd` (`~/Library/LaunchAgents/az.avtoline.catalog-verify.plist` → `scripts/catalog-verify.sh`, 1500 model/gecə, hər model 7 gündən bir; `/bin/bash`-a Full Disk Access lazımdır, layihə `~/Desktop`-dadır). Hər sorğuya 30 s ümumi limit (əvvəl tarpit bir sorğunu ~18 saat saxlamışdı). Düzəlişləri marka agentləri (`.claude/agents/catalog-make-*`) edir və öz `AGENT-LOG.md`-lərinə yazır.

### Source B — Generations & modifications — **primary for smart cascade**

**Script:** `scripts/fetch-external-autocatalog.py`  
**Output:** `vehicle-generations/{makeId}.json` (per-make shards)

Per generation:

- `id`, `name` (e.g. `I`, `I Restaylinq`), `yearsLabel`, `yearFrom`, `yearTo`
- `photoUrl` / `thumbnailUrl`
- `categories[]` → `modifications[]` with fuel, gear, transmission, engine L, HP, seats, doors

### Source C — Listing aggregation (legacy fallback)

**Script:** `scripts/fetch-external-model-specs.py`  
**Output:** `vehicle-model-specs.json`

Used when generation shards have **no** tree for a model. Fetched for makes with active listings (`npm run catalog:fetch:specs`).

Runtime code talks only to **classpath JSON** or optional `VEHICLE_CATALOG_EXTERNAL_BASE_URL` — never hardcodes a competitor brand name.

### Catalog media (photos / icons)

External CDN URLs in generation shards are migrated to local Avtoline storage:

```bash
npm run catalog:migrate-media:icons   # body silhouettes → apps/public/public/body-categories/
npm run catalog:migrate-media         # download + rewrite shards (--resume)
npm run catalog:migrate-media:dry     # preview
```

- Files (local migrate staging): `backend/data/uploads/catalog/{photos|thumbs|icons|logos}/…`
- **Production / AWS dev:** `npm run catalog:upload-s3` → `s3://{bucket}/uploads/catalog/…` then `npm run catalog:upload-s3:delete-local`
- JSON keys stay relative `catalog/photos/{hash}.jpg` — API expands to S3 when `AWS_ENABLED=true`
- Optional override: `CATALOG_MEDIA_PUBLIC_BASE_URL`

---

## 3. What We Have (Complete)

*Last verified: 2026-10-09 (via `npm run catalog:coverage`).*

| Dataset | Count | Status |
|---------|------:|--------|
| Makes (total) | **364** | Complete from properties API |
| Popular makes | **12** | Mercedes, Hyundai, LADA (VAZ), Toyota, Kia, BMW, Chevrolet, Ford, Opel, Changan, Nissan, Land Rover |
| Models | **5,772** | Complete |
| Gears / markets / extras | **3 / 9 / 14** | Complete |
| Generation shards | **364** | All makes fetched; 0 failures |
| Models with generation tree | **5,055** | Full smart cascade |
| Models without generation tree | **717** | 6 makes fully empty (Cengo, Evolution, OMODA JAECOO, Shandong, Shelby, Yangwang) — the rest spread across 37 other makes, 71% of it in Mercedes alone. See `fix(vehicle-catalog)` commits for the live-audit methodology; ~720 of these still need a live re-check against the external source (crawl paused 2026-10-09 after triggering a Cloudflare bot challenge — resume once that clears, single-process only, see `scripts/fetch-external-posting-catalog.py`'s `crawl_model` dedup fix first) |
| Total generations | **10,237** | |
| Total modifications | **17,671** | |
| Legacy model specs | **1,646** | Popular makes fallback |

**Confirmed example — Hyundai Terracan 2004:**

- Year 2004 → 2 generations: `I (2001–2004)` and `I Restaylinq (2004–2007)`
- Each step filters fuel → gear → transmission → modification server-side
- The form reveals one step at a time, as the source's posting form does: modifications appear only
  after a gearbox is picked (a model with no gearbox options goes straight from drivetrain to
  modification). Before 2026-11-03 the web form listed modifications next to the gearbox choices
  (`ListingDetailsForm.tsx` `showModification`; test `ListingDetailsForm.modificationStep.test.tsx`).
  The app already worked this way (`listing_vehicle_section.dart`).

---

## 4. Known Catalog Gaps

These gaps are **at the source data**, not fetch failures.

### 4.1 Makes with no autocatalog data (6)

Empty `catalogGenerations` for entire brands:

| Make ID | Brand |
|--------:|-------|
| 578 | OMODA JAECOO |
| 632 | Yangwang |
| 858 | Evolution |
| 861 | Shandong |
| 869 | Shelby |
| 884 | Cengo |

**UI behaviour:** No smart cascade; user fills fuel/transmission manually in step 2.

### 4.2 Models without generation tree (~1,106)

The model exists in the properties list but has **no generation/modification tree** (often old, rare, or low-listing-volume models).

**UI behaviour:** Same legacy fallback as §4.1.

### 4.3 Fields never provided by generation data

| Field | Source | Notes |
|-------|--------|-------|
| **Condition** (Yeni/Sürülmüş) | User / derived from year | Not in catalog tree |
| **Color** | `vehicle-catalog.json` colors | Global list, not per-modification |
| **Market** | `markets` in catalog | User selection; not tied to modification |
| **Extras** | `extras` in catalog | Stored on listing; picker UI planned |
| **Price, mileage, location, VIN, description** | User input | Business fields |
| **Photos / video** | User upload | Media pipeline |

### 4.4 Legacy specs scope

`vehicle-model-specs.json` covers makes with active listings (models with zero ads are skipped). Generation shards are primary; specs are a secondary fallback.

### 4.5 Mixed passenger/commercial brands (`kind` filter side-effect) — investigated 2026-08-01

`normalize_model()` in `fetch-external-catalog.py` keeps only `kind == "cars"` entries and drops `kind == "commercial"` (trucks, vans). This is an intentional MVP scope decision (passenger cars only), not a bug — but it has a confusing side-effect: a make whose real lineup is dominated by commercial vehicles still appears in the make picker if it happens to have even one stray `kind: "cars"` model, showing a near-empty, surprising model list for a brand associated with something else entirely (e.g. selecting **KamAz** — a Russian heavy-truck maker with 29 real truck models on the source site, all filtered out — shows exactly one model: **Kama-1**, a genuine small electric city car, correctly rendered but easy to mistake for a data bug).

Audited against the live source API (`properties?property=make`) on 2026-08-01:

- **364 makes stored vs 557 live** — the 193 missing makes are all correctly excluded (zero `kind: "cars"` models each). No real passenger-car makes are being silently dropped.
- **7 makes** are "mixed" (real lineup dominated by commercial, but 1+ stray `cars` model survives): KamAz, Iveco, ZIL, Cengo, JMC, Piaggio, Tazzari. Of these:
  - **KamAz, Iveco, Cengo, Piaggio, Tazzari** — their surviving `cars` model(s) have **0 active listings** on the source site (Kama-1, Iveco Massif, Cengo NL-LC4+2, Piaggio Vespa 400, Tazzari Zero). Real, legitimate vehicles, just no current market activity.
  - **JMC, ZIL** — have real currently-active listings under their `cars` models (JMC: 9 active across Grand Avenue/Vigus Plus; ZIL: 2 active across 111/4104) — genuinely in-use passenger models.
- GAZ and FAW were also flagged by the commercial-vs-cars ratio heuristic but have 30 and 24 real passenger models respectively — not actually confusing, no action needed.

**Decision:** leave the catalog as-is. Every one of these models is a real vehicle, not corrupted/fabricated data — removing any of them (even the 0-activity ones) would mean deleting a legitimate make/model a real seller could still want to list under. Do not prune makes based on this audit; only worth reconsidering if it starts causing real user confusion in practice.

### 4.6 Source A was the wrong catalog — the external source has a second, more authoritative API

A full gap-scan of every standalone (non-grouped) model against `fetch-external-autocatalog.py`'s source — the external site's **public `/autocatalog?make=X&model=Y` browse/compare page** — found **366 "gaps"**: models with zero stored generations and zero live generations on that page either. A first pass assumed these were genuine data gaps (or, for 25 of them, a "hidden under a shorter parent name" pattern like Kia "Cerato Koup" vs plain "Cerato").

**That assumption was wrong, caught 2026-10-06 by direct user pushback on one case (Changan "Deepal L07")** that didn't fit either theory. Driving the external site's own ad-posting form with a real headless browser (Playwright) and capturing its network traffic revealed it actually runs **two entirely separate catalog systems**:

| | `/autocatalog?make=X&model=Y` | `/api/v2/catalog/form_data.json` |
|---|---|---|
| Used by | the public "browse/compare" page | the site's own **ad-posting form** (`/autos/new`) — what real sellers use |
| Param style | `make=X&model=Y` | Ransack predicates: `q[make_id_eq]=X&q[model_id_eq]=Y&q[generation_years][]=...&q[category_id_eq]=...` etc., one field at a time |
| Coverage (this audit) | Empty for 366 models | Had real data for **303 of those 366 (82.8%)** |

Confirmed live for Deepal L07 (`makeId=163`, `modelId=8679`): the public page's embedded JSON has zero entries tagged with that model id anywhere, while the posting-form API returns a full real tree — generation "2024 – 2026, I" with photo, Sedan, Plug-in Hibrid (2 battery variants) / Elektro (56.12 kWh, 252 hp), Arxa, Avtomat — pixel-identical to a live screenshot of the source's own form. Same story for all 25 of the earlier "hidden under parent" cases, including Cerato Koup, which turned out to have its own full 2-generation, 8-modification tree directly — **no parent-borrowing needed**. An earlier fix that made Cerato-Koup-style models borrow a parent model's data, filtered by body type (`vehicle-model-parent-fallback.json` + a `buildParentFallbackProfile` branch in `VehicleCatalogService`), was built and shipped on the wrong premise and has since been **reverted** — every one of those 25 models now has its own real, directly-imported data instead.

**Fix:** `scripts/fetch-external-posting-catalog.py` — reverse-engineered client for the real API (field-by-field Ransack query building, generation-label and modification-name parsing). `scripts/rescan-gaps-via-formdata.py` re-walked all 366 gaps against it. `scripts/import-formdata-trees.py` merged the 303 real trees (743 modifications total) straight into the relevant `vehicle-generations/{makeId}.json` shards — purely additive, since every one of those 366 was genuinely empty beforehand, so there was nothing to conflict with. (The intermediate scan state/report/crawled-tree files were scratch output under `scripts/catalog-verify/` and have been deleted post-import — re-run the scripts above to regenerate them if needed.)

The remaining **63 of 366** came back empty from the real API too — now a high-confidence final gap list (Mercedes 8, Maxus 6, OMODA JAECOO 6, Evolution 5, the rest scattered 1–3 each): true rarities/replicas/concepts with no structured data on either of the source's own systems.

**Lingering, lower-priority finding:** `fetch-external-autocatalog.py` (and everything built on it before this discovery) still only talks to the old, less-complete public page. It happened to be "good enough" for the makes/models that already had real data, but is now known to under-report for others. Not yet revisited — a future full re-fetch should prefer `fetch-external-posting-catalog.py`'s API instead, or use both and merge.

**Related fix, independent of the above — `resolveListingCatalogDisplay` no longer guesses across unrelated models.** This method (shows a saved listing's `generationName`/`modificationName` as text) used to fall back to scanning *every other model in the same make* whenever the listing's own model had no generations entry — matching purely by `generationId`/`modificationId` value, with no check that the match actually belonged to that model. Now: if a specific `modelId` is known but has no generations of its own, it returns `null` names instead of guessing — a missing label beats a wrong one. The one case that still legitimately needs the old any-model-in-this-make search is a named series group (e.g. "E-Class"), which has no flat `modelId` of its own — that path is unchanged. See `VehicleCatalogServiceTest#resolveListingCatalogDisplay_*`.

---

## 5. On-Disk Data Layout

```
backend/src/main/resources/data/
├── vehicle-catalog.json              # Makes, models, meta, popularMakeIds
├── vehicle-generations/
│   ├── .checkpoint.json              # Resume state for autocatalog fetch
│   ├── 1.json                        # Hyundai — all models’ generations
│   ├── 3.json                        # BMW
│   └── …                             # One file per makeId (358 shards)
└── vehicle-model-specs.json          # Legacy fallback (popular models)
```

### Generation shard schema (per make)

```json
{
  "makeId": "1",
  "makeName": "Hyundai",
  "fetchedAt": "…",
  "models": [
    {
      "modelId": "111",
      "modelName": "Terracan",
      "generations": [
        {
          "id": "32",
          "name": "I",
          "yearsLabel": "2001 – 2004",
          "yearFrom": 2001,
          "yearTo": 2004,
          "photoUrl": "https://…",
          "categories": [
            {
              "id": "21",
              "name": "Offroader / SUV, 5 qapı",
              "modifications": [
                {
                  "id": "23222",
                  "fuelTypeId": "1",
                  "fuelTypeName": "Benzin",
                  "gearId": "3",
                  "gearName": "Tam",
                  "transmissionId": "1",
                  "transmissionName": "Mexaniki (MT)",
                  "engineCapacityLiters": 3.5,
                  "engineVolumeCc": 3497,
                  "powerHp": 194,
                  "seats": 5,
                  "doors": 5
                }
              ]
            }
          ]
        }
      ]
    }
  ]
}
```

### Database fields (listing storage)

Migration `V13__car_catalog_fields.sql` adds to `cars`:

- `generation_id`, `modification_id`, `drivetrain`, `market_id`, `extras` (JSON array)

---

## 6. REST API

Base path: `/api/vehicle`

| Method | Path | Purpose |
|--------|------|---------|
| `GET` | `/meta` | Colors, years, gears, markets, extras, fuel types, transmissions |
| `GET` | `/makes?q=&limit=` | Search makes (max 100) |
| `GET` | `/makes/popular` | 12 popular makes only |
| `GET` | `/makes/grouped` | **`popular` + `other`** — all 364 makes |
| `GET` | `/makes/{makeId}/models` | Models for make |
| `GET` | `/makes/{makeId}/models/{modelId}/profile` | **Cascade profile** (see below) |
| `GET` | `/makes/{makeId}/models/{modelId}/categories` | Body types for model |
| `GET` | `/makes/{makeId}/models/{modelId}/variants` | Legacy variants (empty when cascade exists) |

### Profile cascade query parameters

Pass progressively as the user selects each step:

| Param | Filters |
|-------|---------|
| `modelName` | Display / legacy fallback |
| `year` | Generations where year ∈ [yearFrom, yearTo] |
| `generationId` | Single generation |
| `categoryId` / `categoryName` | Body type |
| `fuelTypeId` | Fuel chip |
| `gearId` | Drivetrain |
| `transmissionId` | Transmission |

**Response** includes only valid next options: `years`, `generations`, `categories`, `fuelTypes`, `gears`, `transmissions`, `modifications`, `seats`, `doors`.

---

## 7. Smart Cascade Flow

```mermaid
flowchart TD
    make[Marka] --> model[Model]
    model --> year[İl]
    year --> condition[Vəziyyət]
    condition --> body[Ban növü]
    body --> gen[Nəsil + şəkil]
    gen --> fuel[Mühərrik]
    fuel --> gear[Ötürücü]
    gear --> trans[Sürətlər qutusu]
    trans --> mod[Modifikasiya]
    mod --> seats[Yer sayı]
    seats --> color[Rəng]
    color --> market[Bazar]
```

**Terracan 2004 example:**

```
year=2004 → generations: [I 2001-2004, I Restaylinq 2004-2007]
→ generation → category → fuel → gear → transmission → modification (2.9L / 163 HP)
```

Frontend: `VehicleProgressiveFlow.tsx`, `GenerationPicker`, `ChipPicker`, `ModificationPicker`, `useVehicleCascadeProfile.ts`.

When `profile.generations.length === 0` → `hasCascade = false` → skip cascade steps; fuel/transmission move to specs step.

---

## 8. Makes UI — Popular vs All

UI shows **Populyar markalar** (12) and **all other makes** separately.

| API | Use |
|-----|-----|
| `GET /makes/grouped` | Browse mode — popular section + all 352 other makes (alphabetical) |
| `GET /makes?q=…` | Search — up to 100 matches across all makes |

**MakePicker** (create listing): grouped browse when input is empty; search when user types.

**When a list request fails (2026-11-17).** Before → after: `MakePicker` turned a failed search
into «Nəticə tapılmadı» and a failed grouped list into a skeleton that spun forever;
`ModelPickerPanel` also showed «Nəticə tapılmadı». A real salon on dev typed «Mitsubishi» during a
brief failure and was told the make does not exist. Now a failed request shows
`listing.picker.loadFailed` with a «Yenidən cəhd et» button, logs the cause
(`[make-picker] …` / `[model-picker] …`), and «no results» means only a real empty answer
(`pickerLoadErrors.test.tsx`).

**City picker, same rule (2026-11-26).** Before → after: `CityGridPicker` (create/edit form «Şəhər»)
dropped the error (`catch {}`) and showed «Şəhərləri götürmək mümkün olmadı. Bir az sonra cəhd edin.»
with no button — the only way out was closing and reopening the picker; a dealer e2e run (B1) got
stuck there after one aborted `GET /api/cities`. Now the message sits in a `role="alert"` box with
«Yenidən cəhd et» (refetches the same query), and the cause is logged as
`[city-picker] loading cities failed` (`CityGridPicker.test.tsx`).

**Models mirror the same idea, per make.** `vehicle_models`/`vehicle_model_groups` each carry
their own `popular`/`sort_order` columns (same shape as `vehicle_makes`, added in V76). Grouped
makes (Mercedes, BMW, Lexus, …) mark the flag on the **group** row (`E-Class`), never on an
individual trim (`E 220 d`) — the picker only ever surfaces one chip per group, not per trim.
The sort happens **at the data source, not in application code**: both repositories expose
`findAllByOrderByPopularDescSortOrderAscNameAsc()`, and `loadCatalogFromDatabase()` uses those
instead of a plain `findAll()` — so `make.getModelGroups()`/`group.getModels()` already arrive
popular-first, and `VehicleCatalogService.pickerModelsForMake()` (used by `ModelPickerPanel`,
the create-listing model chip grid) just carries that order through with no sort step of its
own. A popular item is also always marked `suggested`, so it shows up in the picker's default
filtered view too, not only behind "show all".

A popular **ungrouped** model (e.g. BMW's `X5`, which has no series group) needs special
handling: the picker cascade flattens a make's synthetic "ungrouped models" bucket inline,
in one block, wherever that bucket sits — so a naive "give the bucket the top model's
priority" fix would drag the other ~170 unrelated ungrouped models along with it. Instead,
`loadCatalogFromDatabase()` splits every popular ungrouped model into its own single-model
group so it can be individually ranked among the real groups; everything non-popular stays
in one shared bucket, appended after. See
`VehicleCatalogServiceTest#pickerModelsForMake_popularUngroupedModelRanksAmongPopularGroups`.

The curated list — now covering the 22 makes with real external-source listing volume, ranked by
that volume rather than general market-knowledge articles — is seeded in a migration (V77 was an earlier, less accurate first pass;
V78 resets and replaces it). It's also mirrored into the classpath
`vehicle-catalog.json` — both the `popular`/`sortOrder` flags **and** the physical array order
of `modelGroups`/`models` — because that JSON is what's used whenever the DB-backed catalog is
empty (a fresh environment before `VehicleCatalogBackfillRunner` has run, or tests); unlike the
DB path, nothing re-sorts the JSON's arrays at load time, so they have to already be in the
right order on disk. Keep both seeds in sync if this list changes. See
`VehicleCatalogServiceTest#pickerModelsForMake_sortsCuratedPopularModelsFirst` /
`#pickerModelsForMake_sortsCuratedPopularGroupsFirstForGroupedMake`.

---

## 9. Fetch Pipeline & Commands

```bash
# Full pipeline (catalog + all generations + all-makes specs)
npm run catalog:fetch:all

# Individual steps
npm run catalog:fetch                      # vehicle-catalog.json (364 makes, instant)
npm run catalog:fetch:generations          # all 364 makes, resume from checkpoint
npm run catalog:fetch:generations:popular  # 12 popular makes only (dev)
npm run catalog:fetch:specs                # legacy specs, all makes with ads
npm run catalog:fetch:specs:popular        # legacy specs, popular makes only

# Quality gates
npm run catalog:validate:generations       # shard vs specs fuel-type cross-check
npm run catalog:coverage                   # coverage summary
```

### Autocatalog fetch options

```bash
python3 scripts/fetch-external-autocatalog.py --resume            # continue checkpoint
python3 scripts/fetch-external-autocatalog.py --make-id 1       # single make
python3 scripts/fetch-external-autocatalog.py --delay 0.4         # seconds between makes
python3 scripts/fetch-external-autocatalog.py --discover-delay 0.08  # seconds between discovery requests
```

**Scale (without discovery):** ~364 HTTP requests (one per make), ~3–4 minutes with 0.35s delay.

**Scale (with discovery — default):** Each model/generation pair needs many requests (`fuel_type` + `fuel_type × transmission` combos). Full 364-make refetch typically takes **24–72 hours**. Monitor progress:

```bash
tail -f /tmp/catalog-fetch-full.log
cat backend/src/main/resources/data/vehicle-generations/.checkpoint.json | python3 -c "import json,sys; print(len(json.load(sys.stdin)['completedMakeIds']), '/ 364 makes')"
```

Checkpoint: `vehicle-generations/.checkpoint.json`. To force full re-fetch after script changes: `rm vehicle-generations/.checkpoint.json`.

After fetch: **restart backend** so `VehicleCatalogService` reloads JSON.

---

## 10. Coverage Report

```bash
npm run catalog:coverage
# or
python3 scripts/catalog-coverage-report.py
```

Prints makes/models/generations/modifications counts, empty makes, and legacy specs size.

---

## 11. Fallback Behaviour

| Scenario | Cascade UI | Data source |
|----------|------------|-------------|
| Model has generations | Full 13-step vehicle flow | `vehicle-generations/{makeId}.json` |
| Model has specs only | Short vehicle flow + manual fuel/trans | `vehicle-model-specs.json` |
| No structured data | Short flow + manual entry | User input |
| Live listing scrape | Last resort at runtime | `ExternalCatalogVariantClient` (opt-in) |

Priority: **generation shards → stored specs → optional live external sync**. See §4.6 for how a model
ends up in the first row even when the external source's *public* browse page has nothing for it — the real
ad-posting catalog API is checked (and imported) separately, not at request time.

---

## 12. Operational Notes

| Risk | Mitigation |
|------|------------|
| External HTML/API structure change | Parser fails per make; logged in fetch script; re-run with `--make-id` |
| Rate limit / 403 | User-Agent, delay, retry; run overnight batch |
| Large JSON (~100MB+ total) | Per-make shards; lazy load in service by `makeId` |
| Stale backend after data update | `mvn clean compile` + restart; DTO changes need clean build |
| Branding | Never attribute external marketplace in UI; app code uses Avtoline / `external-catalog` naming |

### Key source files

| Area | Path |
|------|------|
| Fetch — catalog | `scripts/fetch-external-catalog.py` |
| Fetch — generations | `scripts/fetch-external-autocatalog.py` |
| Fetch — legacy specs | `scripts/fetch-external-model-specs.py` |
| Backend service | `backend/.../VehicleCatalogService.java` |
| Gap-scan audit scripts (public page, §4.6 background) | `scripts/find-catalog-gaps.py`, `scripts/deep-check-gaps.py` |
| Real ad-posting catalog API client + rescan + import (§4.6) | `scripts/fetch-external-posting-catalog.py`, `scripts/rescan-gaps-via-formdata.py`, `scripts/import-formdata-trees.py` |
| External clients | `backend/.../ExternalCatalog*.java` |
| API controller | `backend/.../VehicleCatalogController.java` |
| Frontend flow | `apps/public/.../VehicleProgressiveFlow.tsx` |
| Make picker | `apps/public/.../MakePicker.tsx` |
| Types | `packages/types/src/vehicle.ts` |

---

## 13. Future: Vehicle Kind Categories (Minik / Yük / Motosiklet)

Not implemented — captured here so the idea isn't lost. Source: 2026-08-01 discussion, prompted by §4.5.

**Idea:** instead of silently dropping `kind: "commercial"` (and, if ever fetched, motorcycle) models, show top-level category tabs matching the source site's own split — **Minik avtomobilləri** (cars, active today), **Yük avtomobilləri** (commercial/trucks), **Motosikletlər** (motorcycles). The non-car tabs render greyed-out/disabled with a "tezliklə" (coming soon) label rather than being hidden entirely, so users searching for a truck brand see *why* it's limited instead of assuming the platform is broken or the brand is missing.

**Not scoped yet:** whether this is a UI-only teaser (tabs exist, disabled) or requires re-fetching `kind: "commercial"` data now so it's ready the moment the tab is enabled; DB schema impact for a `vehicle_kind` field (relevant if the planned JSON→DB catalog migration lands first); whether motorcycles need their own source data entirely (the current fetch only distinguishes `cars` vs `commercial`).

---

*For backend conventions see [BACKEND.md](./BACKEND.md). For listing UX see [FRONTEND.md](./FRONTEND.md).*
