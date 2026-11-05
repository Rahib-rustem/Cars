# Toyota (make id 23) — bilik bazası

_Sahib: `catalog-make-toyota` agenti. Son yeniləmə: 2026-10-19. Əl ilə saxlanılır (NOTES.md/FACTS.md avtomatikdir).
Məlumat mənbələri: `backend/src/main/resources/data/vehicle-generations/23.json` (shard), `vehicle-catalog.json`
(Toyota girişi), DB (`cars`, `vehicle_*`), mərkəzi checker-in `scripts/catalog-verify/state.json`-u. Tarixçə: [AGENT-LOG.md](AGENT-LOG.md)._

## 1. Ümumi şəkil

| Göstərici | Dəyər |
|---|---|
| Kataloqdakı modellər (`vehicle-catalog.json`) | 215 |
| Shard-dakı modellər (`23.json`) | 212 (Levin 6159, Sprinter Marino 6203, Surf 690 shard-da yoxdur) |
| Nəsillər / modifikasiyalar (shard) | 667 / 1592 (2026-10-19 düzəlişindən sonra; əvvəl 1596) |
| DB-də Toyota nəsilləri | 667 (shard ilə 1:1 — 2026-10-19 düzəlişləri DB-yə hələ keçməyib, §6) |
| `adCount` (mənbədən) | 2673 (HEAD-də 2774) |
| `popularMakeIds`-də yeri | 5-ci (`4, 1, 5, 8, 23, …`) — dəyişmədi |

### Mənbənin qruplaşdırması
- Toyota-da **seriya qrupu yoxdur** — bütün modellər düz siyahıdır (`picker-models`-də `series=false` hamısı).
- Mənbə gövdə/bazar variantlarını **ayrı model** kimi verir; biz də eyni saxlayırıq:
  - Corolla ailəsi: Corolla, Corolla Altis, Corolla Axio, Corolla Ceres, Corolla Cross, Corolla FX, Corolla Fielder,
    Corolla II, Corolla iM, Corolla Levin, Corolla Rumion, Corolla Runx, Corolla Spacio, **Corolla Touring** (universal XII),
    Corolla Verso. Corolla XII (E210) universalı mənbədə **yalnız Corolla Touring**-dədir (Corolla-da deyil) — §5-ə bax.
  - Prius ailəsi: Prius, Prius Alpha, Prius C, Prius PHV, Prius Plus, Prius Prime, Prius V.
  - Land Cruiser / Land Cruiser Prado / Land Cruiser Cygnus ayrı; Hilux / Hilux Surf / Surf ayrı.
  - Highlander / Kluger / Kluger V ayrı (mənbə Highlander II Restaylinq-i Kluger altına köçürüb görünür — §5).
  - Camry-də "IX (China Market) (XV80)" [10717] və "IX (XV80)" [213] ayrı nəsillərdir.
- Nəsil ID-ləri **yalnız model daxilində unikaldır** (32 = I, 44 = I Restaylinq, 45 = II, 46 = II Restaylinq … hər modeldə təkrarlanır).
  Keçmişdə bu, nəsil adlarının modellər arası "sızmasına" səbəb olub (bB/Kluger "I (XU20)", Corolla Verso "I (T24)").
- Modifikasiya ID-ləri isə DB-də (`vehicle_modifications.legacy_source_id` UNIQUE) **bütün kataloq üzrə unikal** olmalıdır;
  eyni mod ID iki modeldə olarsa, yalnız birinciyə yazılır (Corolla ↔ Corolla Touring hadisəsi).
- Ötən nəsillər üçün `yearsLabel` "YYYY – i.z." → `yearTo = 2026` (shard konvensiyası, 65 nəsil).

### Picker-də kurasiya olunmuş populyar sıra (`modelGroups`, toxunulmaz)
1. Prius (946) · 2. Land Cruiser Prado (6158) · 3. Camry (273) · 4. Corolla (275) · 5. RAV4 (279) — sonra 210 model əlifba sırası ilə
(qrup `popular=false, sortOrder=0`). HEAD ilə eynidir; idxal bərpa olunub. `picker-models`-də 25 model `suggested=true`.

## 2. Bizim elanlar (DB `cars`, make='Toyota', 2026-10-19)

| Model | Elan (status) | gen/mod istinadı |
|---|---|---|
| Camry | 3 ACTIVE + 5 REJECTED (2008, 2015, 2019) | yoxdur |
| Prius | 4 ACTIVE (2007–2016), 2 PENDING_REVIEW + 1 REJECTED (2026) | 3 elan → gen **19** "V" (2022 – i.z.), mod **74193** (Liftbek/Hibrid/1797cc/98hp) |
| Highlander | 2 ACTIVE (2022, 2026) | yoxdur |
| Corolla, Land Cruiser, Land Cruiser Prado, Previa, Vitz | 1 ACTIVE hər biri | yoxdur |

- **Qırmızı xətt:** Prius gen 19 / mod 74193 heç vaxt silinməməli və ID-si dəyişməməlidir.
- Saxlanmış filtr cədvəli DB-də yoxdur. SEO hub-lar `/elanlar/toyota/<model>` model adı ilə qurulur — model adının dəyişməsi
  və ya modelin kataloqdan çıxması bu səhifələri qırar (xüsusilə yuxarıdakı 9 model).
- Məlumat keyfiyyəti qeydi (kataloq deyil, elan): Land Cruiser Prado #110 və Vitz #69 `fuel_type=ELECTRIC` — real deyil (kataloqda belə mod yoxdur), listing-agent-ə aiddir.

## 3. Mərkəzi checker-in vəziyyəti (2026-10-19, `state.json`)
- 211/215 model cəhd edilib: **80 ok, 21 mismatch, 110 error**. 110 "error" = mənbənin HTTP 403 bloku
  ("returned no generations live") — bu "model yoxa çıxıb" demək DEYİL; heç nə silinməməlidir. Prius, RAV4, Land Cruiser,
  Yaris və s. buna görə hələ yoxlanmayıb. Yoxlanmayan: Yaris Cross, Yaris iA, Yaris Verso, Zelas.
- `ok`: 2000GT, 4Runner, Alphard, Altezza, Aqua, Aristo, Aurion, Auris, Avalon, Avanza, Avensis, Avensis Verso, Aygo, Aygo X,
  Belta, Blade, Blizzard, Brevis, C+pod, C-HR, COMS, Caldina, Cami, Camry Solara, Carina, Carina E, Carina ED, Cavalier, Celica,
  Celsior, Century, Chaser, Comfort, Corolla Altis, Corolla Axio, Corolla Ceres, Corolla FX, Corolla Fielder, Corolla Rumion,
  Corolla Spacio, Corolla iM, Corona, Corona EXiV, Corona Premio, Corona SF, Cressida, Cresta, Crown, Crown Majesta, Curren, Cynos,
  Duet, Echo, Esquire, Etios, FJ Cruiser, Fortuner, Frontlander, Funcargo, GR 86, GT 86, GranAce, Grand Highlander, Harrier,
  HiAce Regius, Hilux, Hilux Surf, IQ, ISis, Innova, Ist, Izoa, JPN TAXI, Land Cruiser Cygnus, Levin, Lite Ace Noah, Marino,
  Sprinter Marino, Surf, bZ3 (Levin/Sprinter Marino/Surf: bizdə nəsil yoxdur — "ok" yalnız hər iki tərəf boş olduğu üçündür, şübhəli).

## 4. Bilinən fərqlər və onların statusu
Bax §5 (düzəldilənlər) və AGENT-LOG 2026-10-19. Açıq qalanlar (mənbəsiz bağlana bilməz, canlı yoxlama növbəsində):
- **Camry (273)** gen 213 IX (XV80): mənbədə mod 83886 Sedan/Benzin/2487cc/204hp/AT var, bizdə yox (bizdə yalnız Hibrid).
  gen 18 IV (XV20): bizdə mod 47904 Sedan/Dizel/1974cc/91hp var, mənbədə yox.
- **Land Cruiser Prado (6158)** gen 6381 150 Series Restaylinq 3: mənbədə 84045, 84047 (3 qapı/Dizel/2754cc/177hp, biri MT) yoxdur bizdə.
- **Corolla (275)** gen 24 VIII: mod 48455 Sedan/Dizel/1974cc/73hp bizdə var, mənbədə yox.
- **Corolla Touring (9476)**: 73895 (2000cc/98hp Tam), 48716 (2000cc/153hp), 56494 (1200cc/Variator) bizdə var, mənbədə yox.
- **Allion** gen 32 I (2001–2004) yoxdur; **Estima** gen 32 I (1990–2000) yoxdur; **Corolla Runx** gen 241 I Restaylinq 2 (2004–2006) yoxdur;
  **Corsa** gen 17 III (L30), 234 V Restaylinq (L50) yoxdur, gen 18-də artıq Dizel 48886; **Corolla Levin** gen 19 V yoxdur, gen 20 VI artıq,
  gen 18-də 48747 yoxdur; **Corolla II** gen 18 IV (L40) artıq.
- **Highlander (766)** gen 46 II Restaylinq (R70/U40) mənbədə Highlander-də yox, **Kluger (1417)**-də gen 46 kimi var; Kluger gen 32 I (XU20) artıq.
- **Kluger V (6156)** gen 44 I Restaylinq artıq; gen 32-də 74134/74135/74136 artıq.
- **bZ3X (8545)** gen 32: mənbədə 80799 də var (bizdə yalnız 80798).
- Mənbə boş qaytaran (403 öncəsi): Allex, Classic, Corolla Cross, Crown Kluger, Crown Signia, Grand HiAce, bZ4X, bZ5 — təkrar yoxlanmalı.

## 5. Bilinən qəribəliklər və keçmiş baqlar
- **Corolla ↔ Corolla Touring dublikat mod ID-ləri** (48714, 48715, 73893, 73894): shard-da hər iki modeldə idi; DB unikal açarı
  səbəbindən Corolla Touring XII-də Mexaniki (MT) və 1.5/1.8 universal versiyalar API-də görünmürdü. 2026-10-19 JSON-da Corolla-dan
  silindi (mənbə onları yalnız Touring-də göstərir). DB hələ köhnə vəziyyətdədir (§6).
- **Corolla Touring və Kluger V nəsillərində `yearFrom/yearTo` yox idi** → API `years=[]` (diler il seçə bilmir). JSON-da düzəldildi; DB-də hələ boşdur.
- `engineCapacityLiters` bəzi mod-larda cc ilə uyğunsuzdur (məs. Corolla 82669 1987cc/1.2L, 83298 1490cc/1.2L, 83300 1797cc/1.5L) — checker bu sahəni
  müqayisə etmir; mənbə dəyəri bilinmir, toxunulmayıb.
- Eyni model daxilində təkrarlanan nəsil ID-si (Kia K4 tipli baq): Toyota shard-ında **yoxdur** (212 model yoxlandı; DB 667 = JSON 667).
  Lakin import builder ID üzrə birləşdirirsə, mənbədəki dublikat heç shard-a düşməmiş ola bilər — canlı yoxlamada diqqət.
- Gen 32 adlarının sızması (bB "I (XU20)", Corolla Verso "I (T24)") — 2026-10-19 düzəldildi.
- Media: 2026-10-19 media miqrasiyası 20 URL-i (Kluger V gen 44 və s.) `catalog/photos/...` açarlarına keçirdi.

## 6. Kod / proses boşluqları (bizim tərəf)
- `VehicleCatalogBackfillRunner` yalnız INSERT edir (mövcud `legacy_source_id`-ləri ötürür), `sync-external-catalog.py` də "INSERTs only".
  API isə DB-dən oxuyur (`VehicleCatalogService.loadGenerationsForMake` → `loadGenerationsFromDatabase`). Nəticə: JSON-da **mövcud**
  nəsil/mod sahəsinə edilən hər düzəliş (seats, cc, ad, illər, mod-un başqa modelə köçməsi) **API-yə heç vaxt çatmır**.
  catalog-agent üçün: JSON→DB "update/move" sinxronu lazımdır.

## 7. Model × nəsil cədvəli (shard, 2026-10-19 düzəlişlərindən sonra)
Sütunlar: kuzov, yanacaq, ötürücü, sürətlər qutusu — nəslin bütün modifikasiyaları üzrə çoxluq; "Elan" — DB `cars` (cəmi/aktiv/gen_id ilə).

| # | Model (id) | Nəsil [gen id] illər | Kuzov | Yanacaq | Ötürücü | Sürətlər qutusu | Mod | Elan (cəmi/aktiv/gen_id ilə) | Checker 2026-10-19 |
|---|---|---|---|---|---|---|---|---|---|
| 1 | **2000GT** (6104) | I [32] 1967 – 1970 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1 | 0 | ok |
| 2 | **4Runner** (469) | II (N120/N130) [45] 1987 – 1995 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Mexaniki (MT) | 4 | 0 | ok |
|  |  | III (N180) [17] 1995 – 2002 | Offroader / SUV, 5 qapı | Benzin, Dizel | Arxa, Tam | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | III Restaylinq (N180) [281] 1999 – 2003 | Offroader / SUV, 5 qapı | Benzin, Dizel | Arxa, Tam | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | IV (N210) [18] 2002 – 2005 | Offroader / SUV, 5 qapı | Benzin | Arxa | Avtomat (AT) | 1 |  |  |
|  |  | IV Restaylinq (N210) [232] 2005 – 2009 | Offroader / SUV, 5 qapı | Benzin | Arxa | Avtomat (AT) | 1 |  |  |
|  |  | V (S200/N280) [19] 2009 – 2013 | Offroader / SUV, 5 qapı | Benzin | Arxa | Avtomat (AT) | 1 |  |  |
|  |  | V Restaylinq (N280) [234] 2013 – 2024 | Offroader / SUV, 5 qapı | Benzin | Arxa | Avtomat (AT) | 1 |  |  |
|  |  | VI [20] 2024 – i.z. | Offroader / SUV, 5 qapı | Benzin, Hibrid | Arxa, Tam | Avtomat (AT) | 2 |  |  |
| 3 | **Allex** (6105) | I Restaylinq 2 [241] 2004 – 2006 | Hetçbek, 5 qapı | Benzin | Tam | Avtomat (AT) | 1 | 0 | error |
| 4 | **Allion** (6106) | II (R70/XU40) [45] 2007 – 2010 | Sedan | Benzin | Ön | Avtomat (Variator) | 1 | 0 | mismatch |
|  |  | II Restaylinq [46] 2010 – 2016 | Sedan | Benzin | Ön | Avtomat (Variator) | 1 |  |  |
|  |  | II Restaylinq 2 [449] 2016 – 2021 | Sedan | Benzin | Ön | Avtomat (Variator) | 1 |  |  |
|  |  | III (XK70) [17] 2021 – i.z. | Sedan | Benzin, Hibrid | Ön | Avtomat (Variator) | 2 |  |  |
| 5 | **Alphard** (1211) | I [32] 2002 – 2005 | Minivan | Benzin, Hibrid | Tam, Ön | Avtomat (AT), Avtomat (Variator) | 2 | 0 | ok |
|  |  | I Restaylinq [44] 2005 – 2008 | Minivan | Benzin, Hibrid | Tam, Ön | Avtomat (AT), Avtomat (Variator) | 2 |  |  |
|  |  | II (E140) [45] 2008 – 2014 | Minivan | Benzin, Hibrid | Tam, Ön | Avtomat (AT), Avtomat (Variator) | 2 |  |  |
|  |  | III [17] 2015 – 2017 | Minivan | Benzin, Hibrid | Tam, Ön | Avtomat (Variator) | 2 |  |  |
|  |  | III Restaylinq [281] 2017 – 2023 | Minivan | Benzin, Hibrid | Tam, Ön | Avtomat (Variator) | 2 |  |  |
|  |  | IV (G70) [18] 2023 – i.z. | Minivan | Benzin, Hibrid | Tam, Ön | Avtomat (Variator) | 2 |  |  |
| 6 | **Altezza** (6107) | I [32] 1998 – 2005 | Sedan, Universal, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 2 | 0 | ok |
| 7 | **Aqua** (6108) | I (ZVW40/41) [32] 2011 – 2014 | Hetçbek, 5 qapı | Hibrid | Ön | Avtomat (Variator) | 1 | 0 | ok |
|  |  | I Restaylinq (ZVW40/41) [44] 2014 – 2021 | Hetçbek, 5 qapı | Hibrid | Ön | Avtomat (Variator) | 1 |  |  |
|  |  | I Restaylinq 2 [241] 2017 – 2021 | Hetçbek, 5 qapı | Hibrid | Ön | Avtomat (Variator) | 1 |  |  |
|  |  | II [45] 2021 – 2025 | Hetçbek, 5 qapı | Hibrid | Ön | Avtomat (Variator) | 1 |  |  |
| 8 | **Aristo** (659) | I [32] 1991 – 1997 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 | 0 | ok |
|  |  | II [45] 1997 – 2004 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 |  |  |
| 9 | **Aurion** (755) | I (XV40/E150) [32] 2006 – 2009 | Sedan | Benzin | Ön | Avtomat (AT) | 1 | 0 | ok |
|  |  | I Restaylinq (XV40) [44] 2009 – 2012 | Sedan | Benzin | Ön | Avtomat (AT) | 1 |  |  |
| 10 | **Auris** (3661) | I (E150) [32] 2006 – 2010 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 5 | 0 | ok |
|  |  | I Restaylinq (E150) [44] 2010 – 2012 | Hetçbek, 5 qapı | Benzin, Dizel, Hibrid | Ön | Avtomat (Robot), Avtomat (Variator), Mexaniki (MT) | 4 |  |  |
|  |  | II (E180) [45] 2012 – 2015 | Hetçbek, 5 qapı, Universal, 5 qapı | Benzin, Dizel, Hibrid | Ön | Avtomat (Variator), Mexaniki (MT) | 6 |  |  |
|  |  | II Restaylinq (E180) [46] 2015 – 2018 | Hetçbek, 5 qapı, Universal, 5 qapı | Benzin, Dizel, Hibrid | Ön | Avtomat (Variator), Mexaniki (MT) | 6 |  |  |
|  |  | III (E210) [17] 2018 – 2020 | Hetçbek, 5 qapı | Hibrid | Ön | Avtomat (Variator) | 1 |  |  |
| 11 | **Avalon** (272) | I [32] 1994 – 1997 | Sedan | Benzin | Ön | Avtomat (AT) | 1 | 0 | ok |
|  |  | I Restaylinq (XA10) [44] 1997 – 2000 | Sedan | Benzin | Ön | Avtomat (AT) | 1 |  |  |
|  |  | II [45] 1999 – 2002 | Sedan | Benzin | Ön | Avtomat (AT) | 1 |  |  |
|  |  | II Restaylinq [46] 2002 – 2005 | Sedan | Benzin | Ön | Avtomat (AT) | 1 |  |  |
|  |  | III [17] 2005 – 2007 | Sedan | Benzin | Ön | Avtomat (AT) | 1 |  |  |
|  |  | III Restaylinq [281] 2007 – 2010 | Sedan | Benzin | Ön | Avtomat (AT) | 1 |  |  |
|  |  | III Restaylinq 2 [296] 2010 – 2012 | Sedan | Benzin | Ön | Avtomat (AT) | 1 |  |  |
|  |  | IV (CA40) [18] 2012 – 2015 | Sedan | Benzin, Hibrid | Ön | Avtomat (AT), Avtomat (Variator) | 2 |  |  |
|  |  | IV Restaylinq [232] 2015 – 2018 | Sedan | Benzin, Hibrid | Ön | Avtomat (AT), Avtomat (Variator) | 2 |  |  |
|  |  | V [19] 2018 – 2022 | Sedan | Benzin, Hibrid | Tam, Ön | Avtomat (AT), Avtomat (Variator) | 2 |  |  |
|  |  | V Restaylinq [234] 2022 – i.z. | Sedan | Benzin, Hibrid | Ön | Avtomat (Variator) | 2 |  |  |
| 12 | **Avanza** (1068) | I [32] 2006 – 2011 | Minivan | Benzin | Arxa | Mexaniki (MT) | 1 | 0 | ok |
|  |  | II [45] 2011 – 2015 | Minivan | Benzin | Arxa | Mexaniki (MT) | 1 |  |  |
|  |  | III (XK70) [17] 2021 – i.z. | Minivan | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
| 13 | **Avensis** (276) | I (XU10) [32] 1997 – 2000 | Hetçbek, 5 qapı, Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 6 | 0 | ok |
|  |  | I Restaylinq (XU10) [44] 2000 – 2003 | Hetçbek, 5 qapı, Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 6 |  |  |
|  |  | II [45] 2003 – 2006 | Liftbek, Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 6 |  |  |
|  |  | II Restaylinq [46] 2006 – 2009 | Liftbek, Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 6 |  |  |
|  |  | III [17] 2008 – 2011 | Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 6 |  |  |
|  |  | III Restaylinq (XW30) [281] 2011 – 2015 | Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 6 |  |  |
|  |  | III Restaylinq 2 [296] 2015 – 2018 | Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 4 |  |  |
| 14 | **Avensis Verso** (6109) | II (M20) [45] 2001 – 2003 | Minivan | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 0 | ok |
| 15 | **Aygo** (4123) | I [32] 2005 – 2009 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 4 | 0 | ok |
|  |  | I Restaylinq (XV40) [44] 2009 – 2012 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 4 |  |  |
|  |  | I Restaylinq 2 [241] 2012 – 2014 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
|  |  | II [45] 2014 – 2018 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
|  |  | II Restaylinq (XP170) [46] 2018 – 2022 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
|  |  | III (XK70) [17] 2021 – i.z. | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
| 16 | **Aygo X** (6110) | I [32] 2021 – 2025 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 0 | ok |
| 17 | **bB** (6227) | I [32] 2000 – 2003 | Kompakt-Van, Pikap, bir yarım kabin | Benzin | Ön | Avtomat (AT) | 2 | 0 | mismatch |
|  |  | I Restaylinq (XP10) [44] 2003 – 2005 | Kompakt-Van | Benzin | Ön | Avtomat (AT) | 1 |  |  |
|  |  | II [45] 2005 – 2008 | Kompakt-Van | Benzin | Ön | Avtomat (AT) | 1 |  |  |
|  |  | II Restaylinq [46] 2008 – 2016 | Kompakt-Van | Benzin | Ön | Avtomat (AT) | 1 |  |  |
| 18 | **Belta** (6111) | I [32] 2005 – 2012 | Sedan | Benzin | Ön | Avtomat (Variator) | 1 | 0 | ok |
| 19 | **Blade** (6112) | I (XV40/E150) [32] 2006 – 2009 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1 | 0 | ok |
| 20 | **Blizzard** (6113) | I (X60) [32] 1980 – 1984 | Offroader / SUV, 3 qapı, Offroader / SUV, açıq | Dizel | Tam | Mexaniki (MT) | 2 | 0 | ok |
|  |  | II [45] 1984 – 1994 | Offroader / SUV, 3 qapı, Offroader / SUV, açıq | Dizel | Tam | Mexaniki (MT) | 2 |  |  |
| 21 | **Brevis** (6114) | I (R60) [32] 2001 – 2007 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 | 0 | ok |
| 22 | **bZ3** (4890) | I [32] 2023 – i.z. | Sedan | Elektro | Ön | Avtomat (Reduktor) | 1 | 0 | ok |
| 23 | **bZ3X** (8545) | I [32] 2025 – i.z. | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | 1 | 0 | mismatch |
| 24 | **bZ4X** (4693) | I [32] 2021 – 2025 | Offroader / SUV, 5 qapı | Elektro | Tam, Ön | Avtomat (Reduktor) | 2 | 0 | error |
| 25 | **bZ5** (8832) | I [32] 2025 – 2026 | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | 2 | 0 | error |
| 26 | **C-HR** (3308) | I [32] 2016 – 2019 | Offroader / SUV, 5 qapı | Benzin, Hibrid | Ön | Avtomat (AT), Mexaniki (MT) | 2 | 0 | ok |
|  |  | I Restaylinq [44] 2019 – 2023 | Offroader / SUV, 5 qapı | Benzin, Elektro, Hibrid | Ön | Avtomat (Reduktor), Avtomat (Variator), Mexaniki (MT) | 3 |  |  |
|  |  | II [45] 2023 – i.z. | Offroader / SUV, 5 qapı | Benzin, Hibrid, Plug-in Hibrid | Tam, Ön | Avtomat (Variator) | 3 |  |  |
| 27 | **C+pod** (6115) | I [32] 2020 – 2024 | Hetçbek, 3 qapı | Elektro | Arxa | Avtomat (Reduktor) | 1 | 0 | ok |
| 28 | **Caldina** (1479) | I [32] 1992 – 1995 | Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 0 | ok |
|  |  | I Restaylinq [44] 1995 – 2002 | Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | II [45] 1997 – 2000 | Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | II Restaylinq [46] 2000 – 2002 | Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | III [17] 2002 – 2004 | Universal, 5 qapı | Benzin | Ön | Avtomat (AT) | 1 |  |  |
|  |  | III Restaylinq [281] 2005 – 2007 | Universal, 5 qapı | Benzin | Ön | Avtomat (AT) | 1 |  |  |
| 29 | **Cami** (6117) | I (XK30/40) [32] 1999 – 2006 | Offroader / SUV, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 1 | 0 | ok |
| 30 | **Camry** (273) | A40/A50 [843] 1980 – 1982 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1 | 8/3/0 | mismatch |
|  |  | I (V10) [32] 1983 – 1988 | Liftbek, Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 5 |  |  |
|  |  | II (V20/Z20) [45] 1986 – 1991 | Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 5 |  |  |
|  |  | III (V30) [10749] 1990 – 1994 | Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | III (XV10) [17] 1991 – 1997 | Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 4 |  |  |
|  |  | III Restaylinq (V30) [281] 1992 – 1994 | Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | IV (XV20) [18] 1996 – 2002 | Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 4 |  |  |
|  |  | IV Restaylinq (XV20) [232] 1999 – 2002 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
|  |  | V (XV30) [19] 2001 – 2006 | Sedan | Benzin | Ön | Avtomat (AT) | 1 |  |  |
|  |  | V Restaylinq (XV30) [234] 2004 – 2006 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
|  |  | VI (XV40) [20] 2006 – 2009 | Sedan | Benzin, Hibrid | Ön | Avtomat (Variator), Mexaniki (MT) | 2 |  |  |
|  |  | VI Restaylinq (XV40) [21] 2009 – 2011 | Sedan | Benzin, Hibrid | Ön | Avtomat (Variator), Mexaniki (MT) | 2 |  |  |
|  |  | VII (XV50) [22] 2011 – 2014 | Sedan | Benzin, Hibrid | Ön | Avtomat (AT), Avtomat (Variator) | 2 |  |  |
|  |  | VII Restaylinq (XV50) [23] 2014 – 2017 | Sedan | Benzin, Hibrid | Ön | Avtomat (AT), Avtomat (Variator) | 2 |  |  |
|  |  | VII Restaylinq 2 (XV50) [894] 2017 – 2018 | Sedan | Benzin | Ön | Avtomat (AT) | 1 |  |  |
|  |  | VIII (XV70) [24] 2017 – 2021 | Sedan | Benzin, Hibrid | Ön | Avtomat (AT), Avtomat (Variator) | 2 |  |  |
|  |  | VIII Restaylinq (XV70) [25] 2020 – i.z. | Sedan | Benzin, Hibrid | Ön | Avtomat (Variator) | 2 |  |  |
|  |  | IX (China Market) (XV80) [10717] 2023 – i.z. | Sedan | Benzin, Hibrid | Ön | Avtomat (Variator) | 2 |  |  |
|  |  | IX (XV80) [213] 2023 – i.z. | Sedan | Hibrid | Ön | Avtomat (Variator) | 1 |  |  |
| 31 | **Camry Solara** (6118) | I [32] 1998 – 2003 | Kabriolet, Kupe | Benzin | Ön | Mexaniki (MT) | 2 | 0 | ok |
|  |  | II [45] 2003 – 2009 | Kabriolet, Kupe | Benzin | Ön | Mexaniki (MT) | 2 |  |  |
| 32 | **Carina** (839) | I (A10) [32] 1973 – 1978 | Kupe, Sedan | Benzin | Arxa | Mexaniki (MT) | 2 | 0 | ok |
|  |  | II (A40, A50) [45] 1978 – 1983 | Kupe, Sedan, Universal, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 3 |  |  |
|  |  | III (A60) [17] 1982 – 1987 | Kupe, Sedan, Universal, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 3 |  |  |
|  |  | IV (T150) [18] 1983 – 1988 | Hetçbek, 5 qapı, Sedan | Benzin, Dizel | Ön | Mexaniki (MT) | 4 |  |  |
|  |  | V (T170) [19] 1987 – 1993 | Hetçbek, 5 qapı, Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 8 |  |  |
|  |  | VI (T190) [20] 1992 – 1996 | Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | VII (T210) [22] 1996 – 2001 | Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
| 33 | **Carina E** (6119) | I [32] 1992 – 1998 | Liftbek, Universal, 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 4 | 0 | ok |
| 34 | **Carina ED** (6120) | I (T160) [32] 1985 – 1989 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 0 | ok |
|  |  | II (T180) [45] 1989 – 1993 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
|  |  | III (T200) [17] 1993 – 1998 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
| 35 | **Cavalier** (6121) | I [32] 1995 – 2000 | Kupe, Sedan | Benzin | Ön | Mexaniki (MT) | 2 | 0 | ok |
| 36 | **Celica** (648) | I (A20/35) [32] 1970 – 1977 | Liftbek | Benzin | Arxa | Mexaniki (MT) | 1 | 0 | ok |
|  |  | II (A40, A50) [45] 1977 – 1981 | Liftbek | Benzin | Arxa | Mexaniki (MT) | 1 |  |  |
|  |  | III (A60) [17] 1981 – 1985 | Kupe, Liftbek | Benzin | Arxa | Mexaniki (MT) | 2 |  |  |
|  |  | IV (T160) [18] 1985 – 1990 | Kabriolet, Liftbek | Benzin | Ön | Mexaniki (MT) | 2 |  |  |
|  |  | V (T180) [19] 1989 – 1993 | Kabriolet, Kupe | Benzin | Ön | Mexaniki (MT) | 2 |  |  |
|  |  | VI (T200) [20] 1993 – 1995 | Hetçbek, 3 qapı, Kabriolet | Benzin | Ön | Avtomat (AT), Mexaniki (MT) | 2 |  |  |
|  |  | VI Restaylinq (T200) [21] 1995 – 1999 | Hetçbek, 3 qapı, Kabriolet | Benzin | Ön | Mexaniki (MT) | 2 |  |  |
|  |  | VII (T230) [22] 1999 – 2002 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
|  |  | VII Restaylinq (T230) [23] 2002 – 2006 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
| 37 | **Celsior** (4471) | I (F10) [32] 1989 – 1992 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 | 0 | ok |
|  |  | I Restaylinq (F10) [44] 1992 – 1994 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 |  |  |
|  |  | II (F20) [45] 1994 – 1997 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 |  |  |
|  |  | II Restaylinq (F20) [46] 1997 – 2000 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 |  |  |
|  |  | III (F30) [17] 2000 – 2003 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 |  |  |
|  |  | III Restaylinq (F30) [281] 2003 – 2006 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 |  |  |
| 38 | **Century** (6122) | I (G40) [32] 1982 – 1997 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 | 0 | ok |
|  |  | II Restaylinq (G50) [46] 2006 – 2018 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 |  |  |
|  |  | III (G60) [17] 2018 – i.z. | Sedan | Hibrid | Arxa | Avtomat (Variator) | 1 |  |  |
|  |  | IV (G70) [18] 2023 – i.z. | Offroader / SUV, 5 qapı | Hibrid | Tam | Avtomat (Variator) | 1 |  |  |
| 39 | **Chaser** (1133) | I (X40) [32] 1977 – 1980 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1 | 0 | ok |
|  |  | II (X60) [45] 1980 – 1984 | Sedan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | III (X70) [17] 1984 – 1988 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1 |  |  |
|  |  | IV (X80) [18] 1988 – 1992 | Sedan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | V (X90) [19] 1992 – 1994 | Sedan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | V Restaylinq (X90) [234] 1994 – 1996 | Sedan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | VI (X100) [20] 1996 – 1998 | Sedan | Benzin, Dizel | Arxa | Avtomat (AT) | 2 |  |  |
|  |  | VI Restaylinq (X100) [21] 1998 – 2001 | Sedan | Benzin, Dizel | Arxa | Avtomat (AT) | 2 |  |  |
| 40 | **Classic** (6123) | I [32] 1996 – 1997 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 | 0 | error |
| 41 | **Comfort** (6124) | I [32] 1995 – 2017 | Sedan | Benzin, Qaz | Arxa | Avtomat (AT), Mexaniki (MT) | 2 | 0 | ok |
| 42 | **COMS** (6116) | I [32] 2012 – i.z. | Kupe | Elektro | Arxa | Avtomat (Reduktor) | 1 | 0 | ok |
| 43 | **Corolla** (275) | I (E10) [32] 1966 – 1970 | Kupe, Sedan, Universal, 3 qapı | Benzin | Arxa | Mexaniki (MT) | 3 | 1/1/0 | mismatch |
|  |  | II (E20) [45] 1970 – 1974 | Kupe, Sedan, Universal, 3 qapı | Benzin | Arxa | Mexaniki (MT) | 3 |  |  |
|  |  | III (E30, E40, E50, E60) [17] 1972 – 1980 | Kupe, Liftbek, Sedan, Universal, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 4 |  |  |
|  |  | IV (E70) [18] 1979 – 1987 | Kabriolet, Kupe, Liftbek, Sedan, Universal, 5 qapı | Benzin, Dizel | Arxa | Mexaniki (MT) | 8 |  |  |
|  |  | IV Restaylinq (E70) [232] 1982 – 1983 | Sedan, Universal, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 2 |  |  |
|  |  | V (E80) [19] 1983 – 1988 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kupe, Liftbek, Sedan | Benzin, Dizel | Arxa, Ön | Mexaniki (MT) | 8 |  |  |
|  |  | VI (E90) [20] 1987 – 1993 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kupe, Liftbek, Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 12 |  |  |
|  |  | VII (E100) [22] 1991 – 2000 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Liftbek, Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 12 |  |  |
|  |  | VIII (E110) [24] 1995 – 2000 | Hetçbek, 3 qapı, Liftbek, Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 10 |  |  |
|  |  | VIII Restaylinq (E110) [25] 1999 – 2002 | Hetçbek, 3 qapı, Liftbek, Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 10 |  |  |
|  |  | IX (E120, E130) [213] 2000 – 2004 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 10 |  |  |
|  |  | IX Restaylinq (E120, E130) [344] 2003 – 2007 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 14 |  |  |
|  |  | X (E140, E150) [218] 2006 – 2012 | Sedan, Universal, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (AT), Avtomat (Robot), Avtomat (Variator), Mexaniki (MT) | 5 |  |  |
|  |  | X Restaylinq (E140, E150) [337] 2010 – 2013 | Sedan, Universal, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (AT), Avtomat (Variator), Mexaniki (MT) | 4 |  |  |
|  |  | XI (E160, E170, E180) [219] 2012 – 2016 | Hetçbek, 5 qapı, Sedan, Universal, 5 qapı | Benzin, Dizel, Hibrid | Ön | Avtomat (AT), Avtomat (Variator), Mexaniki (MT) | 7 |  |  |
|  |  | XI Restaylinq (E160, E170, E180) [9830] 2015 – 2022 | Hetçbek, 5 qapı, Sedan, Universal, 5 qapı | Benzin, Dizel, Hibrid | Ön | Avtomat (Variator), Mexaniki (MT) | 7 |  |  |
|  |  | XI Restaylinq 2 (E160, E170) [8903] 2017 – 2020 | Sedan, Universal, 5 qapı | Benzin, Hibrid | Tam, Ön | Avtomat (Variator) | 4 |  |  |
|  |  | XII (E210) [220] 2018 – 2022 | Hetçbek, 5 qapı, Sedan | Benzin, Hibrid | Ön | Avtomat (Variator), Mexaniki (MT) | 4 |  |  |
|  |  | XII Restaylinq [8859] 2022 – i.z. | Hetçbek, 5 qapı, Sedan | Benzin, Hibrid | Tam, Ön | Avtomat (Variator), Mexaniki (MT) | 4 |  |  |
| 44 | **Corolla Altis** (6125) | I [32] 2000 – 2004 | Sedan | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 0 | ok |
|  |  | I Restaylinq [44] 2004 – 2008 | Sedan | Benzin, Dizel | Ön | Mexaniki (MT) | 2 |  |  |
| 45 | **Corolla Axio** (6126) | I [32] 2006 – 2008 | Sedan | Benzin | Tam | Avtomat (Variator) | 1 | 0 | ok |
|  |  | I Restaylinq [44] 2008 – 2012 | Sedan | Benzin | Tam | Avtomat (Variator) | 1 |  |  |
|  |  | II (E180) [45] 2012 – 2015 | Sedan | Benzin, Hibrid | Ön | Avtomat (Variator) | 2 |  |  |
|  |  | II Restaylinq [46] 2015 – 2017 | Sedan | Benzin, Hibrid | Ön | Avtomat (Variator) | 2 |  |  |
|  |  | II Restaylinq 2 [449] 2017 – 2025 | Sedan | Benzin, Hibrid | Ön | Avtomat (Variator) | 2 |  |  |
| 46 | **Corolla Ceres** (6127) | I [32] 1992 – 1994 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 0 | ok |
|  |  | I Restaylinq [44] 1994 – 1998 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
| 47 | **Corolla Cross** (4089) | I [32] 2020 – 2026 | Offroader / SUV, 5 qapı | Benzin, Hibrid | Tam, Ön | Avtomat (Variator) | 6 | 0 | error |
| 48 | **Corolla Fielder** (6129) | I [32] 2000 – 2002 | Universal, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (AT) | 2 | 0 | ok |
|  |  | I Restaylinq [44] 2002 – 2004 | Universal, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (AT) | 2 |  |  |
|  |  | I Restaylinq 2 [241] 2004 – 2006 | Universal, 5 qapı | Benzin | Tam | Avtomat (AT) | 1 |  |  |
|  |  | II [45] 2006 – 2008 | Universal, 5 qapı | Benzin | Tam | Avtomat (Variator) | 1 |  |  |
|  |  | II Restaylinq [46] 2008 – 2012 | Universal, 5 qapı | Benzin | Tam | Avtomat (Variator) | 1 |  |  |
|  |  | III [17] 2012 – 2015 | Universal, 5 qapı | Benzin, Hibrid | Tam, Ön | Avtomat (Variator) | 2 |  |  |
|  |  | III Restaylinq [281] 2015 – 2017 | Universal, 5 qapı | Benzin, Hibrid | Tam, Ön | Avtomat (Variator) | 2 |  |  |
|  |  | III Restaylinq 2 [296] 2017 – 2025 | Universal, 5 qapı | Benzin, Hibrid | Tam, Ön | Avtomat (Variator) | 2 |  |  |
| 49 | **Corolla FX** (6128) | I [32] 1984 – 1987 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 4 | 0 | ok |
|  |  | II [45] 1987 – 1992 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 2 |  |  |
|  |  | III [17] 1992 – 1995 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
| 50 | **Corolla II** (6130) | I (L10) [32] 1978 – 1982 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 0 | mismatch |
|  |  | II (L20) [45] 1982 – 1986 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
|  |  | IV (L40) [18] 1990 – 1994 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
|  |  | V (L50) [19] 1994 – 1999 | Hetçbek, 3 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
| 51 | **Corolla iM** (3542) | I [32] 2016 – 2018 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 0 | ok |
| 52 | **Corolla Levin** (6131) | III (TE71) [17] 1979 – 1983 | Hetçbek, 3 qapı | Benzin | Arxa | Mexaniki (MT) | 1 | 0 | mismatch |
|  |  | IV (AE85/AE86) [18] 1983 – 1987 | Hetçbek, 3 qapı | Benzin | Arxa | Mexaniki (MT) | 1 |  |  |
|  |  | VI (AE100/AE101) [20] 1991 – 1995 | Kupe | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
|  |  | VII (AE110/AE111) [22] 1995 – 2000 | Kupe | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
|  |  | XI (E170) [219] 2014 – 2019 | Sedan | Benzin, Hibrid | Ön | Avtomat (Variator), Mexaniki (MT) | 2 |  |  |
|  |  | XII (E210) [220] 2019 – 2022 | Sedan | Benzin, Plug-in Hibrid | Ön | Avtomat (Variator) | 2 |  |  |
| 53 | **Corolla Rumion** (6132) | I [32] 2007 – 2015 | Universal, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1 | 0 | ok |
| 54 | **Corolla Runx** (6133) | I [32] 2001 – 2002 | Hetçbek, 5 qapı | Benzin | Tam | Avtomat (AT) | 1 | 0 | mismatch |
|  |  | I Restaylinq [44] 2002 – 2004 | Hetçbek, 5 qapı | Benzin | Tam | Avtomat (AT) | 1 |  |  |
| 55 | **Corolla Spacio** (1396) | I [32] 1997 – 2001 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1 | 0 | ok |
|  |  | II [45] 2001 – 2007 | Kompakt-Van | Benzin | Ön | Avtomat (AT) | 1 |  |  |
| 56 | **Corolla Touring** (9476) | XII Restaylinq [8859] 2022 – i.z. | Universal, 5 qapı | Benzin, Hibrid | Tam, Ön | Avtomat (Variator) | 3 | 0 | mismatch |
|  |  | XII (E210) [220] 2018 – 2022 | Universal, 5 qapı | Benzin, Hibrid | Ön | Avtomat (Variator), Mexaniki (MT) | 4 |  |  |
| 57 | **Corolla Verso** (4090) | I [32] 2001 – 2004 | Kompakt-Van | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 0 | mismatch |
|  |  | I Restaylinq (T24) [44] 2004 – 2007 | Kompakt-Van | Benzin, Dizel | Ön | Mexaniki (MT) | 2 |  |  |
|  |  | I Restaylinq 2 [241] 2007 – 2009 | Kompakt-Van | Benzin, Dizel | Ön | Mexaniki (MT) | 2 |  |  |
| 58 | **Corona** (743) | V (T100, T110, T120) [19] 1973 – 1979 | Kupe, Sedan, Universal, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 3 | 0 | ok |
|  |  | VI (T130) [20] 1979 – 1981 | Kupe, Liftbek, Sedan, Universal, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 4 |  |  |
|  |  | VII (T140, T150, T160) [22] 1982 – 1988 | Kupe, Liftbek, Sedan | Benzin | Ön | Mexaniki (MT) | 3 |  |  |
|  |  | VIII (T170) [24] 1987 – 1993 | Liftbek, Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 6 |  |  |
|  |  | IX (T190) [213] 1992 – 1998 | Liftbek, Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 5 |  |  |
|  |  | X (T210) [218] 1996 – 2001 | Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
| 59 | **Corona EXiV** (6134) | I (ST180) [32] 1989 – 1993 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 0 | ok |
|  |  | II (ST200) [45] 1993 – 1998 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
| 60 | **Corona Premio** (6135) | I [32] 1996 – 1997 | Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 0 | ok |
|  |  | I Restaylinq [44] 1997 – 2001 | Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
| 61 | **Corona SF** (6136) | IX [213] 1987 – 1989 | Liftbek | Benzin | Ön | Mexaniki (MT) | 1 | 0 | ok |
|  |  | IX Restaylinq [344] 1989 – 1992 | Liftbek | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
|  |  | X [218] 1992 – 1994 | Liftbek | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
|  |  | X Restaylinq [337] 1994 – 1996 | Liftbek | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
| 62 | **Corsa** (6137) | II (L20) [45] 1982 – 1989 | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 2 | 0 | mismatch |
|  |  | IV (L40) [18] 1990 – 1994 | Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 2 |  |  |
| 63 | **Cressida** (1320) | I (X30, X40) [32] 1977 – 1981 | Sedan, Universal, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 2 | 0 | ok |
|  |  | II (X50, X60) [45] 1980 – 1985 | Sedan, Universal, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 2 |  |  |
|  |  | IV (X80) [18] 1988 – 1996 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 |  |  |
| 64 | **Cresta** (1242) | I (X60) [32] 1980 – 1984 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1 | 0 | ok |
|  |  | II (X70) [45] 1984 – 1988 | Sedan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | III (X80) [17] 1988 – 1990 | Sedan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | III Restaylinq (X80) [281] 1990 – 1992 | Sedan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | IV (X90) [18] 1992 – 1996 | Sedan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | V (X100) [19] 1996 – 1998 | Sedan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 2 |  |  |
|  |  | V Restaylinq (X100) [234] 1998 – 2001 | Sedan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 2 |  |  |
| 65 | **Crown** (638) | I (RS/S10/S20/S30) [32] 1955 – 1962 | Pikap, tək kabin, Sedan, Universal, 3 qapı | Benzin | Arxa | Mexaniki (MT) | 3 | 0 | ok |
|  |  | II (S40) [45] 1962 – 1967 | Pikap, tək kabin, Sedan, Universal, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 3 |  |  |
|  |  | III (S50) [17] 1967 – 1971 | Kupe, Pikap, tək kabin, Sedan, Universal, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 4 |  |  |
|  |  | IV (S60/S70) [18] 1971 – 1974 | Kupe, Sedan, Universal, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 3 |  |  |
|  |  | V (S80/S90) [19] 1974 – 1979 | Kupe, Sedan, Universal, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 3 |  |  |
|  |  | VI (S110) [20] 1979 – 1983 | Kupe, Sedan, Universal, 5 qapı | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 7 |  |  |
|  |  | VII (S120) [22] 1983 – 1987 | Sedan, Universal, 5 qapı | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 6 |  |  |
|  |  | VIII (S130) [24] 1987 – 1999 | Sedan, Universal, 5 qapı | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 5 |  |  |
|  |  | VIII Restaylinq (S130) [25] 1989 – 1991 | Sedan, Universal, 5 qapı | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 5 |  |  |
|  |  | IX (S140) [213] 1991 – 1999 | Sedan, Universal, 5 qapı | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 4 |  |  |
|  |  | VIII Restaylinq 2 (S130) [897] 1991 – 1995 | Sedan, Universal, 5 qapı | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 4 |  |  |
|  |  | IX Restaylinq (S140) [344] 1993 – 1995 | Sedan, Universal, 5 qapı | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 4 |  |  |
|  |  | X (S150) [218] 1995 – 1999 | Sedan, Universal, 5 qapı | Benzin, Dizel, Qaz | Arxa | Avtomat (AT), Mexaniki (MT) | 5 |  |  |
|  |  | XS10 [1873] 1995 – 2018 | Sedan | Benzin, Hibrid, Qaz | Arxa | Avtomat (AT), Mexaniki (MT) | 4 |  |  |
|  |  | X Restaylinq (S150) [337] 1997 – 1999 | Sedan | Benzin, Dizel, Qaz | Arxa | Avtomat (AT), Mexaniki (MT) | 4 |  |  |
|  |  | XI (S170) [219] 1999 – 2007 | Sedan, Universal, 5 qapı | Benzin | Arxa | Avtomat (AT) | 2 |  |  |
|  |  | XI Restaylinq (S170) [9830] 2001 – 2003 | Universal, 5 qapı | Benzin | Arxa | Avtomat (AT) | 1 |  |  |
|  |  | XII (S180) [220] 2003 – 2008 | Sedan, Universal, 5 qapı | Benzin | Arxa, Tam | Avtomat (AT) | 2 |  |  |
|  |  | XII Restaylinq (S180) [8859] 2005 – 2008 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 |  |  |
|  |  | XIII (S200) [221] 2008 – 2012 | Sedan | Benzin, Hibrid | Arxa | Avtomat (AT), Avtomat (Variator) | 2 |  |  |
|  |  | XIII Restaylinq (S200) [2440] 2010 – 2012 | Sedan | Benzin, Hibrid | Arxa | Avtomat (AT), Avtomat (Variator) | 2 |  |  |
|  |  | XIV (S210) [222] 2012 – 2018 | Sedan | Benzin, Hibrid | Arxa | Avtomat (AT), Avtomat (Variator) | 2 |  |  |
|  |  | XIV Restaylinq (S210) [9840] 2015 – 2018 | Sedan | Benzin, Hibrid | Arxa, Tam | Avtomat (AT), Avtomat (Variator) | 2 |  |  |
|  |  | XV (S220) [10695] 2018 – 2022 | Sedan | Benzin, Hibrid | Arxa | Avtomat (AT), Avtomat (Variator) | 2 |  |  |
|  |  | XVI [1875] 2022 – i.z. | Fastbek, Offroader / SUV, 5 qapı, Sedan | Hibrid | Arxa, Tam | Avtomat (AT), Avtomat (Variator) | 4 |  |  |
| 66 | **Crown Kluger** (6138) | I [32] 2021 – 2026 | Offroader / SUV, 5 qapı | Benzin, Hibrid | Tam, Ön | Avtomat (AT), Avtomat (Variator) | 3 | 0 | error |
| 67 | **Crown Majesta** (6139) | I (S140/L44) [32] 1991 – 1995 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 | 0 | ok |
|  |  | II (S150/L52, L54) [45] 1995 – 1999 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 |  |  |
|  |  | III (S170) [17] 1999 – 2004 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 |  |  |
|  |  | IV (S180) [18] 2004 – 2009 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 |  |  |
|  |  | V (S200/N280) [19] 2009 – 2013 | Sedan | Benzin | Tam | Avtomat (AT) | 1 |  |  |
|  |  | VI (S210) [20] 2013 – 2018 | Sedan | Hibrid | Arxa | Avtomat (Variator) | 1 |  |  |
| 68 | **Crown Signia** (6140) | I [32] 2023 – 2026 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (Variator) | 1 | 0 | error |
| 69 | **Curren** (6141) | I [32] 1994 – 1999 | Kupe | Benzin | Ön | Mexaniki (MT) | 1 | 0 | ok |
| 70 | **Cynos** (6142) | I (S140/L44) [32] 1991 – 1995 | Kupe | Benzin | Ön | Mexaniki (MT) | 1 | 0 | ok |
|  |  | II (S150/L52, L54) [45] 1995 – 1999 | Kabriolet, Kupe | Benzin | Ön | Mexaniki (MT) | 2 |  |  |
| 71 | **Duet** (623) | I [32] 1998 – 2004 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 0 | ok |
| 72 | **Echo** (760) | I (P10) [32] 1999 – 2005 | Kupe | Benzin | Ön | Mexaniki (MT) | 1 | 0 | ok |
| 73 | **Esquire** (6143) | I [32] 2014 – 2021 | Minivan | Benzin, Hibrid | Ön | Avtomat (Variator) | 2 | 0 | ok |
|  |  | I Restaylinq (R80) [44] 2017 – 2021 | Minivan | Benzin, Hibrid | Ön | Avtomat (Variator) | 2 |  |  |
| 74 | **Estima** (1185) | II (XA20) [45] 2000 – 2003 | Minivan | Benzin, Hibrid | Tam, Ön | Avtomat (AT), Avtomat (Variator) | 2 | 0 | mismatch |
|  |  | II Restaylinq (XA20) [46] 2003 – 2006 | Minivan | Benzin, Hibrid | Tam, Ön | Avtomat (AT), Avtomat (Variator) | 2 |  |  |
|  |  | III [17] 2006 – 2008 | Minivan | Benzin, Hibrid | Tam, Ön | Avtomat (Variator) | 2 |  |  |
|  |  | III Restaylinq [281] 2008 – 2012 | Minivan | Benzin, Hibrid | Tam, Ön | Avtomat (Variator) | 2 |  |  |
|  |  | III Restaylinq 2 [296] 2012 – 2016 | Minivan | Benzin, Hibrid | Tam, Ön | Avtomat (Variator) | 2 |  |  |
|  |  | III Restaylinq 3 [629] 2016 – 2019 | Minivan | Benzin, Hibrid | Tam, Ön | Avtomat (Variator) | 2 |  |  |
| 75 | **Etios** (6144) | I [32] 2010 – 2016 | Hetçbek, 5 qapı, Sedan | Benzin, Dizel | Ön | Mexaniki (MT) | 4 | 0 | ok |
|  |  | I Restaylinq (ZN6) [44] 2016 – 2021 | Hetçbek, 5 qapı, Sedan | Benzin, Dizel | Ön | Mexaniki (MT) | 4 |  |  |
| 76 | **FJ Cruiser** (505) | I [32] 2006 – 2022 | Offroader / SUV, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 1 | 0 | ok |
| 77 | **Fortuner** (282) | I [32] 2004 – 2008 | Offroader / SUV, 5 qapı | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3 | 0 | ok |
|  |  | I Restaylinq [44] 2008 – 2011 | Offroader / SUV, 5 qapı | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | I Restaylinq 2 [241] 2011 – 2015 | Offroader / SUV, 5 qapı | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | II [45] 2015 – 2020 | Offroader / SUV, 5 qapı | Benzin, Dizel | Arxa, Tam | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | II Restaylinq [46] 2020 – i.z. | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 2 |  |  |
| 78 | **Frontlander** (6145) | I [32] 2021 – i.z. | Offroader / SUV, 5 qapı | Benzin, Hibrid | Ön | Avtomat (Variator) | 2 | 0 | ok |
| 79 | **Funcargo** (2068) | I (P10) [32] 1999 – 2005 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1 | 0 | ok |
| 80 | **Gaia** (6147) | I [32] 1998 – 2004 | Kompakt-Van | Benzin, Dizel | Ön | Avtomat (AT) | 2 | 0 | mismatch |
| 81 | **GR 86** (6146) | I [32] 2021 – i.z. | Kupe | Benzin | Arxa | Mexaniki (MT) | 1 | 0 | ok |
| 82 | **GranAce** (6148) | I [32] 2019 – i.z. | Minivan | Dizel | Arxa | Avtomat (AT) | 1 | 0 | ok |
| 83 | **Grand HiAce** (6149) | I [32] 1999 – 2002 | Minivan | Benzin, Dizel | Arxa, Tam | Avtomat (AT), Mexaniki (MT) | 7 | 0 | error |
| 84 | **Grand Highlander** (6150) | I [32] 2023 – i.z. | Offroader / SUV, 5 qapı | Benzin, Hibrid | Tam, Ön | Avtomat (AT), Avtomat (Variator) | 3 | 0 | ok |
| 85 | **Granvia** (5040) | I [32] 1995 – 2002 | Minivan | Benzin, Dizel | Arxa | Avtomat (AT) | 2 | 0 | mismatch |
|  |  | II [45] 2019 – i.z. | Minivan | Benzin, Dizel | Arxa | Avtomat (AT) | 2 |  |  |
|  |  | XL40 (China Market) [10714] 2021 – i.z. | Minivan | Hibrid | Ön | Avtomat (AT) | 1 |  |  |
| 86 | **GT 86** (2188) | I (ZN6) [32] 2012 – 2016 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1 | 0 | ok |
|  |  | I Restaylinq (ZN6) [44] 2016 – 2021 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1 |  |  |
| 87 | **Harrier** (626) | I (XU10) [32] 1997 – 2000 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1 | 0 | ok |
|  |  | I Restaylinq (XU10) [44] 2000 – 2003 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1 |  |  |
|  |  | II (XU30) [45] 2003 – 2013 | Offroader / SUV, 5 qapı | Benzin, Hibrid | Tam, Ön | Avtomat (AT), Avtomat (Variator) | 2 |  |  |
|  |  | III (XU60) [17] 2013 – 2017 | Offroader / SUV, 5 qapı | Benzin, Hibrid | Tam, Ön | Avtomat (Variator) | 2 |  |  |
|  |  | III Restaylinq (XU60) [281] 2017 – 2020 | Offroader / SUV, 5 qapı | Benzin, Hibrid | Tam, Ön | Avtomat (Variator) | 2 |  |  |
|  |  | IV (XU80) [18] 2020 – i.z. | Offroader / SUV, 5 qapı | Benzin, Hibrid | Ön | Avtomat (Variator) | 2 |  |  |
| 88 | **HiAce** (877) | H50, H60, H70 [2445] 1982 – 1989 | Furqon, Minivan | Benzin, Dizel | Arxa | Mexaniki (MT) | 4 | 0 | mismatch |
|  |  | H100 [2441] 1989 – 2004 | Furqon, Minivan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 6 |  |  |
|  |  | XH10 [9471] 1995 – 2006 | Furqon, Minivan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 5 |  |  |
|  |  | H200 [2442] 2004 – 2010 | Furqon, Minivan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 6 |  |  |
|  |  | XH10 Restaylinq [9472] 2006 – 2012 | Furqon, Minivan | Dizel | Arxa | Mexaniki (MT) | 2 |  |  |
|  |  | H200 Restaylinq [2443] 2010 – i.z. | Furqon, Minivan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 5 |  |  |
|  |  | H300 [2444] 2019 – i.z. | Furqon, Minivan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 6 |  |  |
| 89 | **HiAce Regius** (6151) | I [32] 1997 – 1999 | Minivan | Benzin, Dizel | Arxa | Avtomat (AT) | 2 | 0 | ok |
| 90 | **Highlander** (766) | I (U20) [32] 2001 – 2003 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1 | 2/2/0 | mismatch |
|  |  | I Restaylinq (U20) [44] 2003 – 2007 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1 |  |  |
|  |  | II Restaylinq (R70/U40) [46] 2010 – 2013 | Offroader / SUV, 5 qapı | Benzin, Hibrid | Tam, Ön | Avtomat (AT), Avtomat (Variator) | 2 |  |  |
|  |  | III (U50) [17] 2013 – 2016 | Offroader / SUV, 5 qapı | Benzin, Hibrid | Tam, Ön | Avtomat (AT), Avtomat (Variator) | 2 |  |  |
|  |  | III Restaylinq (U50) [281] 2016 – 2021 | Offroader / SUV, 5 qapı | Benzin, Hibrid | Tam, Ön | Avtomat (AT), Avtomat (Variator) | 2 |  |  |
|  |  | IV (U70) [18] 2019 – i.z. | Offroader / SUV, 5 qapı | Benzin, Hibrid | Tam, Ön | Avtomat (AT), Avtomat (Variator) | 2 |  |  |
| 91 | **Hilux** (277) | I [32] 1968 – 1972 | Pikap, tək kabin | Benzin | Arxa | Mexaniki (MT) | 1 | 0 | ok |
|  |  | II [45] 1972 – 1978 | Pikap, tək kabin | Benzin | Arxa | Mexaniki (MT) | 1 |  |  |
|  |  | III [17] 1978 – 1983 | Pikap, ikiqat kabin, Pikap, tək kabin | Benzin, Dizel | Arxa | Mexaniki (MT) | 4 |  |  |
|  |  | IV (T150) [18] 1983 – 1988 | Pikap, ikiqat kabin, Pikap, tək kabin | Benzin, Dizel | Arxa, Tam | Avtomat (AT), Mexaniki (MT) | 5 |  |  |
|  |  | V [19] 1988 – 1997 | Pikap, bir yarım kabin, Pikap, ikiqat kabin, Pikap, tək kabin | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 9 |  |  |
|  |  | V Restaylinq [234] 1991 – 1997 | Pikap, bir yarım kabin, Pikap, ikiqat kabin, Pikap, tək kabin | Benzin, Dizel | Arxa, Tam | Mexaniki (MT) | 6 |  |  |
|  |  | VI [20] 1997 – 2001 | Pikap, bir yarım kabin, Pikap, ikiqat kabin, Pikap, tək kabin | Benzin, Dizel | Arxa, Tam | Avtomat (AT), Mexaniki (MT) | 9 |  |  |
|  |  | VI Restaylinq [21] 2001 – 2005 | Pikap, bir yarım kabin, Pikap, ikiqat kabin, Pikap, tək kabin | Benzin, Dizel | Arxa, Tam | Avtomat (AT), Mexaniki (MT) | 9 |  |  |
|  |  | VII [22] 2004 – 2015 | Pikap, bir yarım kabin, Pikap, ikiqat kabin, Pikap, tək kabin | Benzin, Dizel | Arxa, Tam | Avtomat (AT), Mexaniki (MT) | 5 |  |  |
|  |  | VII Restaylinq [23] 2008 – 2015 | Pikap, ikiqat kabin | Benzin, Dizel | Arxa, Tam | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | VII Restaylinq 2 [894] 2011 – 2015 | Pikap, ikiqat kabin | Benzin, Dizel | Arxa, Tam | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | VIII [24] 2015 – 2020 | Pikap, bir yarım kabin, Pikap, ikiqat kabin, Pikap, tək kabin | Benzin, Dizel | Arxa, Tam | Avtomat (AT), Mexaniki (MT) | 8 |  |  |
|  |  | VIII Restaylinq [25] 2017 – 2020 | Pikap, bir yarım kabin, Pikap, ikiqat kabin, Pikap, tək kabin | Benzin, Dizel | Arxa, Tam | Avtomat (AT), Mexaniki (MT) | 7 |  |  |
|  |  | VIII Restaylinq 2 [897] 2020 – i.z. | Pikap, ikiqat kabin, Pikap, tək kabin | Benzin, Dizel | Arxa, Tam | Avtomat (AT), Mexaniki (MT) | 6 |  |  |
| 92 | **Hilux Surf** (6152) | I [32] 1984 – 1989 | Offroader / SUV, 3 qapı | Benzin, Dizel | Tam | Mexaniki (MT) | 2 | 0 | ok |
|  |  | II (T180) [45] 1989 – 1993 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 6 |  |  |
|  |  | II Restaylinq [46] 1993 – 1995 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 6 |  |  |
|  |  | III [17] 1995 – 1998 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | III Restaylinq [281] 1998 – 2002 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | IV [18] 2002 – 2009 | Offroader / SUV, 5 qapı | Benzin, Dizel | Arxa, Tam | Avtomat (AT) | 2 |  |  |
| 93 | **Innova** (1076) | I [32] 2004 – 2015 | Kompakt-Van | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3 | 0 | ok |
|  |  | II [45] 2015 – i.z. | Kompakt-Van | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
| 94 | **Ipsum** (3481) | I (M10) [32] 1995 – 2001 | Kompakt-Van | Benzin, Dizel | Ön | Avtomat (AT) | 2 | 0 | mismatch |
|  |  | II (M20) [45] 2001 – 2003 | Kompakt-Van | Benzin | Ön | Avtomat (AT) | 1 |  |  |
|  |  | II Restaylinq (M20) [46] 2003 – 2009 | Kompakt-Van | Benzin | Ön | Avtomat (AT) | 1 |  |  |
| 95 | **IQ** (1113) | I [32] 2008 – 2011 | Hetçbek, 3 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 0 | ok |
| 96 | **ISis** (6153) | I [32] 2004 – 2009 | Kompakt-Van | Benzin | Ön | Avtomat (AT) | 1 | 0 | ok |
|  |  | I Restaylinq [44] 2009 – 2017 | Kompakt-Van | Benzin | Tam | Avtomat (Variator) | 1 |  |  |
| 97 | **Ist** (6154) | I [32] 2001 – 2005 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (AT) | 1 | 0 | ok |
|  |  | I Restaylinq [44] 2005 – 2007 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (AT) | 1 |  |  |
|  |  | II [45] 2007 – 2016 | Hetçbek, 5 qapı | Benzin | Tam | Avtomat (Variator) | 1 |  |  |
| 98 | **Izoa** (4652) | I [32] 2018 – 2020 | Offroader / SUV, 5 qapı | Benzin, Elektro | Ön | Avtomat (Reduktor), Avtomat (Variator) | 2 | 0 | ok |
|  |  | I Restaylinq [44] 2021 – i.z. | Offroader / SUV, 5 qapı | Elektro, Hibrid | Ön | Avtomat (Reduktor), Avtomat (Variator) | 2 |  |  |
| 99 | **JPN TAXI** (6155) | I [32] 2017 – i.z. | Minivan | Hibrid | Ön | Avtomat (Variator) | 1 | 0 | ok |
| 100 | **Kluger** (1417) | I (XU20) [32] 2000 – 2003 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1 | 0 | mismatch |
|  |  | II (R70/XU40) [45] 2007 – 2010 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1 |  |  |
| 101 | **Kluger V** (6156) | I Restaylinq [44] 2003 – 2007 | Offroader / SUV, 5 qapı | Benzin, Hibrid | Tam, Ön | Avtomat (AT), Avtomat (Variator) | 5 | 0 | mismatch |
|  |  | I [32] 2000 – 2003 | Offroader / SUV, 5 qapı | Benzin | Tam, Ön | Avtomat (AT) | 4 |  |  |
| 102 | **Land Cruiser** (278) | BJ [898] 1951 – 1954 | Offroader / SUV, açıq | Benzin | Tam | Mexaniki (MT) | 1 | 1/1/0 | error |
|  |  | J20 [902] 1955 – 1960 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı, Offroader / SUV, açıq, Pikap, tək kabin | Benzin, Dizel | Tam | Mexaniki (MT) | 4 |  |  |
|  |  | 40 Series [907] 1960 – 1984 | Offroader / SUV, 3 qapı | Benzin, Dizel | Arxa, Tam | Mexaniki (MT) | 2 |  |  |
|  |  | 60 Series [910] 1980 – 1990 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | 70 Series [914] 1984 – 2007 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı, Pikap, tək kabin | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 8 |  |  |
|  |  | 60 Series Restaylinq [908] 1987 – 1992 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | 80 Series [916] 1989 – 1994 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | 70 Series Restaylinq [911] 1990 – 1999 | Offroader / SUV, 5 qapı, Offroader / SUV, açıq, Pikap, tək kabin | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 6 |  |  |
|  |  | 80 Series Restaylinq [915] 1995 – 1997 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | 100 Series [901] 1998 – 2002 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | 70 Series Restaylinq 2 [912] 1999 – 2007 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı, Offroader / SUV, açıq | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 7 |  |  |
|  |  | 100 Series Restaylinq [899] 2002 – 2005 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | 100 Series Restaylinq 2 [900] 2005 – 2007 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | 200 Series [905] 2007 – 2012 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | 70 Series Restaylinq 3 [913] 2007 – i.z. | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı, Pikap, ikiqat kabin, Pikap, tək kabin | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 11 |  |  |
|  |  | 200 Series Restaylinq [903] 2012 – 2015 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | 200 Series Restaylinq 2 [904] 2015 – 2021 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT) | 2 |  |  |
|  |  | 300 Series [906] 2021 – i.z. | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT) | 2 |  |  |
|  |  | 70 Series Restaylinq 4 [9288] 2023 – i.z. | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı, Pikap, ikiqat kabin, Pikap, tək kabin | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 8 |  |  |
| 103 | **Land Cruiser Cygnus** (6157) | I [32] 1998 – 2002 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1 | 0 | ok |
|  |  | I Restaylinq [44] 2002 – 2005 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1 |  |  |
|  |  | I Restaylinq 2 [241] 2005 – 2007 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1 |  |  |
| 104 | **Land Cruiser Prado** (6158) | 70 Series [914] 1987 – 1996 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 4 | 1/1/0 | mismatch |
|  |  | 70 Series Restaylinq [6383] 1993 – 1996 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 4 |  |  |
|  |  | 90 Series [6384] 1996 – 1999 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 6 |  |  |
|  |  | 90 Series Restaylinq [6385] 1999 – 2002 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 6 |  |  |
|  |  | 120 Series [6376] 2002 – 2007 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 6 |  |  |
|  |  | 120 Series Restaylinq [6377] 2007 – 2009 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 5 |  |  |
|  |  | 150 Series [6378] 2009 – 2013 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 6 |  |  |
|  |  | 150 Series Restaylinq [10707] 2013 – 2017 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 5 |  |  |
|  |  | 150 Series Restaylinq 2 [6380] 2017 – 2020 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | 150 Series Restaylinq 3 [6381] 2020 – 2024 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT) | 2 |  |  |
|  |  | 250 Series [9747] 2023 – i.z. | Offroader / SUV, 5 qapı | Benzin, Dizel, Hibrid | Tam | Avtomat (AT) | 3 |  |  |
| 105 | **Levin** (6159) | nəsil yoxdur (shard-da model yoxdur); specs: 3 variant | | | | | 0 | 0 | ok |
| 106 | **Lite Ace** (6160) | II [45] 1979 – 1985 | Furqon, Minivan | Benzin | Arxa | Mexaniki (MT) | 2 | 0 | mismatch |
|  |  | III [17] 1985 – 1992 | Furqon, Minivan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 6 |  |  |
|  |  | IV (X90) [18] 1992 – 1996 | Furqon, Minivan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 6 |  |  |
|  |  | V [19] 1996 – 2007 | Kompakt-Van | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | VI [20] 2008 – 2020 | Minivan | Benzin | Arxa | Mexaniki (MT) | 1 |  |  |
| 107 | **Lite Ace Noah** (6161) | I [32] 1996 – 1998 | Minivan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3 | 0 | ok |
|  |  | I Restaylinq [44] 1998 – 2001 | Minivan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 2 |  |  |
| 108 | **Marino** (3362) | I [32] 1992 – 1998 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 0 | ok |
| 109 | **Mark II** (525) | I (T60) [32] 1968 – 1978 | Universal, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 1 | 0 | error |
|  |  | II (X10) [45] 1972 – 1976 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1 |  |  |
|  |  | III (X30, X40) [17] 1976 – 1980 | Kupe, Sedan | Benzin, Dizel | Arxa | Mexaniki (MT) | 3 |  |  |
|  |  | IV (X60) [18] 1980 – 1984 | Sedan, Universal, 5 qapı | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 4 |  |  |
|  |  | V (X70) [19] 1984 – 1997 | Sedan, Universal, 5 qapı | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 5 |  |  |
|  |  | VI (X80) [20] 1988 – 1996 | Sedan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | VII (X90) [22] 1992 – 1996 | Sedan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | VIII (X100) [24] 1996 – 2002 | Sedan, Universal, 5 qapı | Benzin, Dizel | Arxa, Ön | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | IX (X110) [213] 2000 – 2007 | Sedan, Universal, 5 qapı | Benzin | Arxa | Avtomat (AT) | 2 |  |  |
| 110 | **Mark X** (6163) | I [32] 2004 – 2006 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 | 0 | error |
|  |  | I Restaylinq [44] 2006 – 2009 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 |  |  |
|  |  | II [45] 2009 – 2012 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 |  |  |
|  |  | II Restaylinq [46] 2012 – 2019 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 |  |  |
|  |  | II Restaylinq 2 [449] 2016 – 2019 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 |  |  |
| 111 | **Mark X ZiO** (6164) | I [32] 2007 – 2013 | Kompakt-Van | Benzin | Ön | Avtomat (Variator) | 1 | 0 | error |
| 112 | **Master Ace** (2870) | I [32] 1982 – 1991 | Minivan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3 | 0 | error |
| 113 | **Master Ace Surf** (6165) | I Restaylinq 2 [241] 1988 – 1991 | Minivan | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 3 | 0 | error |
| 114 | **Matrix** (720) | I (E130) [32] 2002 – 2008 | Hetçbek, 5 qapı | Benzin | Tam | Mexaniki (MT) | 1 | 0 | error |
|  |  | II (E140) [45] 2008 – 2014 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
| 115 | **Mega Cruiser** (6166) | I (M10) [32] 1995 – 2001 | Offroader / SUV, 5 qapı | Dizel | Tam | Avtomat (AT) | 1 | 0 | error |
| 116 | **Mirai** (6167) | I [32] 2015 – 2020 | Sedan | Elektro | Ön | Avtomat (Reduktor) | 1 | 0 | error |
| 117 | **Model F** (6168) | I [32] 1982 – 1992 | Minivan | Benzin | Arxa | Mexaniki (MT) | 1 | 0 | error |
| 118 | **MR-S** (6162) | I [32] 1999 – 2002 | Rodster | Benzin | Arxa | Mexaniki (MT) | 1 | 0 | error |
|  |  | I Restaylinq [44] 2002 – 2007 | Rodster | Benzin | Arxa | Mexaniki (MT) | 1 |  |  |
| 119 | **MR2** (619) | I (W10) [32] 1984 – 1990 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1 | 0 | error |
|  |  | II (W20) [45] 1989 – 2000 | Kupe, Tarqa | Benzin | Arxa | Mexaniki (MT) | 2 |  |  |
|  |  | III (W30) [17] 1999 – 2007 | Rodster | Benzin | Arxa | Mexaniki (MT) | 1 |  |  |
| 120 | **Nadia** (6169) | I [32] 1998 – 2003 | Kompakt-Van | Benzin | Ön | Avtomat (AT) | 1 | 0 | error |
| 121 | **Noah** (2113) | I (R60) [32] 2001 – 2007 | Minivan | Benzin | Ön | Avtomat (AT) | 1 | 0 | error |
|  |  | II (R70/XK50) [45] 2007 – 2013 | Minivan | Benzin | Tam | Avtomat (Variator) | 1 |  |  |
|  |  | III Restaylinq (R80) [281] 2017 – 2021 | Minivan | Benzin, Hibrid | Ön | Avtomat (Variator) | 2 |  |  |
|  |  | IV [18] 2022 – i.z. | Minivan | Benzin, Hibrid | Ön | Avtomat (Variator) | 3 |  |  |
| 122 | **Opa** (6170) | I Restaylinq [44] 2002 – 2005 | Universal, 5 qapı | Benzin | Tam | Avtomat (AT) | 1 | 0 | error |
| 123 | **Origin** (6171) | I [32] 1999 – 2001 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 | 0 | error |
| 124 | **Paseo** (6172) | I (XV10/L40) [32] 1991 – 1996 | Kupe | Benzin | Ön | Mexaniki (MT) | 1 | 0 | error |
|  |  | II (XV20/L50) [45] 1996 – 1999 | Kabriolet, Kupe | Benzin | Ön | Mexaniki (MT) | 2 |  |  |
| 125 | **Passo** (6173) | I (C10) [32] 2004 – 2010 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (AT) | 1 | 0 | error |
|  |  | II (C30) [45] 2010 – 2016 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1 |  |  |
|  |  | III [17] 2016 – 2018 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1 |  |  |
|  |  | III Restaylinq [281] 2018 – 2023 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1 |  |  |
| 126 | **Passo Sette** (6174) | I [32] 2008 – 2012 | Kompakt-Van | Benzin | Ön | Avtomat (AT) | 1 | 0 | error |
| 127 | **Picnic** (6175) | I [32] 1996 – 2001 | Minivan | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 0 | error |
|  |  | II Restaylinq (M20) [46] 2003 – 2009 | Minivan | Benzin | Ön | Avtomat (AT) | 1 |  |  |
| 128 | **Pixis Epoch** (6176) | I [32] 2012 – 2017 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1 | 0 | error |
|  |  | II [45] 2017 – i.z. | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1 |  |  |
| 129 | **Pixis Joy** (6177) | I (ZVW52L) [32] 2016 – 2023 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1 | 0 | error |
| 130 | **Pixis Mega** (6178) | I [32] 2015 – 2022 | Mikrovan | Benzin | Ön | Avtomat (Variator) | 1 | 0 | error |
| 131 | **Pixis Space** (6179) | I [32] 2011 – 2017 | Mikrovan | Benzin | Tam, Ön | Avtomat (Variator) | 4 | 0 | error |
| 132 | **Pixis Van** (6180) | I [32] 2011 – 2017 | Mikrovan | Benzin | Arxa | Mexaniki (MT) | 1 | 0 | error |
|  |  | I Restaylinq (R80) [44] 2017 – 2021 | Mikrovan | Benzin | Arxa | Mexaniki (MT) | 1 |  |  |
|  |  | II [45] 2021 – i.z. | Minivan | Benzin | Arxa | Mexaniki (MT) | 1 |  |  |
| 133 | **Platz** (6181) | I (P10) [32] 1999 – 2005 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 0 | error |
| 134 | **Porte** (6182) | I [32] 2004 – 2012 | Kompakt-Van | Benzin | Ön | Avtomat (AT) | 1 | 0 | error |
|  |  | II [45] 2012 – 2020 | Kompakt-Van | Benzin | Ön | Avtomat (Variator) | 1 |  |  |
| 135 | **Premio** (5111) | I (T24) [32] 2001 – 2004 | Sedan | Benzin | Ön | Avtomat (AT) | 1 | 0 | error |
|  |  | I Restaylinq (T24) [44] 2004 – 2007 | Sedan | Benzin | Ön | Avtomat (AT) | 1 |  |  |
| 136 | **Previa** (500) | I (XR10, XR20) [32] 1990 – 2000 | Minivan | Benzin | Arxa | Mexaniki (MT) | 1 | 1/1/0 | error |
|  |  | II (XR30, XR40) [45] 2000 – 2006 | Minivan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | III (XR50) [17] 2006 – 2019 | Minivan | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
| 137 | **Prius** (946) | II (XW20) [45] 2003 – 2005 | Liftbek | Hibrid | Ön | Avtomat (Variator) | 1 | 7/4/3 | error |
|  |  | II Restaylinq (XW20) [46] 2005 – 2011 | Liftbek | Hibrid | Ön | Avtomat (Variator) | 1 |  |  |
|  |  | III (XW30) [17] 2009 – 2011 | Liftbek | Hibrid | Ön | Avtomat (Variator) | 1 |  |  |
|  |  | III Restaylinq (XW30) [281] 2011 – 2015 | Liftbek | Hibrid | Ön | Avtomat (Variator) | 1 |  |  |
|  |  | IV (XW50) [18] 2015 – 2023 | Liftbek | Hibrid | Ön | Avtomat (Variator) | 1 |  |  |
|  |  | IV Restaylinq (XW50) [232] 2019 – 2022 | Liftbek | Hibrid | Ön | Avtomat (Variator) | 1 |  |  |
|  |  | V [19] 2022 – i.z. | Liftbek | Hibrid | Ön | Avtomat (Variator) | 1 |  |  |
| 138 | **Prius Alpha** (6183) | I Restaylinq (ZVW40/41) [44] 2014 – 2021 | Minivan | Hibrid | Ön | Avtomat (Variator) | 1 | 0 | error |
| 139 | **Prius C** (3537) | I (NHP10) [32] 2011 – 2015 | Hetçbek, 5 qapı | Hibrid | Ön | Avtomat (Variator) | 1 | 0 | error |
|  |  | I Restaylinq [44] 2015 – 2021 | Hetçbek, 5 qapı | Hibrid | Ön | Avtomat (Variator) | 1 |  |  |
| 140 | **Prius PHV** (6184) | III [17] 2012 – 2016 | Liftbek | Plug-in Hibrid | Ön | Avtomat (Variator) | 1 | 0 | error |
|  |  | IV [18] 2017 – 2023 | Liftbek | Plug-in Hibrid | Ön | Avtomat (Variator) | 1 |  |  |
| 141 | **Prius Plus** (6185) | I (ZVW40/41) [32] 2011 – 2014 | Minivan | Hibrid | Ön | Avtomat (Variator) | 1 | 0 | error |
| 142 | **Prius Prime** (3910) | I (ZVW52L) [32] 2016 – 2023 | Liftbek | Plug-in Hibrid | Ön | Avtomat (Variator) | 1 | 0 | error |
|  |  | V (MXWH61) [19] 2022 – 2024 | Liftbek | Plug-in Hibrid | Ön | Avtomat (Variator) | 1 |  |  |
| 143 | **Prius V** (3501) | I (ZVW40/41) [32] 2011 – 2014 | Universal, 5 qapı | Hibrid | Ön | Avtomat (Variator) | 1 | 0 | error |
|  |  | I Restaylinq (ZVW40/41) [44] 2014 – 2021 | Universal, 5 qapı | Hibrid | Ön | Avtomat (Variator) | 1 |  |  |
| 144 | **Proace** (4571) | I [32] 2013 – 2016 | Minivan | Dizel | Ön | Mexaniki (MT) | 1 | 0 | error |
|  |  | II [45] 2016 – 2024 | Minivan | Dizel | Ön | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 3 |  |  |
| 145 | **Proace City** (8188) | I [32] 2019 – 2024 | Furqon, Minivan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 6 | 0 | error |
|  |  | I Restaylinq [44] 2024 – i.z. | Furqon, Kompakt-Van | Benzin, Dizel, Elektro | Ön | Avtomat (AT), Avtomat (Reduktor), Mexaniki (MT) | 7 |  |  |
| 146 | **Probox** (5229) | I [32] 2002 – 2014 | Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 2 | 0 | error |
|  |  | I Restaylinq [44] 2014 – i.z. | Universal, 5 qapı | Benzin, Hibrid | Ön | Avtomat (Variator) | 2 |  |  |
| 147 | **Progres** (6186) | I [32] 1998 – 2001 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 | 0 | error |
|  |  | I Restaylinq [44] 2001 – 2007 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 |  |  |
| 148 | **Pronard** (6187) | I [32] 2000 – 2004 | Sedan | Benzin | Ön | Avtomat (AT) | 1 | 0 | error |
| 149 | **Publica** (6188) | I (P10) [32] 1961 – 1966 | Kupe | Benzin | Ön | Mexaniki (MT) | 1 | 0 | error |
|  |  | II (P20) [45] 1966 – 1969 | Kupe | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
|  |  | III (P30) [17] 1969 – 1978 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
| 150 | **Ractis** (4125) | I [32] 2005 – 2010 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1 | 0 | error |
| 151 | **Raize** (4268) | I [32] 2019 – i.z. | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1 | 0 | error |
| 152 | **Raum** (6189) | I [32] 1997 – 2003 | Kompakt-Van | Benzin | Tam | Avtomat (AT) | 1 | 0 | error |
|  |  | II [45] 2003 – 2011 | Kompakt-Van | Benzin | Tam | Avtomat (AT) | 1 |  |  |
| 153 | **RAV4** (279) | I (XA10) [32] 1994 – 2000 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı, Offroader / SUV, açıq | Benzin | Tam, Ön | Mexaniki (MT) | 3 | 0 | error |
|  |  | I Restaylinq (XA10) [44] 1997 – 2000 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı, Offroader / SUV, açıq | Benzin | Tam | Mexaniki (MT) | 3 |  |  |
|  |  | II (XA20) [45] 2000 – 2003 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (AT), Mexaniki (MT) | 6 |  |  |
|  |  | II Restaylinq (XA20) [46] 2003 – 2006 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (AT), Mexaniki (MT) | 6 |  |  |
|  |  | III (XA30) [17] 2005 – 2016 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | III Restaylinq (XA30) [281] 2010 – 2014 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | III Restaylinq 2 (XA30) [296] 2010 – 2014 | Offroader / SUV, 5 qapı | Benzin, Dizel, Elektro | Tam, Ön | Avtomat (AT), Avtomat (Reduktor), Mexaniki (MT) | 4 |  |  |
|  |  | IV (CA40) [18] 2012 – 2015 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | IV Restaylinq (CA40) [232] 2015 – 2019 | Offroader / SUV, 5 qapı | Benzin, Dizel, Hibrid | Tam, Ön | Avtomat (AT), Avtomat (Variator), Mexaniki (MT) | 4 |  |  |
|  |  | V (XA50) [19] 2018 – i.z. | Offroader / SUV, 5 qapı | Benzin, Hibrid, Plug-in Hibrid | Tam, Ön | Avtomat (Variator), Mexaniki (MT) | 3 |  |  |
|  |  | VI (XA60) [20] 2025 – i.z. | Offroader / SUV, 5 qapı | Hibrid, Plug-in Hibrid | Tam, Ön | Avtomat (Variator) | 2 |  |  |
| 154 | **Regius** (6190) | I [32] 1997 – 2002 | Minivan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3 | 0 | error |
| 155 | **RegiusAce** (6191) | I (H100) [32] 1999 – 2004 | Minivan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3 | 0 | error |
|  |  | II (H200) [45] 2004 – 2007 | Minivan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | II Restaylinq (H200) [46] 2007 – 2010 | Minivan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | II Restaylinq 2 (H200) [449] 2010 – 2013 | Minivan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | II Restaylinq 3 (H200) [8188] 2013 – 2020 | Minivan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 2 |  |  |
| 156 | **Roomy** (6192) | I Restaylinq [44] 2020 – i.z. | Mikrovan | Benzin | Ön | Avtomat (Variator) | 1 | 0 | error |
| 157 | **Rush** (3400) | I [32] 2006 – 2016 | Offroader / SUV, 5 qapı | Benzin | Tam | Mexaniki (MT) | 1 | 0 | error |
|  |  | II [45] 2017 – i.z. | Offroader / SUV, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 1 |  |  |
| 158 | **Sai** (6195) | I [32] 2009 – 2017 | Sedan | Hibrid | Ön | Avtomat (Variator) | 1 | 0 | error |
| 159 | **Scepter** (6196) | I [32] 1992 – 1996 | Kupe, Sedan, Universal, 5 qapı | Benzin | Ön | Avtomat (AT) | 3 | 0 | error |
| 160 | **SD** (6193) | I [32] 1949 – 1952 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1 | 0 | error |
| 161 | **Sequoia** (536) | I [32] 2000 – 2004 | Offroader / SUV, 5 qapı | Benzin | Arxa | Avtomat (AT) | 1 | 0 | error |
|  |  | I Restaylinq (T24) [44] 2004 – 2007 | Offroader / SUV, 5 qapı | Benzin | Arxa | Avtomat (AT) | 1 |  |  |
|  |  | II [45] 2008 – 2017 | Offroader / SUV, 5 qapı | Benzin | Arxa | Avtomat (AT) | 1 |  |  |
|  |  | II Restaylinq [46] 2017 – 2022 | Offroader / SUV, 5 qapı | Benzin | Arxa | Avtomat (AT) | 1 |  |  |
| 162 | **Sera** (6197) | I [32] 1990 – 1994 | Kupe | Benzin | Ön | Mexaniki (MT) | 1 | 0 | error |
| 163 | **SF** (6194) | I [32] 1951 – 1953 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1 | 0 | error |
| 164 | **Sienna** (1726) | I [32] 1997 – 2003 | Minivan | Benzin | Ön | Avtomat (AT) | 1 | 0 | error |
|  |  | II (XW20) [45] 2003 – 2005 | Minivan | Benzin | Ön | Avtomat (AT) | 1 |  |  |
|  |  | II Restaylinq [46] 2005 – 2010 | Minivan | Benzin | Ön | Avtomat (AT) | 1 |  |  |
|  |  | III [17] 2010 – 2020 | Minivan | Benzin | Ön | Avtomat (AT) | 1 |  |  |
|  |  | III Restaylinq (XP130) [281] 2014 – 2017 | Minivan | Benzin | Ön | Avtomat (AT) | 1 |  |  |
|  |  | III Restaylinq 2 (XP130) [296] 2017 – 2020 | Minivan | Benzin | Arxa | Avtomat (AT) | 1 |  |  |
|  |  | IV (XU80) [18] 2020 – i.z. | Minivan | Hibrid | Ön | Avtomat (Variator) | 1 |  |  |
| 165 | **Sienta** (4974) | I [32] 2003 – 2006 | Kompakt-Van | Benzin | Tam | Avtomat (AT) | 1 | 0 | error |
|  |  | I Restaylinq [44] 2006 – 2010 | Kompakt-Van | Benzin | Tam | Avtomat (AT) | 1 |  |  |
|  |  | I Restaylinq 2 [241] 2011 – 2015 | Kompakt-Van | Benzin | Tam | Avtomat (AT) | 1 |  |  |
|  |  | II [45] 2015 – 2018 | Kompakt-Van | Benzin, Hibrid | Tam, Ön | Avtomat (Variator) | 2 |  |  |
|  |  | II Restaylinq (XP170) [46] 2018 – 2022 | Kompakt-Van | Benzin, Hibrid | Tam, Ön | Avtomat (Variator) | 2 |  |  |
|  |  | III (YM) [17] 2022 – i.z. | Minivan | Benzin, Hibrid | Ön | Avtomat (Variator) | 2 |  |  |
| 166 | **Soarer** (1181) | I [32] 1981 – 1985 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1 | 0 | error |
|  |  | II (V20/Z20) [45] 1986 – 1991 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1 |  |  |
|  |  | III (Z30) [17] 1991 – 1996 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1 |  |  |
|  |  | III Restaylinq (Z30) [281] 1996 – 2001 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1 |  |  |
|  |  | IV (Z40) [18] 2001 – 2005 | Kabriolet | Benzin | Arxa | Avtomat (AT) | 1 |  |  |
| 167 | **Solara** (537) | I [32] 1998 – 2001 | Kabriolet, Kupe | Benzin | Ön | Avtomat (AT), Mexaniki (MT) | 2 | 0 | error |
|  |  | I Restaylinq [44] 2001 – 2003 | Kabriolet, Kupe | Benzin | Ön | Avtomat (AT), Mexaniki (MT) | 2 |  |  |
|  |  | II [45] 2003 – 2006 | Kabriolet, Kupe | Benzin | Ön | Avtomat (AT), Mexaniki (MT) | 2 |  |  |
|  |  | II Restaylinq [46] 2006 – 2009 | Kabriolet, Kupe | Benzin | Ön | Avtomat (AT), Mexaniki (MT) | 2 |  |  |
| 168 | **Soluna** (6198) | I [32] 1996 – 2003 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 0 | error |
| 169 | **Spade** (6199) | I [32] 2012 – 2020 | Kompakt-Van | Benzin | Ön | Avtomat (Variator) | 1 | 0 | error |
| 170 | **Sparky** (6200) | I (XU20) [32] 2000 – 2003 | Mikrovan | Benzin | Arxa | Mexaniki (MT) | 1 | 0 | error |
| 171 | **Sports 800** (6201) | I [32] 1965 – 1969 | Tarqa | Benzin | Arxa | Mexaniki (MT) | 1 | 0 | error |
| 172 | **Sprinter** (1224) | IV (E70) [18] 1979 – 1983 | Sedan | Benzin, Dizel | Arxa | Mexaniki (MT) | 2 | 0 | error |
|  |  | V (E80) [19] 1983 – 1987 | Hetçbek, 5 qapı, Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 6 |  |  |
|  |  | VI (E90) [20] 1987 – 1991 | Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 6 |  |  |
|  |  | VII (E100) [22] 1991 – 2002 | Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 6 |  |  |
| 173 | **Sprinter Carib** (6202) | I [32] 1982 – 1988 | Universal, 5 qapı | Benzin | Tam | Mexaniki (MT) | 1 | 0 | error |
|  |  | II [45] 1988 – 1995 | Universal, 5 qapı | Benzin | Tam | Mexaniki (MT) | 1 |  |  |
|  |  | III (N180) [17] 1995 – 2002 | Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
| 174 | **Sprinter Marino** (6203) | nəsil yoxdur (shard-da model yoxdur) | | | | | 0 | 0 | ok |
| 175 | **Sprinter Trueno** (6204) | IV (AE85/AE86) [18] 1983 – 1987 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1 | 0 | error |
|  |  | V (AE91/AE92) [19] 1987 – 1991 | Kupe | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
| 176 | **Starlet** (1044) | II (P60) [45] 1978 – 1984 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 2 | 0 | error |
|  |  | III (P70) [17] 1985 – 1989 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 2 |  |  |
|  |  | IV (P80) [18] 1989 – 1998 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 6 |  |  |
|  |  | V (P90) [19] 1995 – 1999 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 6 |  |  |
| 177 | **Starlet Cross** (8229) | I [32] 2024 – 2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT), Mexaniki (MT) | 2 | 0 | error |
| 178 | **Succeed** (6205) | I Restaylinq [44] 2014 – 2020 | Universal, 5 qapı | Benzin | Tam | Avtomat (Variator) | 1 | 0 | error |
| 179 | **Supra** (575) | III (A70) [17] 1986 – 1993 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1 | 0 | error |
|  |  | III Restaylinq (A70) [281] 1988 – 1993 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1 |  |  |
|  |  | IV (A80) [18] 1993 – 1996 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1 |  |  |
|  |  | IV Restaylinq (A80) [232] 1996 – 2002 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1 |  |  |
|  |  | V (A90) [19] 2019 – i.z. | Kupe | Benzin | Arxa | Avtomat (AT) | 1 |  |  |
| 180 | **Surf** (690) | nəsil yoxdur (shard-da model yoxdur) | | | | | 0 | 0 | ok |
| 181 | **Tacoma** (942) | I [32] 1995 – 2000 | Pikap, bir yarım kabin, Pikap, tək kabin | Benzin | Arxa | Mexaniki (MT) | 2 | 0 | error |
|  |  | I Restaylinq [44] 2000 – 2004 | Pikap, bir yarım kabin, Pikap, ikiqat kabin, Pikap, tək kabin | Benzin | Arxa | Mexaniki (MT) | 3 |  |  |
|  |  | II [45] 2004 – 2011 | Pikap, bir yarım kabin, Pikap, ikiqat kabin, Pikap, tək kabin | Benzin | Arxa, Tam | Mexaniki (MT) | 3 |  |  |
|  |  | II Restaylinq [46] 2011 – 2015 | Pikap, bir yarım kabin, Pikap, ikiqat kabin, Pikap, tək kabin | Benzin | Arxa, Tam | Mexaniki (MT) | 3 |  |  |
|  |  | III [17] 2015 – 2023 | Pikap, bir yarım kabin, Pikap, ikiqat kabin | Benzin | Arxa, Tam | Avtomat (AT), Mexaniki (MT) | 2 |  |  |
|  |  | IV (G70) [18] 2023 – i.z. | Pikap, bir yarım kabin, Pikap, ikiqat kabin | Benzin, Hibrid | Arxa, Tam | Avtomat (AT) | 4 |  |  |
| 182 | **Tank** (6206) | I [32] 2016 – 2020 | Mikrovan | Benzin | Ön | Avtomat (Variator) | 1 | 0 | error |
| 183 | **Tercel** (280) | I (L10) [32] 1978 – 1982 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 0 | error |
|  |  | II (L20) [45] 1982 – 1988 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 4 |  |  |
|  |  | III (L30) [17] 1986 – 1990 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 7 |  |  |
|  |  | V (L50) [19] 1994 – 1997 | Hetçbek, 3 qapı, Kupe, Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 5 |  |  |
|  |  | V Restaylinq (L50) [234] 1997 – 1999 | Hetçbek, 3 qapı, Kupe, Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 6 |  |  |
| 184 | **Touring HiAce** (6207) | I [32] 1999 – 2002 | Minivan | Benzin | Arxa | Avtomat (AT) | 1 | 0 | error |
| 185 | **Town Ace** (1029) | I [32] 1976 – 1979 | Kompakt-Van | Benzin | Arxa | Mexaniki (MT) | 1 | 0 | error |
|  |  | I Restaylinq [44] 1979 – 1982 | Kompakt-Van | Benzin | Arxa | Mexaniki (MT) | 1 |  |  |
|  |  | II (L20) [45] 1982 – 1988 | Kompakt-Van | Benzin | Arxa | Mexaniki (MT) | 1 |  |  |
|  |  | II Restaylinq [46] 1985 – 1988 | Kompakt-Van | Benzin | Arxa | Avtomat (AT) | 1 |  |  |
|  |  | II Restaylinq 2 [449] 1988 – 1993 | Kompakt-Van | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | II Restaylinq 3 [8188] 1992 – 1996 | Furqon, Kompakt-Van | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 6 |  |  |
|  |  | III [17] 1996 – 2007 | Furqon, Kompakt-Van | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 6 |  |  |
|  |  | IV [18] 2008 – 2020 | Kompakt-Van | Benzin | Arxa | Mexaniki (MT) | 1 |  |  |
| 186 | **Town Ace Noah** (6208) | V (X100) [19] 1996 – 1998 | Minivan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3 | 0 | error |
|  |  | V Restaylinq (X100) [234] 1998 – 2001 | Minivan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 2 |  |  |
| 187 | **Tundra** (844) | I (XK30/40) [32] 1999 – 2006 | Pikap, ikiqat kabin, Pikap, tək kabin | Benzin | Tam | Mexaniki (MT) | 2 | 0 | error |
|  |  | I Restaylinq (XK30/40) [44] 2002 – 2006 | Pikap, bir yarım kabin, Pikap, ikiqat kabin, Pikap, tək kabin | Benzin | Arxa, Tam | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | II (R70/XK50) [45] 2007 – 2013 | Pikap, ikiqat kabin, Pikap, tək kabin | Benzin | Arxa | Avtomat (AT), Mexaniki (MT) | 2 |  |  |
|  |  | II Restaylinq (XK50) [46] 2008 – 2013 | Pikap, ikiqat kabin, Pikap, tək kabin | Benzin | Arxa | Avtomat (AT) | 2 |  |  |
|  |  | II Restaylinq 2 (XK50) [449] 2013 – 2022 | Pikap, bir yarım kabin, Pikap, ikiqat kabin, Pikap, tək kabin | Benzin | Arxa | Avtomat (AT) | 3 |  |  |
|  |  | III (XK70) [17] 2021 – i.z. | Pikap, ikiqat kabin | Benzin, Hibrid | Arxa, Tam | Avtomat (AT) | 2 |  |  |
| 188 | **Urban Cruiser** (3736) | I [32] 2009 – 2014 | Hetçbek, 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 0 | error |
|  |  | II (YF) [45] 2020 – 2022 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
|  |  | III (YM) [17] 2022 – i.z. | Offroader / SUV, 5 qapı | Benzin, Hibrid, Qaz | Ön | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
| 189 | **Urban Cruiser Taisor** (8224) | I [32] 2024 – i.z. | Offroader / SUV, 5 qapı | Benzin, Qaz | Ön | Mexaniki (MT) | 2 | 0 | error |
| 190 | **Vanguard** (6209) | I [32] 2007 – 2013 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1 | 0 | error |
| 191 | **Vellfire** (6210) | I [32] 2008 – 2015 | Minivan | Benzin, Hibrid | Tam, Ön | Avtomat (Variator) | 2 | 0 | error |
|  |  | II [45] 2015 – 2017 | Minivan | Benzin, Hibrid | Tam, Ön | Avtomat (Variator) | 2 |  |  |
|  |  | III [17] 2023 – i.z. | Minivan | Benzin, Hibrid | Ön | Avtomat (AT), Avtomat (Variator) | 2 |  |  |
| 192 | **Veloz** (6211) | I [32] 2021 – i.z. | Minivan | Benzin | Ön | Avtomat (Variator) | 1 | 0 | error |
| 193 | **Venza** (886) | I [32] 2008 – 2012 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1 | 0 | error |
|  |  | I Restaylinq [44] 2012 – 2017 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1 |  |  |
|  |  | II [45] 2020 – 2024 | Offroader / SUV, 5 qapı | Benzin, Hibrid | Ön | Avtomat (Variator) | 2 |  |  |
| 194 | **Verossa** (6212) | I [32] 2001 – 2004 | Sedan | Benzin | Arxa, Tam | Avtomat (AT), Mexaniki (MT) | 6 | 0 | error |
| 195 | **Verso** (3480) | I [32] 2009 – 2012 | Kompakt-Van | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 0 | error |
|  |  | II [45] 2012 – 2018 | Kompakt-Van | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
| 196 | **Verso-S** (6213) | I [32] 2010 – 2018 | Hetçbek, 5 qapı | Benzin, Dizel | Ön | Avtomat (Variator), Mexaniki (MT) | 3 | 0 | error |
| 197 | **Vios** (6214) | I [32] 2003 – 2007 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 0 | error |
|  |  | II (R70/XK50) [45] 2007 – 2013 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
|  |  | III [17] 2013 – i.z. | Sedan | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
| 198 | **Vista** (6215) | I (V10) [32] 1982 – 1986 | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 2 | 0 | error |
|  |  | II (V20) [45] 1986 – 1990 | Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | III (V30) [17] 1990 – 1994 | Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 |  |  |
|  |  | IV (V40) [18] 1994 – 1998 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
|  |  | V (V50) [19] 1998 – 2003 | Sedan, Universal, 5 qapı | Benzin | Ön | Avtomat (AT) | 2 |  |  |
| 199 | **Vista Ardeo** (6216) | I [32] 1998 – 2000 | Universal, 5 qapı | Benzin | Ön | Avtomat (AT) | 1 | 0 | error |
| 200 | **Vitz** (823) | I (P10) [32] 1999 – 2005 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 6 | 1/1/0 | error |
|  |  | II (XP90) [45] 2005 – 2011 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1 |  |  |
|  |  | III Restaylinq (XP130) [281] 2014 – 2019 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1 |  |  |
| 201 | **Voltz** (6217) | I [32] 2002 – 2004 | Hetçbek, 5 qapı | Benzin | Tam | Avtomat (AT) | 1 | 0 | error |
| 202 | **Voxy** (6218) | I (R60) [32] 2001 – 2007 | Kompakt-Van | Benzin | Ön | Avtomat (AT) | 1 | 0 | error |
|  |  | II (R70/XU40) [45] 2007 – 2010 | Minivan | Benzin | Tam | Avtomat (Variator) | 1 |  |  |
|  |  | II Restaylinq (R70/U40) [46] 2010 – 2013 | Minivan | Benzin | Tam | Avtomat (Variator) | 1 |  |  |
|  |  | III (R80) [17] 2014 – 2017 | Minivan | Benzin, Hibrid | Ön | Avtomat (Variator) | 2 |  |  |
| 203 | **Wigo** (8101) | I [32] 2014 – 2017 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 0 | error |
|  |  | I Restaylinq [44] 2017 – 2020 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
|  |  | I Restaylinq 2 [241] 2020 – i.z. | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (AT) | 1 |  |  |
| 204 | **Wildlander** (6221) | I [32] 2019 – 2025 | Offroader / SUV, 5 qapı | Benzin, Hibrid | Tam, Ön | Avtomat (AT), Avtomat (Variator) | 3 | 0 | error |
|  |  | II [45] 2025 – i.z. | Offroader / SUV, 5 qapı | Benzin, Hibrid | Ön | Avtomat (Variator) | 2 |  |  |
| 205 | **WiLL** (6219) | I (Vi) [32] 2000 – 2001 | Sedan | Benzin | Ön | Avtomat (AT) | 1 | 0 | error |
|  |  | II (VS) [45] 2001 – 2004 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (AT) | 1 |  |  |
| 206 | **WiLL Cypha** (6220) | I [32] 2002 – 2005 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (AT) | 1 | 0 | error |
| 207 | **Windom** (6222) | I (XV10/L40) [32] 1991 – 1996 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 0 | error |
|  |  | II (XV20/L50) [45] 1996 – 1999 | Sedan | Benzin | Ön | Avtomat (AT) | 1 |  |  |
|  |  | II Restaylinq (XV20) [46] 1999 – 2001 | Sedan | Benzin | Ön | Avtomat (AT) | 1 |  |  |
|  |  | III (XV30) [17] 2001 – 2004 | Sedan | Benzin | Ön | Avtomat (AT) | 1 |  |  |
|  |  | III Restaylinq (XV30) [281] 2004 – 2006 | Sedan | Benzin | Ön | Avtomat (AT) | 1 |  |  |
| 208 | **Wish** (6223) | I [32] 2003 – 2005 | Kompakt-Van | Benzin | Tam | Avtomat (AT) | 1 | 0 | error |
|  |  | I Restaylinq [44] 2005 – 2009 | Kompakt-Van | Benzin | Tam | Avtomat (AT) | 1 |  |  |
|  |  | II [45] 2009 – 2012 | Minivan | Benzin | Tam | Avtomat (Variator) | 1 |  |  |
|  |  | II Restaylinq [46] 2012 – 2017 | Minivan | Benzin | Tam | Avtomat (Variator) | 1 |  |  |
| 209 | **Xa** (396) | I [32] 2005 – 2008 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 0 | error |
| 210 | **Yaris** (284) | I (XP10) [32] 1999 – 2003 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 6 | 0 | error |
|  |  | I Restaylinq (XP10) [44] 2003 – 2005 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 6 |  |  |
|  |  | II (XP90) [45] 2005 – 2009 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Sedan | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 7 |  |  |
|  |  | II Restaylinq (XP90) [46] 2009 – 2012 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Sedan | Benzin, Dizel | Ön | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 7 |  |  |
|  |  | III (XP130) [17] 2010 – 2014 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel, Hibrid | Ön | Avtomat (Variator), Mexaniki (MT) | 5 |  |  |
|  |  | XP150 [946] 2013 – 2017 | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 2 |  |  |
|  |  | III Restaylinq (XP130) [281] 2014 – 2017 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel, Hibrid | Ön | Avtomat (Variator), Mexaniki (MT) | 5 |  |  |
|  |  | XP150 Restaylinq [947] 2016 – i.z. | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Avtomat (Variator) | 2 |  |  |
|  |  | III Restaylinq 2 (XP130) [296] 2017 – 2020 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 |  |  |
|  |  | IV (XU80) [18] 2020 – i.z. | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Hibrid | Ön | Avtomat (Variator), Mexaniki (MT) | 3 |  |  |
|  |  | IV Restaylinq [232] 2024 – i.z. | Hetçbek, 3 qapı | Benzin | Tam | Mexaniki (MT) | 1 |  |  |
| 211 | **Yaris Ativ** (6224) | II [45] 2022 – i.z. | Sedan | Benzin | Ön | Avtomat (Variator) | 1 | 0 | error |
| 212 | **Yaris Cross** (4246) | I [32] 2020 – i.z. | Offroader / SUV, 5 qapı | Hibrid | Ön | Avtomat (Variator) | 1 | 0 | yoxlanmayıb |
|  |  | I Restaylinq [44] 2023 – i.z. | Offroader / SUV, 5 qapı | Hibrid | Ön | Avtomat (Variator) | 1 |  |  |
| 213 | **Yaris iA** (6226) | I [32] 2016 – 2019 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 0 | yoxlanmayıb |
| 214 | **Yaris Verso** (6225) | I (XK30/40) [32] 1999 – 2006 | Kompakt-Van | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 0 | yoxlanmayıb |
| 215 | **Zelas** (1911) | I [32] 2010 – 2013 | Kupe | Benzin | Ön | Avtomat (AT) | 1 | 0 | yoxlanmayıb |
|  |  | I Restaylinq [44] 2013 – 2016 | Kupe | Benzin | Ön | Avtomat (AT) | 1 |  |  |
