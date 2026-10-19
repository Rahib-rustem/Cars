# Kataloq — kök problemlər və düzəliş planı (2026-10-19)

13 marka agentinin (12 populyar + qalanlar) hesabatlarından toplanıb. Ayrı-ayrı data səhvləri
bu problemlərin nəticəsidir; bunlar düzəlmədən data düzəlişləri sayta tam çatmır.
Model səviyyəsində canlı yoxlama siyahısı: `LIVE-RECHECK-QUEUE.md`. Marka bilikləri:
`<marka>/KNOWLEDGE.md`, `others/INDEX.md`.

## Kök problemlər

| # | Problem | Miqyas | Nəticə (nümunə) | Kod |
|---|---|---|---|---|
| K1 | **JSON → DB sinxronu yoxdur.** API əvvəl DB-ni oxuyur; backfill default söndürülüb və yalnız INSERT edir (mövcud sətri yeniləmir, silmir, qrup dəyişmir) | 52 marka / 225 model fərqli; 640 modifikasiya saytda yox; 54 modelin DB-də nəsli yox | Agentlərin bütün JSON düzəlişləri (Toyota 46, Hyundai 15, BMW, Changan, 146 nəslin illəri…) saytda görünmür; IM `LS8 EREV` picker-də 2 dəfə, UAZ 452/Profi hələ görünür | `VehicleCatalogService.computeGenerationsForMake`, `VehicleCatalogBackfillRunner`, `scripts/sync-*.py` |
| K2 | **Eyni nəsil id-si model daxilində iki nəslə verilir, DB ikincisini atır** | 26 marka / 40 model / 46 nəsil | Kia K4 2024+, BMW 315 E21, Ford Territory 2022+, Nissan X-Trail T32 Rest., Chevrolet Monza 1982–96 saytda yox; itən nəslin modları birinciyə qarışır (K50 2020-də PHEV, Escort III-də yanlış kuzov) | `V53 UNIQUE (model_id, legacy_source_id)`, backfill ~357–376, `filterModsByGeneration` |
| K3 | **Import natamamdır** — kuzov × yanacaq × qutu üçün 1 modifikasiya; ötürücü və eyni kombinasiyada fərqli mühərrik axtarılmır; timeout səssizcə atılır | 7097 nəslin 4902-si (69%) tək modifikasiya | Elanlarda var, kataloqda yox: Aveo/Cruze/Granta AT, Vesta Variator, Mustang 2017 AT/V8, X-Trail 2.5 4WD, Pathfinder 4WD, Teana qaz | `fetch-external-autocatalog.py` (`fetch_combo`, `discover_modifications_for_target`) |
| K4 | **Yoxlayıcının kor nöqtələri** — qrup üzvlərini yoxlamır; shard-da olmayan modeli "ok" yazır; eyni id-li nəsilləri görmür | Mercedes 726 modelin 683-ü, BMW seriyalarının hamısı heç vaxt yoxlanmayıb | "Hansı markada problem var bilmirik" | `verify-catalog-vs-external.py` (`grouped_model_ids`, `check`, `diff_models`) |
| K5 | **Qrup profilində nəsillər yalnız id ilə birləşir** | Mercedes, BMW qrupları | E-Class W124 (1990) üçün 1957 300 D dizeli; G-Class 2011 dizel yox; CL 2003 boş; EQS 450+ SUV yox | `VehicleCatalogService.mergeGenerationsById` (~814) |
| K6 | **İli olmayan nəsil hər ildə görünür** | DB-də 158 nəsil (Lexus 97, BMW 25…) | BMW 5-series 2019 üçün E12 (1976–81) | `yearInRange` (null → true), `computeYears` |
| K7 | **Heç bir nəslin örtmədiyi illər seçilmir** | 235 model (çoxu real fasilə) | Hyundai Sonata 2020–22 (DN8 mənbədə "Sonata N Line" altında), elan var | `computeYears`, `ListingDetailsForm.tsx` — **məhsul qərarı** |

## Kiçik problemlər
- `vehicle-picker-suggestions.json` = mənbənin əlifba ilə ilk 20 modeli → picker-də "tövsiyə" mənasız (Opel: Adam, Admiral…; mövcud olmayan Bongo, Atleon, Aerotown).
- Mövcud olmayan / nəsilsiz model üçün `/profile` 404 əvəzinə standart kuzov siyahısı verir.
- Ad çirkləri: Porsche qrup adlarında kiril "е" və boşluq (Cayenne Electric 2 dəfə), Bentley `"Continental GT "`.
- Mod id DB-də qlobal unikaldır — iki modeldə eyni mod id-si olanda biri düşür (AMG GT 43/63).
- `/picker-models` populyarlardan sonra ASCII sırası.
- Elan datası: bir neçə elanda real olmayan `fuel_type=ELECTRIC`, `21 &quot;Volga&quot;`.

## Sizin qərarınız lazım olanlar
1. **Ford Transit** — 7 elan var, amma kataloq/picker-də yoxdur (kommersiya). Minik formasında olsunmu?
2. **Sonata 2020–22 tipli boşluqlar (K7)** — il seçimini nəsillərdən asılı etməmək, yoxsa mənbəyə sadiq qalmaq?
3. **Picker "tövsiyələri"** — mənbənin əlifba siyahısı əvəzinə populyar sıra / elan sayı?
4. **Ford populyar sırası** — "Fusion (North America)" əlavə olunsunmu?

## Mənbəni qoruma qaydaları (2026-10-19, `fetch-external-autocatalog.py`)
| | Əvvəl | Sonra |
|---|---|---|
| Sorğular arası | sabit 2 s | 6 s + təsadüfi 0–4 s (orta ~8 s) |
| Limit | yox | saatda 300, gündə 2500 (bütün proseslər birlikdə) |
| 403/429/503 | 4 dəfə təkrar, 2 dəq-dən ikiqat fasilə, 6-cıdan sonra dayan | **ilk blokda dərhal dayan**, təkrar yox; 1 saat fasilə, 24 saat ərzində ikinci blokda 12 saat |
| Gecə işi | 3 paralel worker | 1 worker |

## Təklif olunan sıra
1. **K4 — yoxlayıcını düzəlt** — ✅ 2026-10-19, kodda (`verify-catalog-vs-external.py`), commit gözləyir:
   - Qrup üzvləri: əvvəl `grouped_model_ids` atılırdı → indi siyahıdadır (5801 model; Mercedes 726, BMW 183), populyar qrup üzvləri öndə.
   - Bizdə data yoxdursa: əvvəl "ok" → indi boş modelə qarşı müqayisə (mənbədə nə varsa "missing" çıxır).
   - Fetch xətası: əvvəl `None` kimi udulurdu → indi `status=error` + real səbəb.
   - Mənbədə nəsil yoxdur: əvvəl "error" → indi bizdə nəsil varsa `mismatch` (silmədən əvvəl 2-ci təsdiq), yoxdursa `ok`.
   - Eyni id-li nəsillər: əvvəl id ilə üst-üstə yazılırdı → indi `id·ad` açarı + `EYNİ NƏSİL ID … — DB yalnız birini saxlayır` xəbərdarlığı.
2. **K1 — idempotent JSON → DB resync** (ən böyük təsir): upsert; silmə yalnız elan istinad etmirsə və iki canlı təsdiqdən sonra; əvvəl dry-run hesabatı; modları köçürmə (Corolla → Corolla Touring, K50 75031). K6 datası (146 nəslin illəri) də bununla sayta çatır.
3. **K2 + K5 — nəsil kimliyi** `(legacyId, name, yearFrom)`: DB migration + API `generationId` + mobil kontrakt — addımlarla, testlərlə.
4. **K6 kodu** — ili olmayan nəsli hər ilə açmamaq.
5. **K3 — importer**: ötürücü + mühərrik kəşfi, timeout-u udmamaq; mənbə blokdan çıxandan sonra populyar markalar üçün yavaş tam refetch (qlobal limit, açar).
6. Mənbə açılanda `LIVE-RECHECK-QUEUE.md`-ni ardıcıl işlət, agentlər açıq maddələri bağlasın.
