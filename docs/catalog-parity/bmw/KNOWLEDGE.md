# BMW (make id 3) — sahibin bilik bazası

_Sahib: `catalog-make-bmw`. Son yeniləmə: 2026-10-19. Mənbə adı burada yazılmır — "mənbə" deyilir._
Əlaqəli: `NOTES.md` (checker, avtomatik), `FACTS.md` (avtomatik cədvəl), `AGENT-LOG.md` (tarixçə).

## 1. Məlumat haradan gəlir (vacib — redaktədən əvvəl oxu)

| Qat | Fayl / cədvəl | Canlı API bundan oxuyurmu? |
|---|---|---|
| Model siyahısı, qruplar, populyar sıra | `vehicle-catalog.json` → DB `vehicle_models`, `vehicle_model_groups` | **DB** (`loadCatalogFromDatabase`), JSON yalnız DB boş olanda |
| Nəsil / modifikasiya | `vehicle-generations/3.json` → DB `vehicle_generations`, `vehicle_modifications` | **DB** (`loadGenerationsFromDatabase`), JSON yalnız make üçün DB-də heç bir nəsil yoxdursa |
| Nəsli olmayan modellər üçün ehtiyat | `vehicle-model-specs.json` (`3:<modelId>`, 93 BMW açarı) | `buildLegacyProfile` — yalnız kuzov/variant, nəsil/yanacaq/qutu YOX |

- JSON → DB köçürülməsi **yalnız INSERT**-dir: `VehicleCatalogBackfillRunner` (`app.vehicle-catalog.run-backfill=true`) və
  `scripts/sync-generation-trees-to-db.py` (yalnız HEAD-ə görə YENİ modellər). Mövcud sətirləri heç biri **yeniləmir və silmir**.
  Nəticə: 3.json-da ad/il düzəlişi, nəsil silinməsi canlı sayta **avtomatik çatmır** — ayrıca DB UPDATE addımı lazımdır.
- DB unikal açarı `vehicle_generations (model_id, legacy_source_id)`. Mənbə bir model daxilində iki fərqli nəslə eyni id verəndə
  ikincisi DB-yə düşmür (bax §5, 218 və 315).
- Qrup profili (`group-<id>`) `buildGroupProfile` → üzv modellərin nəsillərini **gen id üzrə birləşdirir**; eyni id-li nəslin adı/illəri
  qrupda **ilk üzvdən** götürülür (qrup sırası: catalog-dakı model sırası). Bir üzvün səhv illəri bütün qrupu pozur.
- Modifikasiyaların tamlığı: import (`discover_modifications_for_target`) hər (kuzov × yanacaq × qutu) kombinasiyası üçün mənbənin
  göstərdiyi **bir nümunə** modifikasiyanı götürür; şəbəkə xətası səssizcə boş sayılır. Ona görə məs. X5 E53-də yalnız 3.0i/3.0d var,
  4.4i/4.6is yoxdur; 520 F10-da yalnız MT var. Checker eyni funksiyanı işlədir, yəni "uyğun" = nümunə dəsti uyğundur, tam motor siyahısı deyil.
- Nəsil adlarındakı şassi kodları (`VI (F10/F11/F07/F07)`, `I (I01/F32/F33/F36)` i3-də, `III (F95/G06)` X6-da) bizim skriptlərdən
  gəlmir — mənbənin öz adlarıdır; paritet üçün olduğu kimi saxlanılır.
- Açıq nəsillərdə (`… – i.z.`) `yearTo = 2026` yazılır (cari il); il keçəndə yenilənməlidir.

## 2. Picker: qruplar və populyar sıra (kurasiya — TOXUNMA)

API `/api/vehicle/makes/3/picker-models` sırası: **5-series → 3-series → X5 → 7-series → 4-series** (populyar, `sortOrder` 1–5),
sonra qeyri-populyar qruplar: 02 (E10), 1-series, 2-Series Active Tourer, 2-series, 6-series, 8-series, XM-series, i3/i4/i5/i7/i8-series,
sonra qrupsuz modellər (1M, 2000 C/CS, …, X1…X7, Z…, iX…).
- X5 qrupsuz modeldir, amma populyardır (DB-də `vehicle_models.popular=true, sort_order=3`; JSON-da tək-modelli psevdo-qrup).
- "02 (E10)" picker-də **iki dəfə** görünür: qrup `group-413` (1602/1802/2002) və ayrıca model 5308 (shard-da məlumatı yoxdur).
- `225L` (9558): iş ağacındakı JSON-da `2-series` qrupundadır, DB-də isə qrupsuzdur → picker-də ayrıca görünür (catalog tərəfi, koordinatora).
- Qrupa daxil modellər picker-də ayrıca seçilmir — yalnız qrup; ona görə qrup profilinin düzgünlüyü bütün üzvlərdən asılıdır.
- Mərkəzi checker (`build_priority_list` → `grouped_model_ids`) qrupa daxil modelləri **ümumiyyətlə yoxlamır**, shard-da məlumatı
  olmayan modelləri isə "ok" sayır. BMW üçün bu o deməkdir ki, 1/2/3/4/5/6/7/8 və i-series üzvləri checker-in əhatəsindən kənardadır.

## 3. Bizim elanlar (cars) — redaktənin nəyi qıra biləcəyi

2026-10-19: 18 BMW elanı, hamısı ACTIVE; heç biri `generation_id`/`modification_id` saxlamır (yalnız model adı + sərbəst sahələr).

| Model | Elan | İllər | Qeyd |
|---|---|---|---|
| 528 | 6 | 1996, 2012–2015 | 528-in shard-da nəsli yoxdur |
| X5 | 4 | 2006, 2017, 2018, 2024 | |
| 320 | 3 | 2004, 2010, 2015 | |
| 328 | 1 | 2014 | |
| 330 | 1 | 2017 | nəsli yoxdur |
| 530 | 1 | 2019 | nəsli yoxdur |
| 530e | 1 | 2023 | nəsli yoxdur |
| 535 | 1 | 2015 | nəsli yoxdur |

Qayda: bu 8 modelin adı/id-si dəyişməməli və catalog-dan silinməməlidir (SEO `/elanlar/bmw/<model>` səhifələri və axtarış ad üzrə işləyir).
Elanlar nəsil id saxlamadığı üçün nəsil adı/il düzəlişləri mövcud elanları qırmır.

## 4. Model × nəsil (bugünkü 3.json, 117 modeldə nəsil var, catalog-da 183 model)

"Elan" — bizim aktiv elan sayı. "shard-da nəsil YOXDUR" olan modellər üçün diler nə nəsil, nə yanacaq, nə qutu seçə bilir (yalnız specs-dən kuzov).
Populyar qrupların boşluqları: 5-series-də 520 GT, 520e, 523d, 528, 528d, 530, 530 GT, 530de, 530e, 535, 540, 545e, 550, 550 GT, 550e, M550;
3-series-də 320d, 320e, 323, 325, 325 GT, 328 GT, 328d, 330, 330 GT, 330e, 335; 7-series-də 730Ld, 732, 733, 740 xDrive, 740Le, 745, 745Le, 750,
750e, 760, L7; 4-series-də 418, 420d, 425, 428, 435, 440. Bunların mənbədə nəsil məlumatı olub-olmadığı **canlı yoxlanmayıb**.

### 5-series — qrup id `3`, popular=True, sortOrder=1

| Model (id) | Elan | Nəsillər [gen id] illər: kuzov; yanacaq; qutu; ötürücü; mod sayı |
|---|---|---|
| 516 (5321) | 0 | I Restaylinq (E12) [44] 1976–1981: Sedan; Benzin; Avtomat (AT); Arxa; 1 mod |
| 518 (34) | 0 | I (E12) [32] 1972–1976: Sedan; Benzin; Mexaniki (MT); Arxa; 1 mod<br>I Restaylinq (E12) [44] 1976–1981: Sedan; Benzin; Mexaniki (MT); Arxa; 1 mod<br>II (E28) [45] 1981–1988: Sedan; Benzin; Mexaniki (MT); Arxa; 1 mod<br>III (E34) [17] 1988–1994: Sedan/Universal, 5 qapı; Benzin; Mexaniki (MT); Arxa; 2 mod<br>III Restaylinq (E34) [281] 1994–1996: Sedan/Universal, 5 qapı; Benzin/Qaz; Mexaniki (MT); Arxa; 3 mod |
| 520 (35) | 0 | IV (E39) [18] 1995–2000: Sedan/Universal, 5 qapı; Benzin/Dizel; Mexaniki (MT); Arxa; 4 mod<br>IV Restaylinq (E39) [232] 2000–2004: Sedan/Universal, 5 qapı; Benzin/Dizel; Avtomat (AT)/Mexaniki (MT); Arxa; 5 mod<br>V (E60/E61) [19] 2003–2007: Sedan; Benzin/Dizel; Avtomat (AT)/Mexaniki (MT); Arxa; 3 mod<br>V Restaylinq (E60/E61) [234] 2007–2010: Sedan/Universal, 5 qapı; Benzin/Dizel; Avtomat (AT)/Mexaniki (MT); Arxa; 6 mod<br>VI (F10/F11/F07/F07) [20] 2009–2013: Sedan/Universal, 5 qapı; Benzin; Mexaniki (MT); Arxa; 2 mod<br>VI Restaylinq (F10/F11/F07/F07) [21] 2013–2017: Sedan/Universal, 5 qapı; Benzin; Mexaniki (MT); Arxa; 2 mod<br>VII (G30/G31) [22] 2016–2020: Sedan/Universal, 5 qapı; Benzin; Avtomat (AT); Arxa; 2 mod<br>VII Restaylinq (G30/G31) [23] 2020–2023: Sedan/Universal, 5 qapı; Benzin/Plug-in Hibrid; Avtomat (AT); Arxa; 3 mod<br>VIII (G60/G61/G68) [24] 2023–2026: Sedan; Benzin; Avtomat (AT); Arxa; 1 mod |
| 520 GT (4073) | 0 | shard-da nəsil YOXDUR |
| 520d (9237) | 0 | VIII (G60/G61/G68) [24] 2023–2026: Universal, 5 qapı; Dizel; Avtomat (AT); Arxa; 1 mod |
| 520e (4439) | 0 | shard-da nəsil YOXDUR |
| 523 (36) | 0 | V (E60/E61) [19] 2003–2007: Universal, 5 qapı; Benzin; Mexaniki (MT); Arxa; 1 mod |
| 523d (8948) | 0 | shard-da nəsil YOXDUR |
| 524 (39) | 0 | II (E28) [45] 1981–1988: Sedan; Dizel; Avtomat (AT)/Mexaniki (MT); Arxa; 3 mod |
| 525 (37) | 0 | E60/61 [2817] 2003–2007: Sedan; Benzin; Avtomat (AT); Arxa; 1 mod |
| 528 (38) | 6 | shard-da nəsil YOXDUR |
| 528d (9466) | 0 | shard-da nəsil YOXDUR |
| 530 (2) | 1 | shard-da nəsil YOXDUR |
| 530 GT (8974) | 0 | shard-da nəsil YOXDUR |
| 530de (8958) | 0 | shard-da nəsil YOXDUR |
| 530e (3753) | 1 | shard-da nəsil YOXDUR |
| 535 (40) | 1 | shard-da nəsil YOXDUR |
| 535 GT (3001) | 0 | VI (F10/F11/F07/F07) [20] 2009–2013: Liftbek; Benzin; Avtomat (AT); Arxa; 1 mod<br>VI Restaylinq (F10/F11/F07/F07) [21] 2013–2017: Liftbek; Benzin; Avtomat (AT); Arxa; 1 mod |
| 540 (41) | 0 | shard-da nəsil YOXDUR |
| 545 (42) | 0 | V (E60/E61) [19] 2003–2007: Sedan/Universal, 5 qapı; Benzin; Avtomat (AT)/Avtomat (Robot)/Mexaniki (MT); Arxa; 5 mod |
| 545e (5057) | 0 | shard-da nəsil YOXDUR |
| 550 (686) | 0 | shard-da nəsil YOXDUR |
| 550 GT (8975) | 0 | shard-da nəsil YOXDUR |
| 550e (8400) | 0 | shard-da nəsil YOXDUR |
| M550 (3398) | 0 | shard-da nəsil YOXDUR |

### 3-series — qrup id `2`, popular=True, sortOrder=2

| Model (id) | Elan | Nəsillər [gen id] illər: kuzov; yanacaq; qutu; ötürücü; mod sayı |
|---|---|---|
| 315 (2966) | 0 | I [32] 1934–1937: Rodster/Sedan; Benzin; Mexaniki (MT); Arxa; 3 mod<br>I (E21) [32] 1975–1983: Sedan; Benzin; Mexaniki (MT); Arxa; 2 mod<br>II (E30) [45] 1982–1994: Sedan; Benzin; Mexaniki (MT); Arxa; 1 mod |
| 316 (8) | 0 | II (E30) [45] 1982–1994: Kabriolet/Kupe/Universal, 5 qapı; Benzin; Mexaniki (MT); Arxa; 3 mod<br>III (E36) [17] 1990–2000: Hetçbek, 3 qapı/Kupe/Sedan/Universal, 5 qapı; Benzin; Mexaniki (MT); Arxa; 4 mod<br>IV (E46) [18] 1998–2003: Kupe/Sedan; Benzin; Mexaniki (MT); Arxa; 2 mod<br>IV Restaylinq (E46) [232] 2001–2006: Hetçbek, 3 qapı/Kupe/Sedan/Universal, 5 qapı; Benzin/Dizel; Mexaniki (MT); Arxa; 5 mod<br>V (E90/E91/E92/E93) [19] 2005–2010: Sedan; Benzin; Mexaniki (MT); Arxa; 1 mod<br>V Restaylinq (E90/E91/E92/E93) [234] 2008–2013: Sedan; Benzin/Dizel; Mexaniki (MT); Arxa; 2 mod<br>VI (F3x) [20] 2011–2016: Sedan/Universal, 5 qapı; Benzin/Dizel; Avtomat (AT)/Mexaniki (MT); Arxa; 6 mod |
| 318 (28) | 0 | III (E36) [17] 1990–2000: Kabriolet; Benzin; Mexaniki (MT); Arxa; 1 mod<br>IV (E46) [18] 1998–2003: Kabriolet/Universal, 5 qapı; Benzin; Mexaniki (MT); Arxa; 2 mod<br>IV Restaylinq (E46) [232] 2001–2006: Kabriolet; Benzin; Mexaniki (MT); Arxa; 1 mod<br>V (E90/E91/E92/E93) [19] 2005–2010: Universal, 5 qapı; Benzin/Dizel; Avtomat (AT)/Mexaniki (MT); Arxa; 3 mod<br>V Restaylinq (E90/E91/E92/E93) [234] 2008–2013: Kabriolet/Kupe/Universal, 5 qapı; Benzin/Dizel; Avtomat (AT)/Mexaniki (MT); Arxa; 4 mod<br>VI Restaylinq (F3x) [21] 2015–2020: Sedan/Universal, 5 qapı; Benzin; Mexaniki (MT); Arxa; 2 mod<br>VII (G2x) [22] 2018–2022: Sedan/Universal, 5 qapı; Benzin/Dizel; Avtomat (AT)/Mexaniki (MT); Arxa; 6 mod<br>VII Restaylinq (G2x) [23] 2022–2026: Universal, 5 qapı; Benzin/Dizel; Avtomat (AT); Arxa; 2 mod<br>VIII (G5x) [24] 2026–2026: Sedan; Benzin; Avtomat (AT); Arxa; 1 mod |
| 320 (29) | 3 | V (E90/E91/E92/E93) [19] 2005–2010: Kabriolet/Kupe; Benzin/Dizel; Avtomat (AT)/Mexaniki (MT); Arxa; 6 mod<br>VI Restaylinq (F3x) [21] 2015–2020: Liftbek; Benzin; Mexaniki (MT); Arxa; 1 mod<br>VII Restaylinq (G2x) [23] 2022–2026: Sedan; Benzin; Avtomat (AT); Arxa; 1 mod<br>VII Restaylinq 2 (G20/G21) [894] 2024–2026: Sedan/Universal, 5 qapı; Benzin; Avtomat (AT); Arxa; 2 mod |
| 320 GT (3376) | 0 | VI (F3x) [20] 2011–2016: Liftbek; Benzin; Mexaniki (MT); Arxa; 1 mod |
| 320d (9238) | 0 | shard-da nəsil YOXDUR |
| 320e (4554) | 0 | shard-da nəsil YOXDUR |
| 321 (2706) | 0 | I [32] 1937–1950: Sedan; Benzin; Mexaniki (MT); Arxa; 1 mod |
| 323 (30) | 0 | shard-da nəsil YOXDUR |
| 324 (31) | 0 | II (E30) [45] 1982–1994: Sedan/Universal, 5 qapı; Dizel; Avtomat (AT)/Mexaniki (MT); Arxa; 6 mod |
| 325 (32) | 0 | shard-da nəsil YOXDUR |
| 325 GT (3593) | 0 | shard-da nəsil YOXDUR |
| 326 (5314) | 0 | I [32] 1936–1946: Sedan; Benzin; Mexaniki (MT); Arxa; 1 mod |
| 327 (5315) | 0 | I [32] 1937–1941: Kabriolet/Kupe; Benzin; Mexaniki (MT); Arxa; 2 mod |
| 328 (1) | 1 | VI (F3x) [20] 2011–2016: Liftbek/Sedan/Universal, 5 qapı; Benzin; Avtomat (AT)/Mexaniki (MT); Arxa/Tam; 9 mod<br>V Restaylinq (E90/E91/E92/E93) [234] 2008–2013: Kabriolet/Kupe/Sedan; Benzin; Avtomat (AT)/Mexaniki (MT); Arxa/Tam; 10 mod<br>V (E90/E91/E92/E93) [19] 2005–2010: Kabriolet/Kupe/Sedan; Benzin; Avtomat (AT)/Mexaniki (MT); Arxa/Tam; 10 mod<br>IV (E46) [18] 1998–2003: Kupe/Sedan/Universal, 5 qapı; Benzin; Avtomat (AT)/Mexaniki (MT); Arxa; 6 mod<br>III (E36) [17] 1990–2000: Kabriolet/Kupe/Sedan; Benzin; Avtomat (AT)/Mexaniki (MT); Arxa; 6 mod |
| 328 GT (3374) | 0 | shard-da nəsil YOXDUR |
| 328d (9465) | 0 | shard-da nəsil YOXDUR |
| 330 (33) | 1 | shard-da nəsil YOXDUR |
| 330 GT (5077) | 0 | shard-da nəsil YOXDUR |
| 330e (4555) | 0 | shard-da nəsil YOXDUR |
| 335 (872) | 0 | shard-da nəsil YOXDUR |
| 340 (2961) | 0 | I [32] 1949–1953: Sedan; Benzin; Mexaniki (MT); Arxa; 1 mod |

### (qrupsuz, populyar) — qrup id `None`, popular=True, sortOrder=3

| Model (id) | Elan | Nəsillər [gen id] illər: kuzov; yanacaq; qutu; ötürücü; mod sayı |
|---|---|---|
| X5 (60) | 4 | I (E53) [32] 1999–2003: Offroader / SUV, 5 qapı; Benzin/Dizel; Avtomat (AT)/Mexaniki (MT); Tam; 3 mod<br>I Restaylinq (E53) [44] 2003–2006: Offroader / SUV, 5 qapı; Benzin/Dizel; Avtomat (AT)/Mexaniki (MT); Tam; 3 mod<br>II (E70) [45] 2006–2010: Offroader / SUV, 5 qapı; Benzin/Dizel; Avtomat (AT); Tam; 2 mod<br>II Restaylinq (E70) [46] 2010–2013: Offroader / SUV, 5 qapı; Benzin/Dizel; Avtomat (AT); Tam; 2 mod<br>III (F15) [17] 2013–2018: Offroader / SUV, 5 qapı; Benzin/Dizel/Plug-in Hibrid; Avtomat (AT); Arxa/Tam; 3 mod<br>IV (G05) [18] 2018–2023: Offroader / SUV, 5 qapı; Benzin/Dizel/Plug-in Hibrid; Avtomat (AT); Tam; 3 mod<br>IV Restaylinq (G05) [232] 2023–2026: Offroader / SUV, 5 qapı; Benzin/Dizel/Plug-in Hibrid; Avtomat (AT); Arxa/Tam; 3 mod<br>V [19] 2026–2026: Offroader / SUV, 5 qapı; Benzin/Dizel; Avtomat (AT); Tam; 2 mod |

### 7-series — qrup id `4`, popular=True, sortOrder=4

| Model (id) | Elan | Nəsillər [gen id] illər: kuzov; yanacaq; qutu; ötürücü; mod sayı |
|---|---|---|
| 725 (701) | 0 | VI (G11/G12) [20] 2015–2019: Sedan; Dizel; Avtomat (AT); Arxa/Tam; 2 mod<br>III Restaylinq (E38) [281] 1998–2001: Sedan; Dizel; Avtomat (AT)/Mexaniki (MT); Arxa; 2 mod<br>III (E38) [17] 1994–1998: Sedan; Dizel; Avtomat (AT)/Mexaniki (MT); Arxa; 2 mod |
| 728 (47) | 0 | I (E23) [32] 1977–1983: Sedan; Benzin; Mexaniki (MT); Arxa; 1 mod<br>I Restaylinq (E23) [44] 1983–1986: Sedan; Benzin; Mexaniki (MT); Arxa; 1 mod<br>III (E38) [17] 1994–1998: Sedan; Benzin; Mexaniki (MT); Arxa; 1 mod<br>III Restaylinq (E38) [281] 1998–2001: Sedan; Benzin; Mexaniki (MT); Arxa; 1 mod |
| 730 (48) | 0 | II (E32) [45] 1986–1994: Sedan; Benzin; Mexaniki (MT); Arxa; 1 mod<br>IV (E65/E66) [18] 2001–2005: Sedan; Benzin/Dizel; Avtomat (AT); Arxa; 2 mod<br>IV Restaylinq (E65/E66) [232] 2005–2008: Sedan; Benzin/Dizel; Avtomat (AT); Arxa; 2 mod<br>V (F01/F02/F04) [19] 2008–2012: Sedan; Benzin/Dizel; Avtomat (AT); Arxa; 2 mod<br>V Restaylinq (F01/F02/F04) [234] 2012–2015: Sedan; Benzin/Dizel; Avtomat (AT); Arxa; 2 mod<br>VI (G11/G12) [20] 2015–2019: Sedan; Benzin; Avtomat (AT); Arxa; 1 mod<br>VI Restaylinq (G11/G12) [21] 2019–2023: Sedan; Benzin/Dizel; Avtomat (AT); Arxa/Tam; 2 mod |
| 730Ld (9417) | 0 | shard-da nəsil YOXDUR |
| 732 (2967) | 0 | shard-da nəsil YOXDUR |
| 733 (5327) | 0 | shard-da nəsil YOXDUR |
| 735 (49) | 0 | VII (G70) [22] 2022–2026: Sedan; Benzin; Avtomat (AT); Arxa; 1 mod |
| 740 (50) | 0 | VII [22] 2026–2026: Sedan; Benzin/Dizel/Hibrid; Avtomat (AT); Arxa/Tam; 3 mod |
| 740 xDrive (9471) | 0 | shard-da nəsil YOXDUR |
| 740Le (4570) | 0 | shard-da nəsil YOXDUR |
| 745 (51) | 0 | shard-da nəsil YOXDUR |
| 745Le (4126) | 0 | shard-da nəsil YOXDUR |
| 750 (52) | 0 | shard-da nəsil YOXDUR |
| 750e (4581) | 0 | shard-da nəsil YOXDUR |
| 760 (53) | 0 | shard-da nəsil YOXDUR |
| L7 (684) | 0 | shard-da nəsil YOXDUR |

### 4-series — qrup id `61`, popular=True, sortOrder=5

| Model (id) | Elan | Nəsillər [gen id] illər: kuzov; yanacaq; qutu; ötürücü; mod sayı |
|---|---|---|
| 418 (2963) | 0 | shard-da nəsil YOXDUR |
| 420 (2069) | 0 | I (I01/F32/F33/F36) [32] 2013–2017: Kabriolet/Kupe/Liftbek; Benzin; Mexaniki (MT); Arxa; 3 mod<br>I Restaylinq (F32/F33/F36/I12) [44] 2017–2020: Kabriolet/Kupe/Liftbek; Benzin/Dizel; Avtomat (AT)/Mexaniki (MT); Arxa; 7 mod<br>II (G22/G23/G26) [45] 2020–2024: Kabriolet/Kupe/Liftbek; Benzin/Dizel; Avtomat (AT); Arxa; 5 mod<br>II Restaylinq (G42/G82/G83/G22, G23) [46] 2024–2026: Liftbek; Benzin/Dizel; Avtomat (AT)/Avtomat (Robot); Arxa; 2 mod |
| 420d (9239) | 0 | shard-da nəsil YOXDUR |
| 425 (2965) | 0 | shard-da nəsil YOXDUR |
| 428 (2070) | 0 | shard-da nəsil YOXDUR |
| 430 (2964) | 0 | II (G22/G23/G26) [45] 2020–2024: Liftbek; Benzin; Avtomat (AT); Arxa; 1 mod |
| 430Xi (9043) | 0 | II [45] 2020–2024: Kupe/Liftbek; Benzin; Avtomat (AT); Tam; 2 mod |
| 435 (2071) | 0 | shard-da nəsil YOXDUR |
| 440 (5316) | 0 | shard-da nəsil YOXDUR |

### (qrupsuz) — qrup id `None`, popular=False, sortOrder=0

| Model (id) | Elan | Nəsillər [gen id] illər: kuzov; yanacaq; qutu; ötürücü; mod sayı |
|---|---|---|
| 02 (E10) (5308) | 0 | shard-da nəsil YOXDUR |
| 1M (5310) | 0 | I (E82) [32] 2010–2012: Kupe; Benzin; Mexaniki (MT); Arxa; 1 mod |
| 2000 C/CS (5311) | 0 | I [32] 1965–1970: Kupe; Benzin; Mexaniki (MT); Arxa; 1 mod |
| 3/15 (5312) | 0 | DA-1 [4750] 1927–1929: Kabriolet; Benzin; Mexaniki (MT); Arxa; 1 mod<br>DA-2 [4751] 1929–1931: Limuzin; Benzin; Mexaniki (MT); Arxa; 1 mod<br>DA-4 [4752] 1931–1932: Limuzin; Benzin; Mexaniki (MT); Arxa; 1 mod |
| 3200 (5313) | 0 | I [32] 1962–1965: Kupe; Benzin; Mexaniki (MT); Arxa; 1 mod |
| 501 (5317) | 0 | I [32] 1952–1958: Sedan; Benzin; Mexaniki (MT); Arxa; 1 mod |
| 502 (5318) | 0 | I [32] 1954–1961: Sedan; Benzin; Mexaniki (MT); Arxa; 1 mod |
| 503 (5319) | 0 | I [32] 1956–1959: Kabriolet/Kupe; Benzin; Mexaniki (MT); Arxa; 2 mod |
| 507 (5320) | 0 | I [32] 1956–1959: Kabriolet; Benzin; Mexaniki (MT); Arxa; 1 mod |
| 600 (5322) | 0 | I [32] 1957–1959: Hetçbek, 3 qapı; Benzin; Mexaniki (MT); Arxa; 1 mod |
| 700 (5326) | 0 | I [32] 1959–1965: Kupe; Benzin; Mexaniki (MT); Arxa; 1 mod |
| E3 (5329) | 0 | I [32] 1968–1977: Sedan; Benzin; Mexaniki (MT); Arxa; 1 mod |
| E9 (5330) | 0 | I [32] 1968–1975: Kupe; Benzin; Mexaniki (MT); Arxa; 1 mod |
| Isetta (8734) | 0 | I [32] 1955–1962: Kupe; Benzin; Mexaniki (MT); Arxa; 1 mod |
| iX (4174) | 0 | I (I20) [32] 2020–2026: Offroader / SUV, 5 qapı; Elektro; Avtomat (Reduktor); Tam; 1 mod<br>I Restaylinq (I20) [44] 2025–2026: Offroader / SUV, 5 qapı; Elektro; Avtomat (Reduktor); Tam; 1 mod |
| iX M60 (4692) | 0 | I (I20) [32] 2020–2026: SUV Kupe; Elektro; Avtomat (Reduktor); Tam; 1 mod |
| iX1 (4675) | 0 | I (G70) [32] 2022–2026: Offroader / SUV, 5 qapı; Elektro; Avtomat (Reduktor); Ön; 1 mod |
| iX2 (5344) | 0 | I [32] 2023–2026: Offroader / SUV, 5 qapı; Elektro; Avtomat (Reduktor); Tam; 1 mod |
| iX3 (4175) | 0 | I (G08) [32] 2020–2021: Offroader / SUV, 5 qapı; Elektro; Avtomat (Reduktor); Arxa; 1 mod<br>II (NA5) [45] 2025–2026: Offroader / SUV, 5 qapı; Elektro; Avtomat (Reduktor); Tam; 1 mod |
| iX5 (8735) | 0 | I [32] 2023–2026: Offroader / SUV, 5 qapı; Hidrogen; Avtomat (Reduktor); Tam; 1 mod |
| M1 (55) | 0 | I (E26) [32] 1978–1981: Kupe; Benzin; Mexaniki (MT); Arxa; 1 mod |
| M135 (2950) | 0 | III (F40) [17] 2019–2024: Hetçbek, 5 qapı; Benzin; Avtomat (AT); Tam; 1 mod<br>II Restaylinq (F20/F21) [46] 2015–2017: Hetçbek, 3 qapı/Hetçbek, 5 qapı; Benzin; Avtomat (AT)/Mexaniki (MT); Arxa/Tam; 6 mod<br>II (F20/F21) [45] 2011–2015: Hetçbek, 3 qapı/Hetçbek, 5 qapı; Benzin; Avtomat (AT)/Mexaniki (MT); Arxa/Tam; 6 mod |
| M140 (2948) | 0 | II Restaylinq 2 (F20/F21) [449] 2017–2020: Hetçbek, 3 qapı/Hetçbek, 5 qapı; Benzin; Avtomat (AT)/Mexaniki (MT); Arxa/Tam; 6 mod<br>II Restaylinq (F20/F21) [46] 2015–2017: Hetçbek, 3 qapı/Hetçbek, 5 qapı; Benzin; Avtomat (AT)/Mexaniki (MT); Arxa/Tam; 6 mod |
| M2 (5331) | 0 | I (F87) [32] 2015–2018: Kupe; Benzin; Mexaniki (MT); Arxa; 1 mod<br>II (G28/G87) [45] 2022–2026: Kupe; Benzin; Mexaniki (MT); Arxa; 1 mod |
| M220 (5332) | 0 | I (F2x) [32] 2014–2017: Kabriolet/Kupe; Benzin; Avtomat (AT)/Mexaniki (MT); Arxa; 4 mod |
| M228 (5333) | 0 | I (F2x) [32] 2014–2017: Kabriolet/Kupe; Benzin; Avtomat (AT)/Mexaniki (MT); Arxa; 4 mod |
| M235 (2959) | 0 | II (F74) [45] 2024–2026: Sedan; Benzin; Avtomat (Robot); Tam; 1 mod<br>I Restaylinq (F2x) [44] 2019–2024: Sedan; Benzin; Avtomat (AT); Tam; 1 mod<br>I (F2x) [32] 2014–2017: Kabriolet/Kupe; Benzin; Avtomat (AT)/Mexaniki (MT); Arxa/Tam; 6 mod |
| M240 (5334) | 0 | II (G42) [45] 2021–2023: Kupe; Benzin; Avtomat (AT); Arxa; 1 mod<br>II Restaylinq (G42/G82/G83/G22, G23) [46] 2024–2026: Kupe; Benzin/Dizel; Avtomat (AT); Arxa; 2 mod |
| M3 (56) | 0 | I (E30) [32] 1986–1991: Kabriolet/Kupe; Benzin; Mexaniki (MT); Arxa; 2 mod<br>II (E36) [45] 1992–1999: Kabriolet/Kupe/Sedan; Benzin; Mexaniki (MT); Arxa; 3 mod<br>III (E46) [17] 1999–2006: Kabriolet/Kupe; Benzin; Mexaniki (MT); Arxa; 2 mod<br>IV (E90) [18] 2007–2013: Kabriolet/Kupe/Sedan; Benzin; Mexaniki (MT); Arxa; 3 mod<br>V (F80) [19] 2013–2019: Sedan; Benzin; Mexaniki (MT); Arxa; 1 mod<br>VI (G80) [20] 2020–2026: Sedan; Benzin; Mexaniki (MT); Arxa; 1 mod<br>VI Restaylinq (G80) [21] 2024–2026: Sedan/Universal, 5 qapı; Benzin; Avtomat (AT)/Mexaniki (MT); Arxa/Tam; 2 mod |
| M340 (3921) | 0 | VII Restaylinq (G2x) [23] 2022–2026: Sedan/Universal, 5 qapı; Benzin/Dizel; Avtomat (AT); Tam; 5 mod<br>VII (G2x) [22] 2018–2022: Sedan/Universal, 5 qapı; Benzin/Dizel; Avtomat (AT); Tam; 5 mod |
| M350 xDrive (9556) | 0 | shard-da nəsil YOXDUR |
| M4 (2739) | 0 | II Restaylinq (G42/G82/G83/G22, G23) [46] 2024–2026: Kabriolet; Benzin; Avtomat (AT); Tam; 1 mod |
| M440i (4240) | 0 | II [45] 2020–2024: Kabriolet/Kupe/Liftbek; Benzin; Avtomat (AT); Tam; 4 mod |
| M5 (57) | 0 | I (E28) [32] 1985–1988: Sedan; Benzin; Mexaniki (MT); Arxa; 1 mod<br>II (E34) [45] 1988–1995: Sedan/Universal, 5 qapı; Benzin; Mexaniki (MT); Arxa; 2 mod<br>III (E39) [17] 1998–2003: Sedan; Benzin; Mexaniki (MT); Arxa; 1 mod<br>IV (E60/E61) [18] 2004–2010: Sedan/Universal, 5 qapı; Benzin; Avtomat (Robot)/Mexaniki (MT); Arxa; 2 mod<br>V (F10) [19] 2011–2013: Sedan; Benzin; Mexaniki (MT); Arxa; 1 mod<br>V Restaylinq (F10) [234] 2013–2017: Sedan; Benzin; Avtomat (Robot); Arxa; 1 mod<br>VI (F90) [20] 2017–2020: Sedan; Benzin; Avtomat (AT); Tam; 1 mod<br>VI Restaylinq (F90) [21] 2020–2024: Sedan; Benzin; Avtomat (AT); Tam; 1 mod<br>VII (G90) [22] 2024–2026: Sedan/Universal, 5 qapı; Hibrid/Plug-in Hibrid; Avtomat (AT); Tam; 2 mod |
| M535 (5336) | 0 | II (E28) [45] 1981–1988: Sedan; Benzin; Avtomat (AT)/Mexaniki (MT); Arxa; 2 mod<br>I Restaylinq (E12) [44] 1976–1981: Sedan; Benzin; Mexaniki (MT); Arxa; 1 mod |
| M6 (58) | 0 | I (E24) [32] 1984–1989: Kupe; Benzin; Mexaniki (MT); Arxa; 1 mod<br>II (E63/E64) [45] 2005–2010: Kabriolet/Kupe; Benzin; Mexaniki (MT); Arxa; 2 mod<br>III (F06/F13/F12) [17] 2012–2015: Kabriolet/Kupe/Sedan; Benzin; Avtomat (Robot)/Mexaniki (MT); Arxa; 3 mod |
| M635 (5337) | 0 | I (E24) [32] 1975–1987: Kupe; Benzin; Mexaniki (MT); Arxa; 1 mod |
| M750 (5338) | 0 | VII (G70) [22] 2022–2026: Sedan; Plug-in Hibrid; Avtomat (AT); Tam; 1 mod |
| M760 (3388) | 0 | VI Restaylinq (G11/G12) [21] 2019–2023: Sedan; Benzin; Avtomat (AT); Tam; 2 mod<br>VI (G11/G12) [20] 2015–2019: Sedan; Benzin; Avtomat (AT); Tam; 1 mod |
| M760e (4582) | 0 | VII (G70) [22] 2022–2026: Sedan; Plug-in Hibrid; Avtomat (AT); Tam; 1 mod |
| M8 (4071) | 0 | I (F91/F92/F93/G07) [32] 2019–2022: Kabriolet/Kupe/Sedan; Benzin; Avtomat (AT); Tam; 3 mod<br>I Restaylinq (F91/F92/F93/G07) [44] 2022–2026: Kabriolet/Kupe/Sedan; Benzin; Avtomat (AT); Tam; 3 mod |
| M850 (5339) | 0 | II Restaylinq (G14/G15/G16) [46] 2022–2026: Kabriolet/Kupe/Sedan; Benzin; Avtomat (AT); Tam; 3 mod |
| Nazca (5340) | 0 | I (M12) [32] 1991–1991: Kupe; Benzin; Mexaniki (MT); Arxa; 1 mod<br>II (C2) [45] 1992–1993: Kupe/Tarqa; Benzin; Mexaniki (MT); Arxa; 2 mod |
| New Class (5341) | 0 | 1500 [6757] 1962–1964: Sedan; Benzin; Mexaniki (MT); Arxa; 1 mod<br>1800 [6758] 1963–1971: Sedan; Benzin; Mexaniki (MT); Arxa; 1 mod<br>1600 [9869] 1964–1966: Sedan; Benzin; Mexaniki (MT); Arxa; 1 mod<br>2000 C/CS [6760] 1965–1969: Kupe; Benzin; Mexaniki (MT); Arxa; 1 mod<br>2000 [6759] 1966–1972: Sedan; Benzin; Mexaniki (MT); Arxa; 1 mod |
| X1 (919) | 0 | I (E84/E71) [32] 2009–2012: Offroader / SUV, 5 qapı; Benzin/Dizel; Avtomat (AT)/Mexaniki (MT); Arxa; 3 mod<br>I Restaylinq (E84) [44] 2012–2015: Offroader / SUV, 5 qapı; Benzin/Dizel; Avtomat (AT)/Mexaniki (MT); Arxa; 3 mod<br>II (F48) [45] 2015–2019: Offroader / SUV, 5 qapı; Benzin/Dizel; Avtomat (AT)/Mexaniki (MT); Ön; 3 mod<br>II Restaylinq (F48) [46] 2019–2023: Offroader / SUV, 5 qapı; Benzin/Dizel; Avtomat (AT)/Avtomat (Robot)/Mexaniki (MT); Ön; 4 mod<br>III (U11) [17] 2022–2026: Offroader / SUV, 5 qapı; Benzin/Dizel/Plug-in Hibrid; Avtomat (Robot); Tam/Ön; 3 mod |
| X2 (3805) | 0 | I (F39) [32] 2017–2023: Offroader / SUV, 5 qapı; Benzin/Dizel/Hibrid/Plug-in Hibrid; Avtomat (AT)/Mexaniki (MT); Tam/Ön; 5 mod<br>II (U10) [45] 2023–2026: Offroader / SUV, 5 qapı; Benzin/Dizel; Avtomat (Robot); Ön; 2 mod |
| X2 M (5342) | 0 | I (F39) [32] 2018–2024: Offroader / SUV, 5 qapı; Benzin; Avtomat (AT); Tam; 1 mod |
| X3 (59) | 0 | I (E83) [32] 2003–2006: Offroader / SUV, 5 qapı; Benzin/Dizel; Avtomat (AT)/Mexaniki (MT); Tam; 3 mod<br>I Restaylinq (E83) [44] 2006–2010: Offroader / SUV, 5 qapı; Benzin/Dizel; Avtomat (AT)/Mexaniki (MT); Tam; 3 mod<br>II (F25) [45] 2010–2014: Offroader / SUV, 5 qapı; Benzin/Dizel; Avtomat (AT)/Mexaniki (MT); Arxa/Tam; 3 mod<br>II Restaylinq (F25) [46] 2014–2017: Offroader / SUV, 5 qapı; Benzin/Dizel; Avtomat (AT)/Mexaniki (MT); Arxa/Tam; 3 mod<br>III (G01) [17] 2017–2021: Offroader / SUV, 5 qapı; Benzin/Dizel/Hibrid; Avtomat (AT); Tam; 3 mod<br>III Restaylinq (G01) [281] 2021–2024: Offroader / SUV, 5 qapı; Benzin/Dizel/Plug-in Hibrid; Avtomat (AT); Tam; 3 mod<br>IV (F70/G45) [18] 2024–2026: Offroader / SUV, 5 qapı; Benzin/Dizel/Plug-in Hibrid; Avtomat (AT); Tam; 3 mod |
| X3 M (4788) | 0 | I (F97/F98) [32] 2019–2021: Offroader / SUV, 5 qapı; Benzin; Avtomat (AT); Tam; 1 mod<br>I Restaylinq (F97/F98) [44] 2021–2026: Offroader / SUV, 5 qapı; Benzin; Avtomat (AT); Tam; 1 mod |
| X4 (2413) | 0 | I (F26) [32] 2014–2018: SUV Kupe; Benzin/Dizel; Avtomat (AT)/Mexaniki (MT); Tam; 3 mod<br>II (G02) [45] 2018–2021: SUV Kupe; Benzin/Dizel; Avtomat (AT); Tam; 2 mod<br>II Restaylinq (G02) [46] 2021–2026: SUV Kupe; Benzin/Dizel; Avtomat (AT); Tam; 2 mod |
| X4 M (2969) | 0 | I (F97/F98) [32] 2019–2021: SUV Kupe; Benzin; Avtomat (AT); Tam; 1 mod<br>I Restaylinq (F97/F98) [44] 2021–2026: SUV Kupe; Benzin; Avtomat (AT); Tam; 1 mod |
| X4 M Competition (9326) | 0 | I [32] 2019–2021: SUV Kupe; Benzin; Avtomat (AT); Tam; 1 mod |
| X5 M (903) | 0 | I (E70) [32] 2009–2013: Offroader / SUV, 5 qapı; Benzin; Avtomat (AT); Tam; 1 mod<br>II (F85) [45] 2014–2019: Offroader / SUV, 5 qapı; Benzin; Avtomat (AT); Tam; 1 mod<br>III (F95/G06) [17] 2019–2023: Offroader / SUV, 5 qapı; Benzin; Avtomat (AT); Tam; 1 mod<br>III Restaylinq (F95/G06) [281] 2023–2026: Offroader / SUV, 5 qapı; Benzin; Avtomat (AT); Tam; 1 mod |
| X6 (744) | 0 | I (E71) [32] 2007–2012: SUV Kupe; Benzin/Dizel/Hibrid; Avtomat (AT); Tam; 3 mod<br>I Restaylinq (E71) [44] 2012–2014: SUV Kupe; Benzin/Dizel; Avtomat (AT); Tam; 2 mod<br>II (F16) [45] 2014–2020: SUV Kupe; Benzin; Avtomat (AT); Tam; 1 mod<br>III (F95/G06) [17] 2019–2023: SUV Kupe; Benzin/Dizel; Avtomat (AT); Tam; 2 mod<br>III Restaylinq (F95/G06) [281] 2023–2026: SUV Kupe; Benzin/Dizel; Avtomat (AT); Tam; 2 mod |
| X6 M (904) | 0 | I (E84/E71) [32] 2009–2012: SUV Kupe; Benzin; Avtomat (AT); Tam; 1 mod<br>III Restaylinq (F96/G06) [281] 2023–2026: Offroader / SUV, 5 qapı; Benzin; Avtomat (AT); Tam; 1 mod |
| X6 M Sport (9551) | 0 | II [45] 2014–2020: SUV Kupe; Benzin; Avtomat (AT); Tam; 1 mod |
| X7 (3520) | 0 | I (F91/F92/F93/G07) [32] 2019–2022: Offroader / SUV, 5 qapı; Benzin/Dizel; Avtomat (AT); Tam; 2 mod<br>I Restaylinq (F91/F92/F93/G07) [44] 2022–2026: Offroader / SUV, 5 qapı; Benzin/Dizel/Hibrid; Avtomat (AT); Tam; 3 mod |
| Z1 (5343) | 0 | I [32] 1988–1991: Rodster; Benzin; Mexaniki (MT); Arxa; 1 mod |
| Z3 (61) | 0 | I [32] 1995–2000: Kupe/Rodster; Benzin; Mexaniki (MT); Arxa; 2 mod<br>I Restaylinq [44] 2000–2002: Kupe/Rodster; Benzin; Mexaniki (MT); Arxa; 2 mod |
| Z3 M (2970) | 0 | I (E36) [32] 1997–2000: Kupe/Rodster; Benzin; Mexaniki (MT); Arxa; 2 mod<br>I Restaylinq (E36) [44] 2001–2002: Kupe/Rodster; Benzin; Mexaniki (MT); Arxa; 2 mod |
| Z4 (62) | 0 | I (E85/E86) [32] 2002–2005: Rodster; Benzin; Mexaniki (MT); Arxa; 1 mod<br>I Restaylinq (E85/E86) [44] 2005–2009: Kupe/Rodster; Benzin; Mexaniki (MT); Arxa; 2 mod<br>II (E89) [45] 2009–2013: Rodster; Benzin; Mexaniki (MT); Arxa; 1 mod<br>II Restaylinq (E89) [46] 2013–2017: Rodster; Benzin; Mexaniki (MT); Arxa; 1 mod<br>III (G29) [17] 2018–2022: Rodster; Benzin; Avtomat (AT); Arxa; 1 mod<br>III Restaylinq (G29) [281] 2022–2026: Kabriolet; Benzin; Avtomat (AT); Arxa; 1 mod |
| Z4 M (2971) | 0 | I (E85/E86) [32] 2006–2009: Kupe/Rodster; Benzin; Mexaniki (MT); Arxa; 2 mod |
| Z8 (64) | 0 | I (E52) [32] 2000–2003: Rodster; Benzin; Mexaniki (MT); Arxa; 1 mod |

### 02 (E10) — qrup id `413`, popular=None, sortOrder=None

| Model (id) | Elan | Nəsillər [gen id] illər: kuzov; yanacaq; qutu; ötürücü; mod sayı |
|---|---|---|
| 1602 (9230) | 0 | I [32] 1966–1977: Hetçbek, 3 qapı/Kabriolet/Kupe; Benzin; Mexaniki (MT); Arxa; 3 mod |
| 1802 (9231) | 0 | shard-da nəsil YOXDUR |
| 2002 (3541) | 0 | I [32] 1966–1977: Hetçbek, 3 qapı/Kupe; Benzin; Avtomat (AT)/Mexaniki (MT); Arxa; 7 mod |

### 1-series — qrup id `1`, popular=None, sortOrder=None

| Model (id) | Elan | Nəsillər [gen id] illər: kuzov; yanacaq; qutu; ötürücü; mod sayı |
|---|---|---|
| 114 (2949) | 0 | II (F20/F21) [45] 2011–2015: Hetçbek, 3 qapı/Hetçbek, 5 qapı; Benzin/Dizel; Mexaniki (MT); Arxa; 4 mod |
| 116 (23) | 0 | I (E81/E82/E87/E88) [32] 2004–2007: Hetçbek, 5 qapı; Benzin; Mexaniki (MT); Arxa; 1 mod<br>I Restaylinq (E81/E82/E87/E88) [44] 2007–2011: Hetçbek, 3 qapı/Hetçbek, 5 qapı; Benzin/Dizel; Mexaniki (MT); Arxa; 4 mod<br>II Restaylinq (F20/F21) [46] 2015–2017: Hetçbek, 3 qapı; Benzin/Dizel; Avtomat (AT)/Mexaniki (MT); Arxa; 3 mod<br>II Restaylinq 2 (F20/F21) [449] 2017–2020: Hetçbek, 3 qapı/Hetçbek, 5 qapı; Benzin/Dizel; Avtomat (AT)/Mexaniki (MT); Arxa; 6 mod |
| 118 (24) | 0 | I Restaylinq (E81/E82/E87/E88) [44] 2007–2011: Kabriolet; Benzin; Mexaniki (MT); Arxa; 1 mod<br>I Restaylinq 2 (E82/E88) [241] 2011–2013: Kabriolet; Benzin; Mexaniki (MT); Arxa; 1 mod<br>II Restaylinq (F20/F21) [46] 2015–2017: Hetçbek, 5 qapı; Benzin; Mexaniki (MT); Arxa; 1 mod<br>II (F52) [45] 2016–2019: Sedan; Benzin; Avtomat (AT); Ön; 1 mod<br>III (F40) [17] 2019–2024: Hetçbek, 5 qapı; Benzin/Dizel; Avtomat (AT)/Mexaniki (MT); Ön; 2 mod |
| 120 (25) | 0 | I Restaylinq (E81/E82/E87/E88) [44] 2007–2011: Kupe; Benzin; Mexaniki (MT); Arxa; 1 mod<br>I Restaylinq 2 (E82/E88) [241] 2011–2013: Kupe; Benzin/Dizel; Avtomat (AT)/Mexaniki (MT); Arxa; 3 mod<br>III Restaylinq (F52) [281] 2019–2024: Sedan; Benzin; Avtomat (Robot); Ön; 1 mod<br>IV (F70/G45) [18] 2024–2026: Hetçbek, 5 qapı; Benzin/Dizel; Avtomat (Robot); Ön; 2 mod |
| 123 (2951) | 0 | shard-da nəsil YOXDUR |
| 125 (783) | 0 | shard-da nəsil YOXDUR |
| 128 (5309) | 0 | shard-da nəsil YOXDUR |
| 130 (26) | 0 | I Restaylinq (E81/E82/E87/E88) [44] 2007–2011: Hetçbek, 3 qapı/Hetçbek, 5 qapı; Benzin; Avtomat (AT)/Mexaniki (MT); Arxa; 8 mod<br>I (E81/E82/E87/E88) [32] 2004–2007: Hetçbek, 5 qapı; Benzin; Avtomat (AT)/Mexaniki (MT); Arxa; 2 mod |
| 135 (2414) | 0 | shard-da nəsil YOXDUR |

### 2-Series Active Tourer — qrup id `405`, popular=None, sortOrder=None

| Model (id) | Elan | Nəsillər [gen id] illər: kuzov; yanacaq; qutu; ötürücü; mod sayı |
|---|---|---|
| 225e (9342) | 0 | II (G28/G87) [45] 2022–2026: Hetçbek, 5 qapı; Plug-in Hibrid; Avtomat (Robot); Tam; 1 mod |

### 2-series — qrup id `102`, popular=None, sortOrder=None

| Model (id) | Elan | Nəsillər [gen id] illər: kuzov; yanacaq; qutu; ötürücü; mod sayı |
|---|---|---|
| 214 (2957) | 0 | shard-da nəsil YOXDUR |
| 216 (2952) | 0 | I (F45) [10742] 2014–2018: Kompakt-Van; Benzin/Dizel; Avtomat (AT)/Mexaniki (MT); Ön; 2 mod<br>I (F46) [10741] 2015–2018: Kompakt-Van; Benzin/Dizel; Avtomat (AT)/Mexaniki (MT); Ön; 2 mod<br>I Restaylinq (F45) [10743] 2018–2021: Kompakt-Van; Benzin/Dizel; Avtomat (Robot)/Mexaniki (MT); Tam/Ön; 3 mod<br>I Restaylinq (F46) [10744] 2018–2022: Kompakt-Van; Benzin/Dizel; Avtomat (Robot)/Mexaniki (MT); Ön; 3 mod<br>II (F74) [45] 2024–2026: Sedan; Benzin; Avtomat (Robot); Ön; 1 mod |
| 218 (2953) | 0 | I (F2x) [32] 2014–2017: Kabriolet/Kupe; Benzin/Dizel; Avtomat (AT)/Mexaniki (MT); Arxa; 6 mod<br>I Restaylinq (F2x) [44] 2017–2021: Kabriolet/Kupe; Benzin/Dizel; Avtomat (AT)/Mexaniki (MT); Arxa; 6 mod<br>I Restaylinq (F2x) [44] 2019–2024: Sedan; Benzin/Dizel; Avtomat (AT)/Mexaniki (MT); Ön; 2 mod |
| 220 (2954) | 0 | II (U06) [45] 2021–2026: Kompakt-Van; Benzin/Dizel/Hibrid; Avtomat (Robot); Tam/Ön; 3 mod |
| 220d (9202) | 0 | shard-da nəsil YOXDUR |
| 225 (2958) | 0 | shard-da nəsil YOXDUR |
| 225L (9558) | 0 | shard-da nəsil YOXDUR |
| 228 (2955) | 0 | I Restaylinq (F2x) [44] 2019–2024: Sedan; Benzin; Avtomat (AT); Tam; 1 mod<br>I (F2x) [32] 2014–2017: Kupe; Benzin; Avtomat (AT); Tam; 1 mod |
| 230 (4916) | 0 | shard-da nəsil YOXDUR |
| 235 (2956) | 0 | shard-da nəsil YOXDUR |

### 6-series — qrup id `9`, popular=None, sortOrder=None

| Model (id) | Elan | Nəsillər [gen id] illər: kuzov; yanacaq; qutu; ötürücü; mod sayı |
|---|---|---|
| 620 (5323) | 0 | shard-da nəsil YOXDUR |
| 628 (5324) | 0 | I (E24) [32] 1975–1987: Kupe; Benzin; Mexaniki (MT); Arxa; 1 mod |
| 630 (43) | 0 | II (E63/E64) [45] 2003–2007: Kabriolet/Kupe; Benzin; Mexaniki (MT); Arxa; 2 mod<br>II Restaylinq (E63/E64) [46] 2007–2010: Kabriolet/Kupe; Benzin; Mexaniki (MT); Arxa; 2 mod<br>IV (G32) [18] 2017–2020: Liftbek; Benzin; Avtomat (AT); Arxa; 1 mod<br>IV Restaylinq (G32) [232] 2020–2023: Liftbek; Benzin; Avtomat (AT); Arxa; 1 mod |
| 630 GT (3423) | 0 | shard-da nəsil YOXDUR |
| 633 (5325) | 0 | shard-da nəsil YOXDUR |
| 635 (44) | 0 | I Restaylinq (E24) [44] 1987–1989: Kupe; Benzin; Mexaniki (MT); Arxa; 1 mod |
| 640 (1326) | 0 | III (F06/F13/F12) [17] 2011–2015: Kabriolet/Kupe/Sedan; Benzin/Dizel; Avtomat (AT); Arxa; 6 mod<br>III Restaylinq (F06/F13/F12) [281] 2015–2018: Kabriolet/Kupe/Sedan; Benzin/Dizel; Avtomat (AT); Arxa; 6 mod |
| 640 GT (4853) | 0 | shard-da nəsil YOXDUR |
| 645 (45) | 0 | shard-da nəsil YOXDUR |
| 650 (46) | 0 | III Restaylinq (F06/F13/F12) [281] 2015–2018: Kabriolet/Kupe/Sedan; Benzin; Avtomat (AT); Arxa/Tam; 6 mod<br>III (F06/F13/F12) [17] 2011–2015: Kabriolet/Kupe/Sedan; Benzin; Avtomat (AT); Arxa/Tam; 8 mod<br>II Restaylinq (E63/E64) [46] 2007–2010: Kabriolet/Kupe; Benzin; Avtomat (AT)/Avtomat (Robot)/Mexaniki (MT); Arxa; 6 mod<br>II (E63/E64) [45] 2003–2007: Kabriolet/Kupe; Benzin; Avtomat (AT)/Mexaniki (MT); Arxa; 4 mod |

### 8-series — qrup id `10`, popular=None, sortOrder=None

| Model (id) | Elan | Nəsillər [gen id] illər: kuzov; yanacaq; qutu; ötürücü; mod sayı |
|---|---|---|
| 830 (5328) | 0 | I (E31) [32] 1989–1999: Kupe; Benzin; Mexaniki (MT); Arxa; 1 mod |
| 840 (2968) | 0 | II (G14/G15/G16) [45] 2018–2022: Kabriolet/Kupe/Sedan; Benzin/Dizel; Avtomat (AT); Arxa/Tam; 6 mod<br>II Restaylinq (G14/G15/G16) [46] 2022–2026: Kabriolet/Kupe/Sedan; Benzin/Dizel; Avtomat (AT); Arxa/Tam; 6 mod |
| 850 (54) | 0 | I (E31) [32] 1989–1999: Kupe; Benzin; Avtomat (AT)/Mexaniki (MT); Arxa; 4 mod |

### XM-series — qrup id `351`, popular=None, sortOrder=None

| Model (id) | Elan | Nəsillər [gen id] illər: kuzov; yanacaq; qutu; ötürücü; mod sayı |
|---|---|---|
| XM (4583) | 0 | I (G09) [32] 2022–2026: Offroader / SUV, 5 qapı; Plug-in Hibrid; Avtomat (AT); Tam; 1 mod |
| XM 50e (8572) | 0 | shard-da nəsil YOXDUR |

### i3-series — qrup id `414`, popular=None, sortOrder=None

| Model (id) | Elan | Nəsillər [gen id] illər: kuzov; yanacaq; qutu; ötürücü; mod sayı |
|---|---|---|
| i3 (2851) | 0 | I (I01/F32/F33/F36) [32] 2013–2017: Hetçbek, 5 qapı; Elektro/Plug-in Hibrid; Avtomat (Reduktor); Arxa; 2 mod<br>I Restaylinq (I01) [44] 2017–2022: Hetçbek, 5 qapı; Elektro/Plug-in Hibrid; Avtomat (AT)/Avtomat (Reduktor); Arxa; 2 mod<br>II (G28/G87) [45] 2022–2026: Sedan; Elektro; Avtomat (Reduktor); Arxa; 1 mod<br>III [17] 2026–2026: Sedan; Elektro; Avtomat (Reduktor); Tam; 1 mod |

### i4-series — qrup id `415`, popular=None, sortOrder=None

| Model (id) | Elan | Nəsillər [gen id] illər: kuzov; yanacaq; qutu; ötürücü; mod sayı |
|---|---|---|
| i4 (4173) | 0 | G26 [9029] 2021–2026: Liftbek; Elektro; Avtomat (Reduktor); Tam; 1 mod<br>I (G26) [32] 2021–2026: Liftbek; Elektro; Avtomat (Reduktor); Arxa; 1 mod<br>I Restaylinq (G26) [44] 2024–2026: Liftbek; Elektro; Avtomat (Reduktor); Arxa; 1 mod |

### i5-series — qrup id `416`, popular=None, sortOrder=None

| Model (id) | Elan | Nəsillər [gen id] illər: kuzov; yanacaq; qutu; ötürücü; mod sayı |
|---|---|---|
| i5 (4817) | 0 | shard-da nəsil YOXDUR |

### i7-series — qrup id `417`, popular=None, sortOrder=None

| Model (id) | Elan | Nəsillər [gen id] illər: kuzov; yanacaq; qutu; ötürücü; mod sayı |
|---|---|---|
| i7 (4527) | 0 | I (G70) [32] 2022–2026: Sedan; Elektro; Avtomat (Reduktor); Arxa; 1 mod |
| i7 50 xDrive (9468) | 0 | I Restaylinq [44] 2026–2026: Sedan; Elektro; Avtomat (Reduktor); Tam; 1 mod |
| i7 60 xDrive (9469) | 0 | shard-da nəsil YOXDUR |
| i7 M70 (4975) | 0 | shard-da nəsil YOXDUR |
| i7 M70 xDrive (9470) | 0 | I Restaylinq [44] 2026–2026: Sedan; Elektro; Avtomat (Reduktor); Tam; 1 mod |

### i8-series — qrup id `418`, popular=None, sortOrder=None

| Model (id) | Elan | Nəsillər [gen id] illər: kuzov; yanacaq; qutu; ötürücü; mod sayı |
|---|---|---|
| i8 (2852) | 0 | I Restaylinq (F32/F33/F36/I12) [44] 2017–2020: Rodster; Plug-in Hibrid; Avtomat (AT); Tam; 1 mod |

## 5. Məlum qəribəliklər və keçmiş xətalar

1. **İlsiz nəsillər (həll: JSON 2026-10-19, DB hələ yox).** 25 nəsildə `yearsLabel` var idi, `yearFrom/yearTo` yox (328×5, 130×2, 228×2,
   324, 2002, 524, 545, XM, 650×4, 516, 850, 725×3, 430Xi, i7 M70 xDrive). `VehicleCatalogService.yearInRange` null-u "hər il" sayır,
   `computeYears` isə onları il siyahısına salmır → 5-series 2019-da "I Restaylinq (E12) 1976–1981", 7-series 2019-da E38 təklif olunurdu.
   3.json-da düzəldildi; DB-də eyni 25 sətir hələ NULL-dur (bax AGENT-LOG 2026-10-19).
2. **Eyni model daxilində təkrarlanan gen id (mənbə xüsusiyyəti):**
   - 218 (2953) gen `44`: "I Restaylinq (F2x)" 2017–2021 (Kupe/Kabriolet) **və** 2019–2024 (Sedan = Gran Coupe). DB yalnız birincini saxlayır,
     Sedan modifikasiyaları 2017–2021-in altına düşüb; 2022–2024 üçün 218 və bütün 2-series qrupu **heç nə təklif etmir**.
   - 315 (2966) gen `32`: "I" 1934–1937 **və** "I (E21)" 1975–1983. DB yalnız 1934–1937-ni saxlayır; 315 E21 (1975–1983) saytda yoxdur.
   Gen id mənbədən gəlir, JSON-da dəyişmək olmaz (paritet qırılar) — həll DB açarındadır (kod səviyyəsi).
3. **2026-10-17 importunun səssizcə sildiyi nəsillər** — X6 `45` II (F16) 2014–2020 və X6 M `281` III Restaylinq 2023–i.z.;
   2026-10-19 HEAD-dən bərpa olundu (DB-də onsuz da var idi). Səbəb ehtimalı: mənbənin nümunə modifikasiyası yeni "X6 M Sport" (9551,
   gen `45` "II" 2014–2020) modelinə keçib, X6-nın öz nümunəsi kəşfdə görünməyib. Canlı yoxlama gözləyir.
4. Təkrar görünən nəsillər (mənbədən): i4 — `9029` "G26" 2021–i.z. və `32` "I (G26)" 2021–i.z.; 5-series qrupunda 525 `2817` "E60/61"
   2003–2007 və 520 `19` "V (E60/E61)" 2003–2007 — diler eyni nəsli iki adla görür.
5. 520 (35) `24` VIII nəslində yeganə modifikasiya "525Li" (Çin LWB) — mənbə məlumatıdır. M5 G90 Universal "Hibrid", Sedan "Plug-in Hibrid"
   (mənbənin öz uyğunsuzluğu). 740 (50) gen `22` "VII" 2026–i.z. — 7-series qrupunda 735-in "VII (G70)" 2022–i.z. adı altında birləşir.
6. Mediada: X6 M gen `281` şəkli `catalog/photos/36515010450e9a4d9f14.jpg` diskdə yoxdur (media-agent).
7. Uncommitted import (2026-10-17) üzrə hökm — bax AGENT-LOG 2026-10-19.
