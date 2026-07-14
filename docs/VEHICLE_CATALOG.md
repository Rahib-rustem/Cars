# Vehicle Catalog — Architecture, Data & Operations

> Internal smart catalog for listing creation. Mirrors turbo.az selection logic; **turbo.az is never shown in the UI** (source label: `cars-catalog`).

---

## Table of Contents

1. [Overview](#1-overview)
2. [Data Sources](#2-data-sources)
3. [What We Have (Complete)](#3-what-we-have-complete)
4. [What We Cannot Get from turbo.az](#4-what-we-cannot-get-from-turboaz)
5. [On-Disk Data Layout](#5-on-disk-data-layout)
6. [REST API](#6-rest-api)
7. [Smart Cascade Flow](#7-smart-cascade-flow)
8. [Makes UI — Popular vs All](#8-makes-ui--popular-vs-all)
9. [Fetch Pipeline & Commands](#9-fetch-pipeline--commands)
10. [Coverage Report](#10-coverage-report)
11. [Fallback Behaviour](#11-fallback-behaviour)
12. [Operational Notes](#12-operational-notes)

---

## 1. Overview

The vehicle catalog powers the **progressive listing form** (create/edit listing). Each step only shows options valid for prior selections — same logic as turbo.az elan creation, with Cars.az design.

```
Marka → Model → İl → Vəziyyət → Ban növü → Nəsil → Mühərrik → Ötürücü → Sürətlər qutusu → Modifikasiya → Yer sayı → Rəng → Bazar
```

| Layer | Responsibility |
|-------|----------------|
| **Python fetch scripts** | Pull from turbo.az, normalize, write JSON under `backend/src/main/resources/data/` |
| **VehicleCatalogService** | Load JSON at startup, server-side cascade filtering |
| **Frontend progressive flow** | `VehicleProgressiveFlow`, pickers, `useVehicleCascadeProfile` |

---

## 2. Data Sources

### Source A — Properties API (catalog metadata)

```
GET https://turbo.az/api/v2/properties?property=make
```

**Script:** `scripts/fetch-turbo-az-catalog.py`  
**Output:** `vehicle-catalog.json`

| Field | Description |
|-------|-------------|
| `makes[]` | All car makes + nested `models[]` |
| `popularMakeIds[]` | turbo.az “Populyar markalar” (12 IDs) |
| `categories` | Body types (Sedan, SUV, …) |
| `colors`, `fuel_types`, `transmissions` | Global option lists |
| `gears` | Drivetrain: Arxa / Tam / Ön |
| `markets` | Import market: Amerika, Avropa, Koreya, … |
| `extras` | Equipment: ABS, kamera, dəri salon, … |
| `seats_number`, `engine_volumes`, `years` | Reference lists |

### Source B — Autocatalog SSR (generations & modifications) — **primary for smart cascade**

```
GET https://turbo.az/autocatalog?make={makeId}&model={anyModelId}
```

HTML embeds `window.catalogGenerations = [...]`. **One request per make** returns all models’ generation trees for that make.

**Script:** `scripts/fetch-turbo-az-autocatalog.py`  
**Output:** `vehicle-generations/{makeId}.json` (per-make shards)

Per generation:

- `id`, `name` (e.g. `I`, `I Restaylinq`), `yearsLabel`, `yearFrom`, `yearTo`
- `photoUrl` / `thumbnailUrl`
- `categories[]` → `modifications[]` with fuel, gear, transmission, engine L, HP, seats, doors

### Source C — Listing aggregation (legacy fallback)

**Script:** `scripts/fetch-turbo-az-model-specs.py`  
**Output:** `vehicle-model-specs.json`

Used when autocatalog has **no** generation tree for a model. Fetched for **all makes** where turbo.az has active listings (`npm run catalog:fetch:specs`).

---

## 3. What We Have (Complete)

*Last verified: 2026-07-12. Re-run `npm run catalog:coverage` for live numbers.*

| Dataset | Count | Status |
|---------|------:|--------|
| Makes (total) | **364** | Complete from properties API |
| Popular makes | **12** | Mercedes, Hyundai, LADA (VAZ), Toyota, Kia, BMW, Chevrolet, Ford, Opel, Changan, Nissan, Land Rover |
| Models | **5,761** | Complete |
| Gears / markets / extras | **3 / 9 / 14** | Complete |
| Generation shards | **358** | All makes fetched; 0 failures |
| Models with generation tree | **4,655** | Full smart cascade |
| Total generations | **9,748** | |
| Total modifications | **13,100** | |
| Legacy model specs | **1,029** | Popular makes fallback |

**Confirmed example — Hyundai Terracan 2004:**

- Year 2004 → 2 generations: `I (2001–2004)` and `I Restaylinq (2004–2007)`
- Each step filters fuel → gear → transmission → modification server-side

---

## 4. What We Cannot Get from turbo.az

These gaps are **at the source**, not fetch failures.

### 4.1 Makes with no autocatalog data (6)

turbo.az autocatalog returns **empty** `catalogGenerations` for entire brands:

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

The model exists in the properties list but autocatalog has **no generation/modification tree** (often old, rare, or low-listing-volume models).

**UI behaviour:** Same legacy fallback as §4.1.

### 4.3 Fields never provided by autocatalog

| Field | Source | Notes |
|-------|--------|-------|
| **Condition** (Yeni/Sürülmüş) | User / derived from year | Not in turbo.az catalog |
| **Color** | `vehicle-catalog.json` colors | Global list, not per-modification |
| **Market** | `markets` in catalog | User selection; not tied to modification |
| **Extras** | `extras` in catalog | Stored on listing; picker UI planned |
| **Price, mileage, location, VIN, description** | User input | Business fields |
| **Photos / video** | User upload | Media pipeline |

### 4.4 Legacy specs scope

`vehicle-model-specs.json` covers **all makes** with active turbo.az listings (models with zero ads are skipped). Autocatalog is the primary source; specs are a secondary fallback for listing-derived variants.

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

turbo.az shows **Populyar markalar** (12) and **all other makes** separately.

| API | Use |
|-----|-----|
| `GET /makes/grouped` | Browse mode — popular section + all 352 other makes (alphabetical) |
| `GET /makes?q=…` | Search — up to 100 matches across all makes |

**MakePicker** (create listing): grouped browse when input is empty; search when user types.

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
python3 scripts/fetch-turbo-az-autocatalog.py --resume            # continue checkpoint
python3 scripts/fetch-turbo-az-autocatalog.py --make-id 1       # single make
python3 scripts/fetch-turbo-az-autocatalog.py --delay 0.4         # seconds between makes
python3 scripts/fetch-turbo-az-autocatalog.py --discover-delay 0.08  # seconds between discovery requests
```

**Scale (without discovery):** ~364 HTTP requests (one per make), ~3–4 minutes with 0.35s delay.

**Scale (with discovery — default):** Each model/generation pair requires ~49 turbo.az requests (`fuel_type` + `fuel_type × transmission` combos) to capture all fuel/transmission variants. Full 364-make refetch typically takes **24–72 hours**. Monitor progress:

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
| Live listing scrape | Last resort at runtime | `TurboAzVariantClient` (network) |

Priority: **autocatalog → stored specs → live listings**.

---

## 12. Operational Notes

| Risk | Mitigation |
|------|------------|
| turbo.az HTML structure change | Parser fails per make; logged in fetch script; re-run with `--make-id` |
| Rate limit / 403 | User-Agent, delay, retry; run overnight batch |
| Large JSON (~100MB+ total) | Per-make shards; lazy load in service by `makeId` |
| Stale backend after data update | `mvn clean compile` + restart; DTO changes need clean build |
| Legal / ToS | Internal cache only; never attribute turbo.az in UI |

### Key source files

| Area | Path |
|------|------|
| Fetch — catalog | `scripts/fetch-turbo-az-catalog.py` |
| Fetch — generations | `scripts/fetch-turbo-az-autocatalog.py` |
| Fetch — legacy specs | `scripts/fetch-turbo-az-model-specs.py` |
| Backend service | `backend/.../VehicleCatalogService.java` |
| API controller | `backend/.../VehicleCatalogController.java` |
| Frontend flow | `apps/public/.../VehicleProgressiveFlow.tsx` |
| Make picker | `apps/public/.../MakePicker.tsx` |
| Types | `packages/types/src/vehicle.ts` |

---

*For backend conventions see [BACKEND.md](./BACKEND.md). For listing UX see [FRONTEND.md](./FRONTEND.md).*
