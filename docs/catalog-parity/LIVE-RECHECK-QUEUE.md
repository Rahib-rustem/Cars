# Canlı yoxlama növbəsi (koordinator)

Agentlər mənbəyə özləri sorğu göndərmir. Canlı yoxlama lazım olan modellər burada toplanır;
mərkəzi yoxlama bitəndən sonra koordinator onları ardıcıl işə salır:
`python3 scripts/verify-catalog-vs-external.py --make-id <id> --model-id <id> --workers 1`

| Marka:Model | Kimdən | Səbəb | Status |
|---|---|---|---|
| 29:1158 Opel Movano | catalog-make-opel | mənbədə minik siyahısında varmı; bizdə yalnız II Restaylinq | gözləyir |
| 29:? Opel BedFord CF250 | catalog-make-opel | mənbədə var, bizdə yoxdur | gözləyir |
| 29:657 Opel Zafira | catalog-make-opel | B Restaylinq 2005–2014 aralığı | gözləyir |
| 29:405 Opel Vita | catalog-make-opel | nəsil adları (B / I Restaylinq / C) | gözləyir |
| 29:318 Opel Astra | catalog-make-opel | G 1998–2009, H Restaylinq 2006–2014 | gözləyir |
| 29:319, 29:636, 29:320 Vectra / Corsa / Omega | catalog-make-opel | Kiril "В/А Restaylinq" mənbədə də belədirmi | gözləyir |
| 29:1188 Opel Meriva | catalog-make-opel | populyar | gözləyir |
| 29:838 Opel Combo | catalog-make-opel | Cargo və E Restaylinq ikisi də 2021–2023 | gözləyir |
| 8:122 Kia Sorento | catalog-make-kia | seats düzəlişi resolved olsun | gözləyir |
| 8:5203 K4, 8:5813 Forte, 8:3952 K3, 8:121 Sportage | catalog-make-kia | eyni id-li nəsil cütlərinin öz modifikasiyaları (B1) | gözləyir |
| 8:? Kia Bongo | catalog-make-kia | mənbədə varmı (suggestions-da var, bizdə yox) | gözləyir |
| 4:5431 C 43 AMG 4MATIC, 4:5432 C 63 AMG 4MATIC | catalog-make-mercedes | W206 nəsli itdi; mod 80285 kimə aiddir | gözləyir |
| 4:3677 AMG GT 43, 4:3760 AMG GT 63 | catalog-make-mercedes | mod 75698 sahibi | gözləyir |
| 4:3201 Vito 126, 4:3366 Citan | catalog-make-mercedes | mənbə elan formasında təklif edirmi (picker-ə əlavə təklifi) | gözləyir |
| 4:5410 Brabus M V12, 4:5628 T 180 | catalog-make-mercedes | yoxlayıcı error | gözləyir |
| E 220/E 320/E 240/E 300 4MATIC/E 300 e, C 250/C 300/C 200, CLS 450, Vito 115 CDI | catalog-make-mercedes | elanı var, nəsil datası yox/az | gözləyir |
| Mercedes populyar qruplar E, C, Vito, S, ML (üzvlər) | catalog-make-mercedes | B3: yoxlayıcı qrup üzvlərini yoxlamır | gözləyir |
| 41:5073 Chevrolet Monza | catalog-make-chevrolet | duplikat nəsil id 32 (1975–77 NA və 1982–96 Brasil) | gözləyir |
| 41:1152 Chevrolet Damas | catalog-make-chevrolet | mənbədə yoxdurmu (iki dəfə); DB/shard-da qalıb | gözləyir |
| 41:639, 41:1058, 41:2537, 41:970 Aveo/Cruze/Trax/Malibu | catalog-make-chevrolet | elanlarda AT/mühərrik var, kataloqda yox | gözləyir |
| 41:1940, 41:677 | catalog-make-chevrolet | populyar, ümumi parity | gözləyir |
| 41:6568 Classic, 41:1321 Tacuma | catalog-make-chevrolet | illər və qeyri-standart modifikasiyalar | gözləyir |
| 5:5, 5:249, 5:259, 5:258, 5:642 LADA populyarlar | catalog-make-lada-vaz | hər kuzovda 1 modifikasiya (B5) | gözləyir |
| 5:1424, 5:260 Granta / Kalina | catalog-make-lada-vaz | AT yoxdur, elanlarda var | gözləyir |
| 5:2722, 5:3516, 5:3514, 5:2721, 5:3517 Vesta/XRAY qrupu | catalog-make-lada-vaz | Variator/Robot yoxdur; qrup üzvü (B3) | gözləyir |
| 5:4691 Vesta Sport, 5:3515 Vesta SW Cross | catalog-make-lada-vaz | yeni import, yuvarlaq cc, doors null | gözləyir |
| 5:1824 21103 | catalog-make-lada-vaz | mənbədə nəsil varmı | gözləyir |
| 5:5660 Niva Pickup | catalog-make-lada-vaz | duplikat nəsil id 32 | gözləyir |
| 1:5245 Avante, 1:103 Elantra | catalog-make-hyundai | Elantra VII (CN7) mənbədə Avante-yə köçüb? Elantra-dan silmə — 2022 elanı var | gözləyir |
| 1:472 Azera, 1:106 Grandeur | catalog-make-hyundai | VII 2022+ hansı modeldədir | gözləyir |
| 1:470 Tiburon, 1:105 Coupe | catalog-make-hyundai | II (GK) hansı modeldədir | gözləyir |
| 1:3605 Palisade | catalog-make-hyundai | mod 81602 mənbədə yoxdur? | gözləyir |
| 1:8252, 1:7926, 1:5241, 1:9165 | catalog-make-hyundai | checker "no generations" (timeout?) | gözləyir |
| 1:3350 H 350 | catalog-make-hyundai | shard orfanı, minik siyahısında varmı | gözləyir |
| 1:5250, 1:106, 1:108, 1:837, 1:110, 1:112, 1:8494 | catalog-make-hyundai | seats/il düzəlişlərinin resolved təsdiqi | gözləyir |
| 3:744 X6, 3:9551 X6 M Sport, 3:904 X6 M | catalog-make-bmw | F16 / 281 nəsilləri (import silmişdi, bərpa olundu) | gözləyir |
| 3:4173 i4, 3:37 525 | catalog-make-bmw | eyni nəsil iki adla (9029 G26 / 32 I (G26); 2817 E60/61) | gözləyir |
| 3:2953 218, 3:2966 315 | catalog-make-bmw | duplikat nəsil id (B1) | gözləyir |
| 3:2 530, 3:40 535, 3:38 528, 3:3753 530e, 3:33 330, 3:872 335, 3:52 750 | catalog-make-bmw | elanı var, nəsli yox; checker qrup üzvlərini atır (B3) | gözləyir |
| 23:946 Prius, 23:279 RAV4 | catalog-make-toyota | populyar, 403 səbəbilə heç yoxlanmayıb | gözləyir |
| 23:273 Camry | catalog-make-toyota | mod 83886 yoxdur; 47904 silinməsinin 2-ci təsdiqi | gözləyir |
| 23:6158 Land Cruiser Prado | catalog-make-toyota | 84045/84047 əlavə olunmalı | gözləyir |
| 23:275 Corolla, 23:9476 Corolla Touring | catalog-make-toyota | 48455; Universal modlar Corolla → Touring köçməsi (DB-də KÖÇÜRMƏ, silmə yox) | gözləyir |
| 23:6156 Kluger V, 23:766 Highlander, 23:1417 Kluger | catalog-make-toyota | artıq modlar, gen 46 köçməsi | gözləyir |
| 23:6106, 23:1185, 23:6133, 23:6137, 23:6131, 23:6130, 23:8545 | catalog-make-toyota | çatışmayan/artıq nəsil və modlar | gözləyir |
| 23:6105, 23:6123, 23:4089, 23:6138, 23:6140, 23:6149, 23:4693, 23:8832 | catalog-make-toyota | mənbə əvvəl boş qaytarıb | gözləyir |
| 23:6159 Levin, 23:6203 Sprinter Marino, 23:690 Surf | catalog-make-toyota | bizdə nəsil yox, "ok" şübhəli | gözləyir |
| Toyota: 403 ilə qalan 110 model + Yaris Cross/iA/Verso, Zelas | catalog-make-toyota | yoxlanmayıb | gözləyir |
| 7:3479 Note, 7:7 X-Trail, 7:218 Sunny, 7:485 Tiida, 7:1259 Juke | catalog-make-nissan | populyar; B5 (X-Trail T32 yalnız ön ötürücü, 2.5 yox), B1 (X-Trail 281, Tiida 45) | gözləyir |
| 7:8341 Paladin, 7:4304 NV200, 7:5777 NV400 | catalog-make-nissan | kataloq ↔ shard uyğunsuzluğu | gözləyir |
| 7:376 Murano, 7:225 Pathfinder, 7:1197 March, 7:5740 Caravan, 7:5791 Safari, 7:1476 Rogue | catalog-make-nissan | çatışmayan nəsillər / ötürücü | gözləyir |
| 7:5799 Sylphy, 7:519 Teana, 7:661 Qashqai, 7:219 Patrol | catalog-make-nissan | B1 / Qaz variantı / B5 | gözləyir |
| Nissan bütövlükdə | catalog-make-nissan | 536 nəslin 264-ü tək modifikasiya; oktyabr importu Nissan-ı yeniləməyib → kəşfli tam refetch | gözləyir |
| 2:83, 2:637, 2:874, 2:5275, 2:1293, 2:5301 Escort/Escape/F-150/Fairlane/Granada/Territory | catalog-make-ford | B1 dublikat nəsillər mənbədə necə ayrılır | gözləyir |
| 2:88 Mustang, 2:85 Focus, 2:637 Escape, 2:640 Fusion | catalog-make-ford | B5: elanlardakı AT/robot/V8 variantları | gözləyir |
| 2:8047 Country Squire | catalog-make-ford | illər "1690–1694" (mənbədən?) | gözləyir |
| 2:9564 Gran Torino | catalog-make-ford | picker-də var, nəsil yoxdur | gözləyir |
| 2:91 Transit | catalog-make-ford | 7 elan var, picker/DB-də yoxdur — minik formada varmı | gözləyir |
| 2:640, 2:637, 2:88, 2:609, 2:8896, 2:86 | catalog-make-ford | üst-üstə düşən nəsil illəri | gözləyir |
| 163:5181 Qiyuan A07, 163:5182 Qiyuan Q05, 163:8359 Nevo Q05 | catalog-make-changan | import silmələri (Elektro/PHEV, nəsil, 215 a.g.) həqiqidirmi | gözləyir |
| 163:7193 K50 | catalog-make-changan | China Market PHEV Reduktor/177 (əvvəl AT/367); resync-də mod 75031 gen 10730-a köçürülməli | gözləyir |
| 163:8579 Qiyuan Q07 | catalog-make-changan | EV versiyası (elan ELECTRIC, kataloq yalnız PHEV) | gözləyir |
| 163:8336 Peak View RV, 163:7197 SC 6360A | catalog-make-changan | shard ↔ kataloq uyğunsuzluğu | gözləyir |
| 163:7190 CS 95 Plus, 163:9244 Qiyuan A06R | catalog-make-changan | illər təsdiqi (null idi) | gözləyir |

## Agentlərin tapdığı kod problemləri (catalog-agent)
- **SEO (düzəldildi 2026-10-19):** `/api/seo/sitemap` 2026-07-25-dən 500 qaytarırdı (Timestamp→LocalDateTime cast) → elan və hub sitemap-ləri boş idi. Düzəliş `SeoService.asLocalDateTime` + test + frontend log. — Land Rover agenti tapdı
- Land Rover `vehicle-picker-suggestions.json["20"]` bütün 11 modeli sadalayır → hamısı suggested (məhsul qərarı). — Land Rover agenti
- **B1 dəqiq miqyas:** 26 marka, 40 model, 46 nəsil itir; itən nəslin modları birinci nəslə yazılır, paylaşılan mod id-ləri tamamilə atlanır (Ford: 7 nəsil, 15 mod). Kod: `VehicleCatalogBackfillRunner.java` ~357–376. Təklif: nəsil açarı `(legacyId, name, yearFrom)`. Repro: `/api/vehicle/makes/2/models/83/profile?year=1983&generationId=17`. — Ford agenti
- **Məhsul qərarı:** Ford Transit — 7 elan, amma kataloq/picker-də yoxdur (elan redaktəsində seçilmir); Econoline, Transit Connect/Custom da shard-dadır, picker-də yox. Ford populyar sıraya "Fusion (North America)" (5285) əlavə təklifi. — Ford agenti
- SEO: 0 elanlı hub (`/elanlar/marka/ford/fusion`) 200 + noindex qaytarır (soft-404). — Ford agenti
- `VehicleCatalogService.categoriesFromExternalOrHeuristic` nəsilsiz model üçün `catalog.getCategories().limit(6)` qaytarır → Paladin Liftbek/Kupe/Fastbek kimi görünür (`/api/vehicle/makes/7/models/8341/profile`). — Nissan agenti
- **DB resync yoxdur (B2 təsdiqi, Toyota):** 46 JSON düzəlişi saytda görünmür; `VehicleCatalogBackfillRunner` mövcud `legacy_source_id`-ləri ötürür, `sync-external-catalog.py` yalnız INSERT. Resync zamanı Corolla Universal modları (48714, 48715, 73893, 73894) Corolla Touring-ə KÖÇÜRÜLMƏLİDİR. Prius gen 19 / mod 74193 — 3 elan istinad edir, id dəyişməz. — Toyota agenti
- 403 "error" statusuna görə heç nə silinməməlidir (110 Toyota modeli). — Toyota agenti
- **B7:** ili olmayan nəsil hər ildə görünür — `VehicleCatalogService.yearInRange` (from/to null → true), `computeYears` onları il siyahısına salmır. DB-də 158 belə nəsil (Lexus 97, BMW 25, Infiniti 9, Maybach 8, Toyota 4…). Repro: `/api/vehicle/makes/3/models/group-3/profile?year=2019` → E12 1976–1981. — BMW agenti
- **Import nəsil silir:** X6 II (F16) 2014–2020 və X6 M 281 2023+ import tərəfindən silinmişdi (agent bərpa etdi). — BMW agenti
- Checker `check()` shard-da olmayan modeli "ok" yazır (yanlış müsbət). — BMW agenti
- 225L DB-də qrupsuz, JSON-da 2-series qrupunda (DB qrup yenilənmir, B2). — BMW agenti
- Media: `backend/data/uploads/catalog/photos/36515010450e9a4d9f14.jpg` diskdə yoxdur (X6 M 281). — BMW agenti
- **B6 (məhsul):** Sonata 2020–2022 elan formasında seçilə bilmir — DN8 nəsli mənbədə "Sonata N Line" altındadır, form illəri yalnız nəsil aralıqlarından götürür (`VehicleCatalogService.computeYears`, `ListingDetailsForm.tsx:360`). Sonata 2020 elanı var (id 134). Digər boşluqlar: Tiburon 2003–06, Centennial 2004–08, Santro 2015–17, ix35 2016, Creta 2023. — Hyundai agenti
- `vehicle-picker-suggestions.json` Hyundai: əlifba sırası + bizdə olmayan Aerotown/Chorus/County. — Hyundai agenti
- Paylaşılan scratchpad-da agentlər bir-birinin fayllarının üzərinə yazıb → agentlərə ayrıca alt qovluq qaydası lazımdır. — Hyundai agenti
- **B5 miqyası (LADA):** 94 kuzov-kateqoriyasından 81-də yalnız 1 modifikasiya — shard default modifikasiyalarla çəkilib; tam kəşfli refetch lazımdır. — LADA agenti
- **B1 miqyası:** bütün markalarda 43 duplikat nəsil id toqquşması (Ford Escape/Escort/F-150/…, BMW 218/315, LADA Niva Pickup, Nissan Sylphy/Tiida/X-Trail, Kia Forte/K3/K4/Sportage, Audi 80, Honda HR-V, VW Passat NA, …). Kök: `V53__vehicle_catalog_tables.sql:83 UNIQUE (model_id, legacy_source_id)`, `VehicleCatalogBackfillRunner` ~361, `sync-generation-trees-to-db.py`. — Chevrolet agenti
- **B5 (importer natamamdır):** `fetch-external-autocatalog.py` hər kuzov × yanacaq × qutu üçün yalnız bir modifikasiya tapır, ötürücü və eyni kombinasiyada fərqli mühərrikləri axtarmır, timeout olan kombinasiyanı səssizcə atır (`fetch_combo` → `except: return found`). Sübut: elanlarda Aveo 2012 AT, Cruze 2017 Hetçbek AT, Trax 2018 1.4 AT, Malibu 2019 1.5 AT var — kataloqda yoxdur. — Chevrolet agenti
- `/picker-models` populyarlardan sonra ASCII sırası ("CSV CR8" < "Camaro") — kosmetik. — Chevrolet agenti
- **B3 (yoxlayıcı kor nöqtəsi):** `verify-catalog-vs-external.py::build_priority_list` adlı qrup üzvlərini ötürür → Mercedes-də 726 modelin 683-ü (bütün populyar qruplar) heç vaxt yoxlanmır. — Mercedes agenti
- **B4 (qrup profili):** `VehicleCatalogService.mergeGenerationsById` (~814) qrup daxilində nəsilləri yalnız `id` ilə birləşdirir, mənbə id-ləri isə yalnız model daxilində unikaldır → W124 E-Class-da 1957 300 D dizeli, G-Class 2011-də W461 dizel yoxdur, CL-Class 2003 boş, EQS 450+ SUV yoxdur. Repro: `/api/vehicle/makes/4/models/group-7/profile?year=1990&generationId=32`. Təklif: açar `id+name+yearsLabel`, toqquşmada sintetik id. — Mercedes agenti
- **B2 təsdiqi:** servis əvvəl DB-ni oxuyur, backfill yalnız əlavə edir (silmir/yeniləmir/qrup dəyişmir) → JSON düzəlişləri API-də görünmür; marka üzrə tam resync lazımdır. — Mercedes agenti
- DB-də modifikasiya id qlobal unikaldır: iki modeldə eyni mod id-si olsa ikincisi səssizcə düşür (AMG GT 43/63, mod 75698). — Mercedes agenti
- **B1 (ciddi, bütün markalar):** mənbə bəzi modellərdə iki nəslə eyni id verir (K4 id 32: "I (China Market) 2014–2018" və "I 2024–i.z."; Forte, K3, Sportage də). DB unikal açarı `uq_vehicle_generations_model_legacy (model_id, legacy_source_id)` + `VehicleCatalogBackfillRunner` ikincini atır → JSON 210, DB 206 nəsil; K4 2024+ saytda yoxdur (`/api/vehicle/makes/8/models/5203/profile?year=2025` boş). `fetch-external-autocatalog.py build_make_shard` modifikasiyaları `(model, gen_id)` ilə qruplaşdırdığından hər iki nəslə eyni modlar düşür; `verify-catalog-vs-external.py diff_models` nəsilləri id ilə indekslədiyindən bunu görmür. Düzəliş migration + API kontraktı tələb edir. — Kia agenti
- **B2:** backfill yalnız insert edir (`existingModificationIds.contains → continue`) → JSON-da düzəldilmiş sahələr (məs. Sorento seats) DB/API-yə keçmir. — Kia agenti
- `vehicle-picker-suggestions.json` = mənbənin əlifba ilə ilk 20 modeli → `VehiclePickerSuggestions.java` "suggested" kimi verir (Opel: Adam, Admiral, Ascona…; Toyota, Hyundai də). — Opel agenti, 2026-10-19
- Mövcud olmayan model üçün `/profile` 404 əvəzinə standart kuzov siyahısı qaytarır (`GET /api/vehicle/makes/29/models/1158/profile`). — Opel agenti, 2026-10-19
