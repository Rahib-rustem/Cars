# Changan (make id 163) — bilik bazası

_Sahibi: `catalog-make-changan` agenti. Son yeniləmə: 2026-10-19. Mənbə adı bu faylda yazılmır ("mənbə")._
_Bu fayl əl ilə saxlanılır; avtomatik fayllar: `NOTES.md` (açıq fərqlər), `FACTS.md` (kataloq şəkli). Tarixçə: `AGENT-LOG.md`._

## 1. Ümumi şəkil

| Göstərici | Dəyər |
|---|---|
| Shard | `backend/src/main/resources/data/vehicle-generations/163.json` — 71 model, 100 nəsil, 137 modifikasiya (2026-10-18 importu + 2026-10-19 düzəlişi) |
| `vehicle-catalog.json` | 71 model (`Peak View RV` daxil, `SC 6360A` xaric), 11 `modelGroups` qrupu |
| DB (`vehicle_models` …) | 71 model (Nevo Q06 sətri var, amma nəsli/modifikasiyası yoxdur); nəsillər HEAD vəziyyətində; API **DB-dən** oxuyur |
| Bizim elanlar (`cars`) | **1** — Qiyuan Q07, 2026, ELECTRIC, CVT, Ön, `generation_id`/`modification_id` boş, ACTIVE (id 60) |
| Saxlanmış filtrlər | DB-də ayrıca cədvəl yoxdur (2026-10-19 yoxlandı) |
| SEO hub | `/elanlar/changan/<model>` — praktiki olaraq yalnız Qiyuan Q07-də elan var |

Elan sayı sorğusu: `SELECT model, count(*) FROM cars WHERE make ILIKE 'changan' GROUP BY 1;`

## 2. Picker: populyar sıra və qruplar (kurasiya — mənbədən YOX, bizdən)

Populyar (sortOrder): 1 **Qiyuan Q07** (8579) → 2 **Uni-Z** (7967) → 3 **Oshan X5 Plus** (5176) → 4 **Eado** seriyası (qrup 364: Eado 1855, Eado Plus 3815, Eado XT 7191) → 5 **CS 55 Plus** (4047).

Mənbənin seriya qrupları (id → üzvlər):
- 364 Eado: Eado, Eado Plus, Eado XT (Eado DT **qrupda deyil**, ayrıca model)
- 366 Benni: Benni, Benni E-Star
- 376 CS 15: CS 15, CS 15 E-Pro
- 377 CS 35: CS 35, CS 35 Plus
- 380 CS 95: CS 95, CS 95 Plus
- 402 Qiyuan: **yalnız Qiyuan A06R** (digər Qiyuan A05/A06/A06E/A07/Q05/Q07 qrupsuzdur — mənbənin özü belə qruplaşdırır, qəribə olsa da toxunmuruq)
- Qalan 55 model qrupsuz (id=null qrupu, sortOrder 0).

Picker cavabı (`/api/vehicle/makes/163/picker-models`): 65 element — 5 populyar, 6 seriya, 54 qrupsuz model. "suggested" = populyar + seriyalar + ilk qrupsuzlar (default 20 seriya qaydası, `VehicleCatalogService.assignDefaultSuggestions`).

**Qaydalar:** `modelGroups`/`popular`/`sortOrder` əl ilə kurasiya olunub. 2026-10-18 importu qrupları 11 → 7 endirmişdi, bərpa olundu. Hər import sonrası `git show HEAD:backend/src/main/resources/data/vehicle-catalog.json` ilə Changan qruplarını müqayisə et.

## 3. Mənbənin adlandırma xüsusiyyətləri (alt-brendlər)

- **Changan** əsas xətt: Alsvin*, Benni*, CS 15/35/55/75/85/95 (+ Plus/Pro/E-Pro/E-Rock), CX 20/30, Eado*, Raeton*, Lamore, X7 Plus, CM-8, Honor, Linmax, SC 6360A.
- **Uni-** seriyası: Uni-K, Uni-K iDD, UNI-L (böyük hərflə — mənbədə belədir), Uni-T, Uni-V, Uni-V iDD, Uni-Z. iDD = plug-in hibrid ayrıca model kimi.
- **Oshan / Oushan**: Oshan A600, CX70, X5 Plus, Z6; "Oushan Changxing" fərqli transliterasiya ilə (mənbənin adı).
- **Deepal**: G318, L06, L07, S05, S07, S09, SL03 (EV/EREV).
- **Qiyuan** və **Nevo** — eyni alt-brend (2025-də Qiyuan → Nevo adlanması). Mənbədə hər ikisi ayrıca model kimi var: Qiyuan A05/A06/A06E/A06R/A07/Q05/Q07 və Nevo A05/A07/E07/Q05/Q06/Q07. 2026-10-18 importunda **Qiyuan Q05 I (2023–2025) silindi, Nevo Q05 I (2023–2025, 1493 cc/190 a.g.) eyni texniki göstəricilərlə qaldı** — mənbə köhnə nəsli Nevo adına köçürüb görünür.
- **Hunter** pikapları: F70 (Hunter), F70 (Hunter) Plus, K50 (Hunter). K50-nin "I (China Market)" PHEV nəsli ayrıca nəsildir.
- **Kemper**: Peak View RV — kataloqda var, shard-da nəsil yoxdur; API yalnız `vehicle-model-specs.json` variantı verir (Karvan, Benzin 2.0/211, AT, 2025).

## 4. Məlum problemlər və tələlər

1. **(B2) API DB-dən oxuyur, backfill yalnız INSERT edir.** `VehicleCatalogService.computeGenerationsForMake` əvvəl DB-ni oxuyur; `VehicleCatalogBackfillRunner.backfillGenerations` mövcud nəsil/modifikasiyanı (`legacy_source_id` üzrə) yeniləmir, silmir. Nəticə: shard-dakı ad/il/qutu/a.g. düzəlişləri və silinmələr **sayta çatmır**. Shard düzəlişini "həll olundu" adlandırma — DB resync lazımdır.
2. **(B1) Eyni nəsil id-si iki nəsil üçün.** HEAD shard-da K50 (Hunter) üçün `id=32` iki dəfə idi ("I" 2020–2026 və "I (China Market)" 2024–2026), hər ikisində eyni 2 modifikasiya. DB unikallığı `(model_id, legacy_source_id)` ikincini atdı → saytda 2020 K50 üçün PHEV (AT, 367 a.g.) da təklif olunur (Sorento-2012 tipli səhv). Yeni import China Market-i `id=10730`-a ayırıb, amma DB-də `75031` modifikasiyası artıq gen 32-yə bağlıdır və backfill onu köçürməyəcək → resync-də əl ilə düzəliş lazımdır. Hazırda shard-da başqa təkrar id yoxdur.
3. **İlsiz nəsillər** (`yearFrom/yearTo` null, `yearsLabel` var) → API `years: []`, diler il seçə bilmir. Changan-da: CS 95 Plus I, Qiyuan A06R I (shard-da 2026-10-19 düzəldildi), Nevo Q05 I (yeni importda düzəlib). Üçü də DB-də hələ null. Bütün DB-də 158 belə nəsil var (Lexus 97, BMW 25, …) — çapraz problem.
4. **(B5) Modifikasiya kəşfi natamamdır.** 100 nəslin 71-də cəmi 1 modifikasiya var (məs. CS 35 Plus yalnız Robot, CS 75 I Restaylinq 2 yalnız MT, Uni-K yalnız AT). İmporter kuzov×yanacaq×qutu başına bir modifikasiya tapır, ötürücü/mühərrik variantlarını buraxır. Sübut: yeganə elanımız (Qiyuan Q07 2026, **ELECTRIC**, CVT) kataloqda olmayan yanacaq növüdür — kataloq Q07 üçün yalnız Plug-in Hibrid verir.
5. **Yetim model-lər:** `SC 6360A` (7197) shard-da var, `vehicle-catalog.json`-da yox → picker-də görünmür. `Peak View RV` (8336) kataloqda var, shard-da yox.
6. 2026-10-18 importunun digər dəyişiklikləri üçün `AGENT-LOG.md` 2026-10-19 qeydinə bax.

## 5. Model × nəsil cədvəli (shard, 2026-10-19)

"Qrup" sütunu: populyar #N = kurasiya sırası; ad = mənbə seriyası; — = qrupsuz.
Elan sayı: Qiyuan Q07 = 1, qalan bütün modellər = 0.

| Model (id) | Qrup | Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Modifikasiyalar (cc / a.g.) |
|---|---|---|---|---|---|---|---|---|
| Alsvin (1856) | — | I (32) | 2018–2026 (2018 – i.z.) | Sedan | Benzin | Ön | Mexaniki (MT) | 1370/101 |
| Alsvin V3 (3354) | — | I (32) | 2012–2014 (2012 – 2014) | Sedan | Benzin | Ön | Mexaniki (MT) | 1298/94 |
| Alsvin V3 (3354) | — | I Restaylinq (44) | 2015–2018 (2015 – 2018) | Sedan | Benzin | Ön | Mexaniki (MT) | 1370/101 |
| Alsvin V5 (3460) | — | I (32) | 2010–2013 (2010 – 2013) | Sedan | Benzin | Ön | Mexaniki (MT) | 1499/114 |
| Alsvin V7 (3355) | — | I (32) | 2014–2018 (2014 – 2018) | Sedan | Benzin | Ön | Mexaniki (MT) | 1000/116 |
| Benni (2318) | Benni | I (32) | 2006–2011 (2006 – 2011) | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1301/86 |
| Benni (2318) | Benni | II (45) | 2010–2014 (2010 – 2014) | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 999/69 |
| Benni E-Star (4546) | Benni | I (32) | 2019–2026 (2019 – i.z.) | Hetçbek, 5 qapı | Elektro | Tam | Avtomat (Reduktor) | EV/75 |
| CM-8 (2983) | — | I (32) | 2007–2015 (2007 – 2015) | Mikrovan | Benzin | Arxa | Mexaniki (MT) | 1310/82 |
| CS 15 (3356) | CS 15 | I (32) | 2016–2018 (2016 – 2018) | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1480/107 |
| CS 15 (3356) | CS 15 | II (45) | 2019–2026 (2019 – i.z.) | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1480/107 |
| CS 15 E-Pro (7187) | CS 15 | I (32) | 2019–2022 (2019 – 2022) | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | EV/160 |
| CS 35 (1861) | CS 35 | I (32) | 2012–2017 (2012 – 2017) | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1598/113 |
| CS 35 Plus (4630) | CS 35 | I (32) | 2018–2021 (2018 – 2021) | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1392/158 |
| CS 35 Plus (4630) | CS 35 | I Restaylinq (44) | 2021–2026 (2021 – i.z.) | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1392/158 |
| CS 55 (7188) | — | I (32) | 2017–2018 (2017 – 2018) | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1499/143 |
| CS 55 (7188) | — | I Restaylinq (44) | 2018–2023 (2018 – 2023) | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1499/143 |
| CS 55 E-Rock (7189) | — | I (32) | 2019–2020 (2019 – 2020) | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | EV/218 |
| CS 55 Plus (4047) | populyar #5 | I (32) | 2019–2021 (2019 – 2021) | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1500/156 |
| CS 55 Plus (4047) | populyar #5 | II (45) | 2023–2026 (2023 – i.z.) | Offroader / SUV, 5 qapı | Benzin, Plug-in Hibrid | Ön | Avtomat (Robot), Avtomat (Variator) | 1494/188; 1497/215 |
| CS 55 Plus (4047) | populyar #5 | II Restaylinq (46) | 2025–2026 (2025 – i.z.) | Offroader / SUV, 5 qapı | Benzin, Plug-in Hibrid | Ön | Avtomat (Robot), Avtomat (Variator) | 1494/192; 1494/215 |
| CS 75 (2420) | — | I (32) | 2014–2018 (2014 – 2018) | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1798/163 |
| CS 75 (2420) | — | I Restaylinq (44) | 2018–2024 (2018 – 2024) | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1798/150 |
| CS 75 (2420) | — | I Restaylinq 2 (241) | 2021–2026 (2021 – i.z.) | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1494/180 |
| CS 75 Plus (4987) | — | I (32) | 2020–2021 (2020 – 2021) | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1499/178 |
| CS 75 Plus (4987) | — | I Restaylinq (44) | 2021–2024 (2021 – 2024) | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1494/167 |
| CS 75 Plus (4987) | — | II (45) | 2022–2026 (2022 – i.z.) | Offroader / SUV, 5 qapı | Benzin, Plug-in Hibrid | Ön | Avtomat (AT), Avtomat (Robot) | 1494/188; 1494/170 |
| CS 75 Plus (4987) | — | III (17) | 2023–2026 (2023 – i.z.) | Offroader / SUV, 5 qapı | Benzin, Plug-in Hibrid | Ön | Avtomat (AT), Avtomat (Robot) | 1494/181; 1494/170 |
| CS 75 Plus (4987) | — | IV (18) | 2024–2026 (2024 – i.z.) | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1494/185 |
| CS 75 Plus (4987) | — | III Restaylinq (281) | 2025–2026 (2025 – i.z.) | Offroader / SUV, 5 qapı | Hibrid | Ön | Avtomat (Reduktor) | 1497/245 |
| CS 75 Pro (9379) | — | I (32) | 2025–2026 (2025 – i.z.) | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1494/170 |
| CS 85 (3811) | — | I (32) | 2019–2026 (2019 – i.z.) | SUV Kupe | Benzin | Ön | Avtomat (Robot) | 1499/178 |
| CS 95 (3812) | CS 95 | I (32) | 2017–2019 (2017 – 2019) | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1998/233 |
| CS 95 (3812) | CS 95 | I Restaylinq (44) | 2019–2026 (2019 – i.z.) | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1998/220 |
| CS 95 (3812) | CS 95 | I Restaylinq 2 (241) | 2023–2026 (2023 – i.z.) | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1998/226 |
| CS 95 Plus (7190) | CS 95 | I (32) | 2023–2026 (2023 – 2026) | Offroader / SUV, 5 qapı | Benzin | Tam, Ön | Avtomat (AT) | 2000/233; 2000/233 |
| CX 20 (1859) | — | I (32) | 2011–2016 (2011 – 2016) | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1298/85 |
| CX 30 (1860) | — | I (32) | 2008–2010 (2008 – 2010) | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1590/97 |
| Deepal G318 (8156) | — | I (32) | 2024–2026 (2024 – 2026) | Offroader / SUV, 5 qapı | Plug-in Hibrid | Arxa, Tam | Avtomat (AT) | 1500/430; 1500/252 |
| Deepal L06 (9066) | — | I (32) | 2025–2026 (2025 – i.z.) | Sedan | Elektro, Plug-in Hibrid | Arxa | Avtomat (Reduktor), Avtomat (Variator) | EV/272; 1497/238 |
| Deepal L07 (8679) | — | I (32) | 2024–2026 (2024 – 2026) | Sedan | Elektro, Plug-in Hibrid | Arxa | Avtomat (AT), Avtomat (Reduktor) | 1500/218; 1500/258; EV/252 |
| Deepal S05 (8273) | — | I (32) | 2024–2026 (2024 – 2026) | Offroader / SUV, 5 qapı | Elektro, Plug-in Hibrid | Arxa | Avtomat (Reduktor), Avtomat (Variator) | 1500/218; EV/238 |
| Deepal S07 (5024) | — | I Restaylinq (44) | 2025–2026 (2025 – i.z.) | Offroader / SUV, 5 qapı | Elektro, Plug-in Hibrid | Arxa | Avtomat (Reduktor) | EV/218; 1497/238 |
| Deepal S09 (8616) | — | I (32) | 2024–2026 (2024 – 2026) | Offroader / SUV, 5 qapı | Plug-in Hibrid | Arxa, Tam | Avtomat (Reduktor) | 1500/492; 1500/314 |
| Deepal SL03 (5174) | — | I (32) | 2022–2026 (2022 – 2026) | Sedan | Elektro, Plug-in Hibrid | Arxa | Avtomat (AT), Avtomat (Reduktor) | 1500/218; 1500/238; EV/218; EV/258 |
| Eado (1855) | Eado | I (32) | 2012–2017 (2012 – 2017) | Sedan | Benzin | Ön | Mexaniki (MT) | 1598/113 |
| Eado (1855) | Eado | II (45) | 2018–2020 (2018 – 2020) | Sedan | Benzin, Elektro | Ön | Avtomat (Reduktor), Avtomat (Robot) | 1392/158; EV/48 |
| Eado (1855) | Eado | III (17) | 2024–2026 (2024 – i.z.) | Sedan | Benzin, Plug-in Hibrid | Ön | Avtomat (Robot), Avtomat (Variator) | 1494/168; 1497/190 |
| Eado (1855) | Eado | III Restaylinq (281) | 2025–2026 (2025 – i.z.) | Sedan | Benzin, Hibrid, Plug-in Hibrid | Ön | Avtomat (Reduktor), Avtomat (Robot), Avtomat (Variator) | 1494/166; 1497/218; 1497/190 |
| Eado DT (3814) | — | I (32) | 2018–2022 (2018 – 2022) | Sedan | Benzin | Ön | Mexaniki (MT) | 1598/125 |
| Eado Plus (3815) | Eado | I (32) | 2020–2023 (2020 – 2023) | Sedan | Benzin | Ön | Avtomat (Robot) | 1392/150 |
| Eado Plus (3815) | Eado | I Restaylinq (44) | 2023–2026 (2023 – i.z.) | Sedan | Benzin, Plug-in Hibrid | Ön | Avtomat (Robot), Avtomat (Variator) | 1392/160; 1392/190 |
| Eado XT (7191) | Eado | I (32) | 2013–2015 (2013 – 2015) | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (AT) | 1499/170 |
| Eado XT (7191) | Eado | I Restaylinq (44) | 2015–2018 (2015 – 2018) | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (AT) | 1500/170 |
| Eado XT (7191) | Eado | II (45) | 2018–2022 (2018 – 2022) | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1598/126 |
| EU-Love (2708) | — | I (32) | 2013–2015 (2013 – 2015) | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1200/90 |
| F70 (Hunter) (3813) | — | F70 (4256) | 2019–2026 (2019 – i.z.) | Pikap, ikiqat kabin | Benzin, Dizel | Arxa | Mexaniki (MT) | 2378/211; 1910/150 |
| F70 (Hunter) Plus (7192) | — | I (32) | 2022–2026 (2022 – i.z.) | Pikap, ikiqat kabin | Benzin, Dizel, Elektro | Arxa, Tam | Avtomat (AT), Avtomat (Reduktor), Mexaniki (MT) | 1998/226; 1996/163; 1998/177 |
| Honor (2457) | — | I (32) | 2011–2026 (2011 – i.z.) | Minivan | Benzin, Elektro | Ön | Avtomat (Reduktor), Mexaniki (MT) | 1299/68; EV/87 |
| K50 (Hunter) (7193) | — | I (32) | 2020–2026 (2020 – i.z.) | Pikap, ikiqat kabin | Dizel | Arxa | Mexaniki (MT) | 1910/150 |
| K50 (Hunter) (7193) | — | I (China Market) (10730) | 2024–2026 (2024 – i.z.) | Pikap, ikiqat kabin | Plug-in Hibrid | Arxa | Avtomat (Reduktor) | 1998/177 |
| Lamore (5084) | — | I (32) | 2023–2026 (2023 – i.z.) | Sedan | Benzin | Ön | Avtomat (Robot) | 1494/181 |
| Linmax (7194) | — | I (32) | 2017–2021 (2017 – 2021) | Minivan | Benzin | Ön | Mexaniki (MT) | 1499/154 |
| Lumin (8402) | — | I (32) | 2022–2026 (2022 – i.z.) | Hetçbek, 3 qapı | Elektro | Ön | Avtomat (Reduktor) | EV/41 |
| Nevo A05 (8360) | — | I Restaylinq (44) | 2024–2026 (2024 – i.z.) | Sedan | Plug-in Hibrid | Ön | Avtomat (Variator) | 1497/190 |
| Nevo A07 (8361) | — | I (32) | 2023–2026 (2023 – i.z.) | Liftbek | Elektro | Arxa | Avtomat (Reduktor) | EV/218 |
| Nevo E07 (8294) | — | I (32) | 2024–2026 (2024 – 2026) | Offroader / SUV, 5 qapı | Elektro, Plug-in Hibrid | Arxa, Tam | Avtomat (AT), Avtomat (Reduktor) | 1500/492; 1500/314; EV/343; EV/598 |
| Nevo Q05 (8359) | — | I (32) | 2023–2025 (2023 – 2025) | Offroader / SUV, 5 qapı | Plug-in Hibrid | Ön | Avtomat (Variator) | 1493/190 |
| Nevo Q06 (9547) | — | I (32) | 2026–2026 (2026 – i.z.) | Offroader / SUV, 5 qapı | Elektro, Plug-in Hibrid | Arxa | Avtomat (Reduktor) | EV/306; 1497/367 |
| Nevo Q07 (8565) | — | I (32) | 2025–2026 (2025 – 2026) | Offroader / SUV, 5 qapı | Plug-in Hibrid | Ön | Avtomat (Variator) | 1500/224; 1500/374 |
| Oshan A600 (4522) | — | I (32) | 2019–2022 (2019 – 2022) | Minivan | Benzin, Elektro | Ön | Avtomat (Reduktor), Mexaniki (MT) | 1498/114; EV/122 |
| Oshan CX70 (9078) | — | I (32) | 2016–2019 (2016 – 2019) | Offroader / SUV, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 1499/150 |
| Oshan X5 Plus (5176) | populyar #3 | I (32) | 2024–2026 (2024 – i.z.) | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1494/110 |
| Oshan Z6 (5010) | — | I (32) | 2023–2026 (2023 – i.z.) | Offroader / SUV, 5 qapı | Benzin, Plug-in Hibrid | Ön | Avtomat (Robot), Avtomat (Variator) | 1500/188; 1500/282 |
| Oushan Changxing (9079) | — | I (32) | 2018–2022 (2018 – 2022) | Minivan | Benzin | Ön | Mexaniki (MT) | 1498/107 |
| Qiyuan A05 (5179) | — | I (32) | 2023–2026 (2023 – 2026) | Sedan | Plug-in Hibrid | Ön | Avtomat (Variator) | 1500/190; 1500/215 |
| Qiyuan A06 (5180) | — | I (32) | 2023–2026 (2023 – 2026) | Liftbek | Plug-in Hibrid | Ön | Avtomat (Reduktor) | 1500/163 |
| Qiyuan A06E (8980) | — | I (32) | 2025–2026 (2025 – i.z.) | Liftbek | Elektro | Arxa | Avtomat (Reduktor) | EV/163 |
| Qiyuan A06R (9244) | Qiyuan | I (32) | 2025–2026 (2025 – 2026) | Liftbek | Plug-in Hibrid | Arxa | Avtomat (Reduktor) | 1500/325 |
| Qiyuan A07 (5181) | — | I (32) | 2023–2026 (2023 – i.z.) | Liftbek | Elektro | Arxa | Avtomat (Reduktor) | EV/218 |
| Qiyuan Q05 (5182) | — | II (45) | 2025–2026 (2025 – i.z.) | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | EV/163 |
| Qiyuan Q07 (8579) | populyar #1 | I (32) | 2025–2026 (2025 – 2026) | Offroader / SUV, 5 qapı | Plug-in Hibrid | Ön | Avtomat (Variator) | 1500/224; 1500/374 |
| Raeton (2410) | — | I (32) | 2013–2016 (2013 – 2016) | Sedan | Benzin | Ön | Avtomat (AT) | 1798/163 |
| Raeton (2410) | — | I Restaylinq (44) | 2016–2019 (2016 – 2019) | Sedan | Benzin | Ön | Avtomat (AT) | 1499/170 |
| Raeton CC (7195) | — | I (32) | 2017–2019 (2017 – 2019) | Sedan | Benzin | Ön | Mexaniki (MT) | 1499/156 |
| Raeton CC (7195) | — | I Restaylinq (44) | 2019–2021 (2019 – 2021) | Sedan | Benzin | Ön | Mexaniki (MT) | 1499/156 |
| Raeton CC (7195) | — | I Restaylinq 2 (241) | 2021–2026 (2021 – i.z.) | Sedan | Benzin | Ön | Avtomat (Robot) | 1494/188 |
| Raeton Plus (7196) | — | I (32) | 2022–2026 (2022 – i.z.) | Sedan | Benzin | Ön | Avtomat (Robot) | 1494/185 |
| SC 6360A (7197) | kataloqda yoxdur | I (32) | 2004–2010 (2004 – 2010) | Minivan | Benzin | Arxa | Mexaniki (MT) | 1012/54 |
| Uni-K (4049) | — | I (32) | 2021–2026 (2021 – i.z.) | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1998/226 |
| Uni-K iDD (5205) | — | I (32) | 2022–2026 (2022 – i.z.) | Offroader / SUV, 5 qapı | Plug-in Hibrid | Ön | Avtomat (Robot) | 1494/316 |
| UNI-L (9082) | — | I (32) | 2024–2026 (2024 – i.z.) | Sedan | Benzin | Ön | Avtomat (Robot) | 1494/181 |
| Uni-T (4048) | — | I (32) | 2020–2026 (2020 – i.z.) | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1494/167 |
| Uni-T (4048) | — | I Restaylinq (44) | 2023–2026 (2023 – i.z.) | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1494/185 |
| Uni-V (4665) | — | I (32) | 2021–2026 (2021 – i.z.) | Liftbek | Benzin | Ön | Avtomat (Robot) | 1499/188 |
| Uni-V (4665) | — | I Restaylinq (44) | 2024–2026 (2024 – i.z.) | Liftbek | Benzin | Ön | Avtomat (Robot) | 1494/188 |
| Uni-V (4665) | — | I Restaylinq 2 (241) | 2025–2026 (2025 – i.z.) | Liftbek | Benzin | Ön | Avtomat (Robot) | 1500/192 |
| Uni-V iDD (8358) | — | I (32) | 2021–2026 (2021 – 2026) | Liftbek | Plug-in Hibrid | Ön | Avtomat (DHT) | 1500/215; 1500/325; 1500/335 |
| Uni-Z (7967) | populyar #2 | I (32) | 2024–2026 (2024 – 2026) | Offroader / SUV, 5 qapı | Benzin, Plug-in Hibrid | Ön | Avtomat (Robot), Avtomat (Variator) | 1500/215; 1500/181 |
| X7 Plus (5177) | — | I (32) | 2024–2026 (2024 – 2026) | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1500/170; 1500/188 |

## 6. Bilərəkdən mənbədən fərqləndiyimiz yerlər

Hələ yoxdur. (Kurasiya sahələri — populyar sıra/qruplar — mənbə məlumatı sayılmır.)
