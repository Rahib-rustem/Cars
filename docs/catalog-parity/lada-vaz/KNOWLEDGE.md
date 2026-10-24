# LADA (VAZ) — bilik bazası (make id `5`)

_Sahib: catalog-make-lada-vaz agenti. Son yeniləmə: 2026-10-19. Mənbə adı burada yazılmır — "mənbə" deyilir._

Bu fayl LADA-nı yenidən araşdırmadan anlamaq üçündür. Açıq fərqlər `NOTES.md`-də (avtomatik),
bizdə saxlanan cədvəl `FACTS.md`-də (avtomatik), tarixçə `AGENT-LOG.md`-də.

## 1. Data harada yaşayır və API nəyi göstərir

| Qat | Fayl / cədvəl | Qeyd |
|---|---|---|
| Model siyahısı, qruplar, populyar sıra | `backend/src/main/resources/data/vehicle-catalog.json` → `makes[id=5]` | ortaq fayl, yalnız koordinator redaktə edir |
| Nəsillər / kuzov / modifikasiyalar | `backend/src/main/resources/data/vehicle-generations/5.json` | bizim shard |
| Elan-spesifikasiyaları (köməkçi) | `vehicle-model-specs.json` (39 LADA modeli) | elanlardan toplanıb, mənbə kataloqu deyil |
| **API-nin real oxuduğu yer** | DB: `vehicle_makes.id=56` (`legacy_source_id='5'`), `vehicle_models`, `vehicle_generations`, `vehicle_modifications` | `VehicleCatalogService.computeGenerationsForMake` əvvəl DB-ni oxuyur, DB-də data yoxdursa JSON-a düşür |

**Vacib:** `VehicleCatalogBackfillRunner` yalnız **yeni** sətirləri əlavə edir (`legacy_source_id` mövcuddursa keçir).
Yəni JSON-da mövcud nəslin illərini/modifikasiyasını düzəltmək DB-yə **avtomatik çatmır**; yeni model/nəsil isə
yalnız backfill (`app.vehicle-catalog.run-backfill=true`) işlədikdən sonra API-də görünür.
DB-də DB make id `56`-dır (`5` = JAC — qarışdırmayın).

## 2. Modellər (mənbə = bizim catalog, 54 model)

Picker sırası (`/api/vehicle/makes/5/picker-models`, 2026-10-19 yoxlanılıb):

1. **Kurasiya olunmuş populyar (toxunmaq olmaz):** `2107` (id 5) → `2106` (249) → `Niva` (259) → `2115` (258) → `Priora` (642)
2. **Adlı qruplar (series):** `Vesta` (group-109) = Vesta, Vesta Cross, Vesta Sport, Vesta SW, Vesta SW Cross;
   `XRAY` (group-110) = XRAY, XRAY Cross. Qrupdakı modellər picker-də ayrıca seçilmir — profil qrup üzrə birləşdirilir
   (`buildGroupProfile`). Gecə yoxlayıcısı (`grouped_model_ids`) bu 7 modeli **ayrıca yoxlamır**.
3. Qalan 42 model əlifba sırası ilə (`popular=false, sortOrder=0` qrupu).

Mənbə adlandırma xüsusiyyətləri: klassik VAZ-lar rəqəmlə (2101…2115, 21011, 21013, 21099, 21103, 21108, 21123);
Tarzan (2108-34, 2109-34, 2111-90 Tarzan-2, 2112-90 Tarzan-2) ayrıca model; `2123 Niva II` (Chevrolet Niva-nın VAZ adı),
`Niva Travel` (2020+ adı), `Niva Bronto`, `Niva Pickup (2328/2329)`, `EL Lada`, `Revolution` (nəsillər "Sport"/"SuperSport", gen id 7072/7073).
Sport/Cross/SW versiyaları mənbədə ayrıca modeldir (Granta Sport, Kalina Sport, Kalina Cross, Largus Cross, Vesta Sport, Vesta SW Cross ...).

## 3. Model × nəsil (5.json, 2026-10-19)

Qısaltmalar: B=Benzin, D=Dizel, Q=Qaz, E=Elektro; MT=Mexaniki, CVT=Avtomat (Variator), Red=Avtomat (Reduktor). Ötürücü: klassiklər Arxa, Niva ailəsi Tam, qalanları Ön.

| Model (id) | Nəsil (gen id) | İllər | Kuzov | Yanacaq | Qutu | Mod. | Elan sayı |
|---|---|---|---|---|---|---|---|
| 2101 (244) | I (32) | 1970–1989 | Sedan | B | MT | 1 | 0 |
| 21011 (633) | I (32) | 1970–1989 | Sedan | B | MT | 2 | 0 |
| 21013 (1229) | I (32) | 1970–1989 | Sedan | B | MT | 2 | 0 |
| 2102 (245) | I (32) | 1971–1986 | Universal 5q | B | MT | 1 | 0 |
| 2103 (246) | I (32) | 1972–1984 | Sedan | B | MT | 1 | 0 |
| 2104 (247) | I (32) | 1984–2012 | Universal 5q | B, D | MT | 2 | 0 |
| 2105 (248) | I (32) | 1979–2011 | Sedan | B, D | MT | 2 | 0 |
| **2106 (249)** | I (32) | 1976–2006 | Sedan | B | MT | 1 (1.3/64) | **4** |
| **2107 (5)** | I (32) | 1982–2012 | Sedan | B | MT | 1 (1.5/72) | **4** |
| 2108 (250) | I (32) | 1984–2005 | Hetçbek 3q, Kabriolet | B | MT | 2 | 0 |
| 2108-34 Tarzan (5650) | I (32) | 1997–2003 | SUV 3q | B, D | MT | 2 | 0 |
| 2109 (251) | I (32) | 1987–2006 | Hetçbek 5q | B | MT | 1 | 0 |
| 2109-34 Tarzan (5651) | I (32) | 1997–2003 | SUV 5q | B | MT | 1 | 0 |
| 21099 (252) | I (32) | 1990–2011 | Sedan | B | MT | 1 | 0 |
| 2110 (253) | I (32) | 1995–2014 | Limuzin, Sedan | B | MT | 2 | 0 |
| 21103 (1824) | — shard-da yoxdur | — | — | — | — | 0 | 0 |
| 21108 (1327) | I (32) | 1999–2007 | Sedan | B | MT | 1 | 0 |
| 2111 (254) | I (32) | 1997–2009 | Universal 5q | B | MT | 1 | 0 |
| 2111-90 Tarzan-2 (5652) | I (32) | 1999–2006 | SUV 5q | B | MT | 1 | 0 |
| 2112 (255) | I (32) | 2000–2009 | Hetçbek 5q | B | MT | 1 | 0 |
| 2112-90 Tarzan-2 (5653) | I (32) | 1999–2006 | SUV 5q | B | MT | 2 | 0 |
| 21123 (950) | I (32) | 2000–2009 | Hetçbek 3q | B | MT | 1 | 0 |
| 2113 (256) | I (32) | 2004–2013 | Hetçbek 3q | B | MT | 1 | 0 |
| 2114 (257) | I (32) | 2001–2013 | Hetçbek 5q | B | MT | 1 | 0 |
| **2115 (258)** | I (32) | 1997–2012 | Sedan | B | MT | 1 | 0 |
| 2120 (920) | I (32) / I Restaylinq (44) | 1999–2002 / 2002–2006 | Minivan | B | MT | 1 / 1 | 0 |
| 2123 Niva II (5655) | I (32) | 1998–2002 | SUV 5q | B | MT | 1 | 0 |
| 2129 (5656) | I (32) | 1992–1996 | SUV 3q | B | MT | 1 | 0 |
| 2302 Bizon (5658) | I (32) | 1993–1995 | Pikap tək kabin | B | MT | 1 | 0 |
| Aura (8172) | I (32) | 2024–2026 | Sedan | B | CVT | 1 | 0 |
| EL Lada (5661) | I (32) | 2012–2013 | Universal 5q | E | Red | 1 (cc=null, normal) | 0 |
| Granta (1424) | I (32) / I Restaylinq (44) | 2011–2018 / 2018–i.z. | Liftbek, Sedan / +Hetçbek, Universal | B | MT | 2 / 4 | 0 |
| Granta Cross (3931) | I (32) | 2018–i.z. | Universal 5q | B | MT | 1 | 0 |
| Granta Sport (5662) | I (32) / I Restaylinq (44) | 2013–2018 / 2023–i.z. | Sedan / Liftbek, Sedan | B | MT | 1 / 2 | 0 |
| Iskra (8173) | I (32) | 2024–i.z. | Sedan | B | MT | 1 | 0 |
| Kalina (260) | I (32) / II (45) | 2004–2013 / 2013–2018 | Hetç 5q, Sedan, Univ / Hetç 5q, Univ | B | MT | 3 / 2 | 0 |
| Kalina Cross (5663) | I (32) | 2014–2018 | Universal 5q | B | MT | 1 | 0 |
| Kalina Sport (5664) | I (32) / II (45) | 2008–2014 / 2014–2018 | Hetçbek 5q | B | MT | 1 / 1 | 0 |
| Largus (2392) | I (32) / I Restaylinq (44) | 2012–2021 / 2021–i.z. | Furqon, Universal | B, Q / B, E | MT / MT, Red | 4 / 3 | 0 |
| Largus Cross (3887) | I Restaylinq (44) | 2019–2021 | Universal 5q | B | MT | 1 | 0 |
| **Niva (259)** | I (32) / I Rest. (44) / I Rest. 2 (241) / I Rest. 3 (292) | 1977–1995 / 1995–2019 / 2019–2021 / 2021–i.z. | SUV 3q (+5q from 1995) | B (+D in 44) | MT | 1 / 3 / 2 / 2 | 0 |
| Niva Bronto (4690) | I (32) | 2009–i.z. | SUV 3q | B | MT | 1 | **1** |
| Niva Pickup (2328/2329) (5660) | I (32) **×2** | 1995–2019 / 1995–1997 | Pikap bir yarım kabin / Pikap tək kabin | B | MT | 1 / 1 | 0 |
| Niva Travel (4256) | I (32) / I Rest. (44) / I Rest. 2 (241) | 2020–2021 / 2020–i.z. / 2025–i.z. | SUV 5q | B | MT | 1 / 1 / 1 | 0 |
| Oka (261) | I (32) | 1987–2008 | Furqon, Hetç 3q, Pikap | B | MT | 3 | 0 |
| **Priora (642)** | I (32) / I Restaylinq (44) | 2007–2013 / 2013–2018 | Hetç 3q, Hetç 5q, Sedan, Univ | B | MT | 4 / 4 | 0 |
| Revolution (5666) | Sport (7072) / SuperSport (7073) | 2003–2004 / 2006 | Spidster | B | MT | 1 / 1 | 0 |
| Vesta (2722) [Vesta] | I (32) / I Restaylinq (44) | 2015–2022 / 2022–i.z. | Sedan | B, Q / B | MT | 2 / 1 | 0 |
| Vesta Cross (3516) [Vesta] | I (32) | 2018–2022 | Sedan | B | MT | 1 | 0 |
| Vesta Sport (4691) [Vesta] | I Restaylinq (44) / I (32) | 2022–2026 / 2015–2022 | Sedan | B | MT | 1 / 1 | 0 |
| Vesta SW (3514) [Vesta] | I (32) / I Restaylinq (44) | 2015–2022 / 2022–i.z. | Universal 5q | B | MT | 1 / 1 | 0 |
| Vesta SW Cross (3515) [Vesta] | I Restaylinq (44) / "I (2181 )" (32) | 2022–2026 / 2015–2022 | Universal 5q | B | MT, CVT | 4 / 4 | 0 |
| XRAY (2721) [XRAY] | I (32) | 2015–2022 | Hetçbek 5q | B | MT | 1 | 0 |
| XRAY Cross (3517) [XRAY] | I (32) | 2015–2022 | SUV 5q | B | MT | 1 | 0 |

Elan sayları: `SELECT model, count(*) FROM cars WHERE make='LADA (VAZ)' GROUP BY 1` (2026-10-19) —
cəmi 9 elan, hamısı ACTIVE, heç birində `generation_id`/`modification_id` yoxdur (köhnə formadan).
Saxlanmış filtr cədvəli DB-də yoxdur. SEO hub səhifələri: elanı olan `/elanlar/lada-vaz/2106`, `/2107`, `/niva-bronto`.

## 4. Bilinən xüsusiyyətlər və risklər

1. **Modifikasiyalar natamamdır (ən böyük boşluq).** 94 kuzov-kateqoriyasından 81-də cəmi 1 modifikasiya var — bu,
   mənbədən "default modifikasiya" ilə (yanacaq/qutu kəşfi olmadan) çəkilmiş shard-ın izidir
   (`.checkpoint.json`: "Restored from on-disk shard", 2026-07-14). Yalnız 2026-10 importu ilə gələn Vesta Sport / Vesta SW Cross tam kəşflidir.
   Elan-spesifikasiyaları (`vehicle-model-specs.json`) real elanlarda bizdə olmayan qutular göstərir:
   Granta və Kalina — Avtomat (AT); Vesta — Robot, Variator; Vesta Cross, Vesta SW, XRAY, XRAY Cross — Variator.
   Diler hazırda bu versiyaları seçə bilmir. Həll yalnız canlı tam-kəşfli yenidən çəkmə ilə (mənbə ID-ləri lazımdır; uydurma olmaz).
2. **Eyni gen id iki nəsil (Niva Pickup 5660, gen 32 ×2):** mənbə "I 1995–2019 (bir yarım kabin)" və "I 1995–1997 (tək kabin)" üçün
   eyni id verir. DB unikal açarı `(model_id, legacy_source_id)` ikincini atır: DB-də tək nəsil "1995–2019" qalıb, ikinci nəslin
   modifikasiyası (25547, tək kabin) ona yapışıb. Nəticə: API 1998–2019 illərində də "Pikap, tək kabin" təklif edir (mənbədə yalnız 1995–1997),
   ikinci nəslin şəkli itir. Kia K4-dəki eyni kod problemi. LADA-da başqa təkrar gen id yoxdur.
3. **21103 (1824)** catalog-da var, shard-da yoxdur → API profil yalnız elan-spesifikasiyasından (il 2004, 1.5/81) gəlir, nəsil yoxdur.
4. **Vesta Sport / Vesta SW Cross** JSON-da var, DB-də 0 nəsil → backfill olunana qədər "Vesta" qrupunda görünmür;
   ayrıca profil spesifikasiyaya düşür (Vesta Sport üçün yanlış ümumi kuzov siyahısı: Liftbek, Kupe, Fastbek…).
5. Yeni import formatı fərqi: Vesta Sport / SW Cross modifikasiyalarında `engineVolumeCc` 1600/1800 (yuvarlaq), `doors=null`,
   `optionName` doludur; köhnə modellərdə 1596/1690 kimi dəqiq cc, `doors` dolu, `optionName=""`. Yoxlayıcı canlı ilə müqayisədə bunları göstərə bilər.
6. Nəsil adı `"I (2181 )"` (Vesta SW Cross, sonunda boşluq) — mənbənin öz yazılışıdır, dəyişməyin (yoxlayıcı adla müqayisə edir).
7. `Niva Travel` I (2020–2021) və I Restaylinq (2020–i.z.) 2020-də üst-üstə düşür — mənbədə də belədir.
8. `i.z.` olan nəsillərdə `yearTo=2026` saxlanılır (cari il), il hesablaması `yearFrom/yearTo`-dan gedir — `yearsLabel`-dan **yox**.
   `yearFrom/yearTo` olmayan nəsil `yearInRange` səbəbindən **hər il** üçün görünür (2026-10-19 düzəldildi, bax AGENT-LOG).

## 5. Dəyişiklikdən əvvəl yoxlama siyahısı (impact review)

- `cars`: yalnız 2106, 2107, Niva Bronto elanları var — bu üç modelin adını/id-sini dəyişmək və ya silmək **problem olar** (elan + SEO hub).
- Populyar sıra (2107, 2106, Niva, 2115, Priora) və Vesta/XRAY qrupları `vehicle-catalog.json`-da — hər import/refetch-dən sonra
  `git show HEAD:backend/src/main/resources/data/vehicle-catalog.json` ilə müqayisə edin.
- JSON düzəlişi API-yə DB backfill/sync olmadan çatmır (bax §1).
