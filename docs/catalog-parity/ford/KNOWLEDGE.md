# Ford (make id `2`) — bilik bazası

_Sahib: `catalog-make-ford`. Son yeniləmə: 2026-10-19. Mənbə adı burada yazılmır — "mənbə" deyilir._
_Yenidən araşdırma etmədən bu faylı oxumaq kifayət etməlidir. Avtomatik siyahılar: `FACTS.md` (bizdə nə var), `NOTES.md` (mənbə ilə açıq fərqlər). Tarixçə: `AGENT-LOG.md`._

## 1. Qısa xülasə (2026-10-19)

| Göstərici | Dəyər |
|---|---|
| Shard `vehicle-generations/2.json` | 106 model, 390 nəsil, 1076 modifikasiya (`fetchedAt` 2026-07-15) — HEAD ilə eynidir, iş ağacında dəyişiklik yoxdur |
| `vehicle-catalog.json` → Ford `models` | 103 model (HEAD: 102; iş ağacında `Gran Torino` əlavə olunub) |
| DB (`vehicle_makes.id=12`, `legacy_source_id='2'`) | 103 model, 369 nəsil, 1018 modifikasiya (shard-dakı 103 modelə görə 376/1033 olmalı idi — fərq §5.1) |
| Picker (`/api/vehicle/makes/2/picker-models`) | 103 model, sıra: Fusion, Focus, Mustang, Escape, sonra əlifba |
| Bizim elanlar (`cars.make='Ford'`) | 8 aktiv: Transit 7, Mustang 1 (hamısında `generation_id`/`modification_id` boşdur) |
| Mənbə yoxlaması | Mərkəzi checker Ford-u hələ yoxlamayıb (`state.json`-da `2:*` qeydi 0) |

## 2. Model dəsti və mənbənin adlandırma qaydası

- **Qruplar (`modelGroups`)**: Ford-da seriya qrupu yoxdur. 5 qrup var, hamısı `id/name = null`: 4 populyar tək-model qrupu (`sortOrder` 1–4) + 1 qeyri-populyar "qalan hamısı" qrupu (99 model). Kuratorlu — **toxunulmur**.
- **Populyar sıra (kuratorlu, picker-də birinci)**: 1 `Fusion` (640) · 2 `Focus` (85) · 3 `Mustang` (88) · 4 `Escape` (637). DB-də də eyni (`vehicle_models.popular/sort_order`). İş ağacındakı importda bu sıra saxlanılıb (yalnız JSON-da açar sırası dəyişib).
- **Mənbə regional variantları ayrıca model kimi verir**: `Escort (North America)` 5270, `Focus (North America)` 5280, `Fusion (North America)` 5285, `Ranger (North America)` 5298. Eyni zamanda bəzi regional nəsillər əsas modelin içində "(US)" adı ilə qalır (Escort `I (US)`…`III Restaylinq (US)`, Granada `I (US)`/`II (US)`, Laser `I (US)`, Fairlane `VI (US)`/`VI (Argentina)`), Çin bazarı üçün "(China Market)"/"(China)" (Escape IV, Territory CX, Tourneo Custom, Transit Custom).
- **Diqqət — `Fusion` (populyar #1) Avropa hetçbekidir (2002–2012)**. Azərbaycanda satılan Fusion-ların çoxu ABŞ sedanıdır (2013–2020, hibrid/plug-in) — o, mənbədə `Fusion (North America)` (5285) altındadır və populyar deyil. Eyni hal `Focus` / `Focus (North America)` üçün. Kuratorlu sıra sahibin qərarıdır — təklif §7-də.
- **Trim/performans versiyaları ayrıca model**: `Fiesta ST` 5279, `Focus RS` 5281, `Focus ST` 5282, `Mondeo ST` 5296, `Mustang Mach-E` 4166 (EV krossover), `Bronco Sport` 4086, `Bronco-II` 5263, `Explorer Sport Trac` 5273, `Equator Sport` 5269, `Taurus X` 5300, `Grand C-Max` 3283, `LTD`/`LTD Country Squire`/`LTD Crown Victoria` (Country Squire / Crown Victoria-dan ayrı).
- **Shard-da var, picker/DB-də YOX (mənbənin minik elan kataloqunda yoxdur)**: `Econoline` 2399, `Transit` 91, `Transit Connect` 5305, `Transit Custom` 8054. `vehicle-catalog.json`-un heç bir git versiyasında (2026-07-10-dan bəri) bunlar olmayıb. Mənbənin axtarış siyahısında (`vehicle-picker-suggestions.json`) `Econoline`, `Cargo` var — yəni mənbə bu kommersiya modellərini başqa bölmədə saxlayır. **Bizim 7 aktiv Transit elanımız bu modelə istinad edir** (§4).
- **`Gran Torino` 9564**: mənbənin elan kataloqunda yeni çıxıb (iş ağacındakı import), DB-yə də yazılıb (`vehicle_models.id=9030`, 0 nəsil), amma shard-da nəsil məlumatı yoxdur → picker-də görünür, profil boşdur (`years: []`, yalnız 6 ümumi kuzov). Diler onu seçib il seçə bilmir. Canlı yoxlama lazımdır.
- Picker cavabında hər model `"suggested": true` gəlir (suggestions faylı əsasında) — Ford üçün təsiri yoxdur.

## 3. Ümumi data qaydaları (Ford üçün müşahidə)

- Mənbənin **nəsil id-ləri şablon id-lərdir**, unikal nəsil id-si deyil: `32`=I, `44`=I Restaylinq, `241`=I Restaylinq 2, `45`=II, `46`=II Restaylinq, `17`=III, `281`=III Restaylinq, `18`=IV, `232`=IV Restaylinq, `19`=V, `234`=V Restaylinq, `264`=V Restaylinq 2, `20`=VI, `21`=VI Restaylinq, `22`=VII … Ona görə **bir modeldə iki nəsil eyni id-ni paylaşa bilir** (§5.1).
- Modifikasiya id-ləri də bəzən iki nəsil arasında paylaşılır (Escape IV ↔ IV (China Market) — eyni 5 mod; Territory CX (China) ↔ CX — eyni 3 mod; Fairlane, Granada — qismən).
- "i.z." (istehsalda) = `yearTo: 2026`. Equator/Equator I Restaylinq/Evos `yearTo` 2026 açıq yazılıb (i.z. deyil) — mənbədən belədir.
- Mənbə kataloqu modifikasiya baxımından **seyrəkdir** (çox nəsildə 1–3 mod). Məs. Mustang VI Restaylinq (2017–2022) yalnız `2.3/310 MT` təklif edir; bizim 2017 Mustang elanı isə `AT, 317 a.g.`. Elan nəsil/mod id-siz olduğu üçün indi problem yoxdur, amma redaktədə kaskad AT təklif etməyəcək.
- `vehicle-model-specs.json`-da 64 Ford modeli üçün model-səviyyəli spesifikasiya var; f8cb5211-dən sonra servis onları yalnız real modu olmayan nəsillərə tətbiq edir. Ford-da modsuz nəsil yoxdur → specs Ford profilinə təsir etmir (yoxlandı: API = JSON, §5).
- Ötürücü (`gearName`) dəyərləri: Ön, Arxa, Tam — cədvəllərdə "Ötürücü" sütunu.

## 4. Bizim elanlar və SEO hub-lar (təsir analizi üçün)

`SELECT model, count(*) FROM cars WHERE make='Ford' GROUP BY 1` (2026-10-19):

| Model | Elan | İllər | Qeyd |
|---|---|---|---|
| Transit | 7 (ACTIVE) | 1998, 2006, 2007×2, 2008×2, 2011 | Kuzov: Furqon/Mikroavtobus/Yük maşını, hamısı DIESEL MANUAL. Model picker-də yoxdur → redaktədə kaskad Transit-i seçə bilməz. Hub `/elanlar/marka/ford/transit` (count 7) işləyir. |
| Mustang | 1 (ACTIVE) | 2017 | Kupe, AT, 2.3/317. Hub `/elanlar/marka/ford/mustang` işləyir. |
| digər 101 model | 0 | — | Hub yoxdur (`/api/seo/hubs/make/ford/fusion` → 404; frontend `noindex` ilə boş səhifə). |

- SEO hub-lar `cars` cədvəlindən qurulur (`SeoController /api/seo/hubs/make/{make}/{model}`), kataloqdan asılı deyil → kataloq dəyişikliyi hub-ları silmir.
- Saxlanmış filtr cədvəli DB-də yoxdur (`*saved*`/`*search*` cədvəli tapılmadı).
- Elanlarda `generation_id`/`modification_id` boşdur → nəsil id-si dəyişikliyi mövcud elanları sındırmır.

## 5. Məlum problemlər / quirk-lər

### 5.1 SAYT (B1) — dublikat nəsil id-si: nəsil itir, modifikasiyalar qarışır (KOD BAĞI)
- **Kök səbəb**: `backend/src/main/java/com/cars/vehicle/VehicleCatalogBackfillRunner.java` (~sətir 357–376) nəsli `model.getId() + ":" + genEntry.getId()` açarı ilə yaradır; ikinci eyni-id-li nəsil yeni sətir yaratmır, birincini `findByModelIdAndLegacySourceId` ilə götürür və **öz modifikasiyalarını birinci nəslə yazır**. DB-də `uq_vehicle_generations_model_legacy (model_id, legacy_source_id)` unikallığı da buna məcbur edir. Paylaşılan mod id-ləri isə `existingModificationIds` ilə tamamilə atlanır. API profili DB-dən oxuyur (`loadGenerationsFromDatabase`).
- **Ford-da təsir** (7 nəsil itib, 15 mod):
  | Model | Saxlanan nəsil (id) | İtən nəsil | Saytda görünən səhv |
  |---|---|---|---|
  | Escort 83 | III (17) 1980–1986 | III (US) 1996–2002 | 1980–86 "III" seçəndə Sedan/Universal 2.0/112 təklif olunur; 1996–2002 üçün "III (US)" ümumiyyətlə yoxdur |
  | Escape 637 | IV (18) 2019–2022 | IV (China Market) 2019–i.z. | China Market nəsli yoxdur |
  | F-150 874 | IX (213) 1991–1996 | IX (4) 1992–1996 | "IX" seçəndə "bir yarım kabin" 4.9/145 də təklif olunur |
  | Fairlane 5275 | VI (US) (20) 1968–1969 | VI (Argentina) 1969–1981 | 1971–1981 illər üçün heç bir nəsil yoxdur |
  | Granada 1293 | I (32) 1972–1977, II (45) 1977–1985 | I (US) 1975–1980, II (US) 1980–1982 | US nəsilləri yoxdur, onların modları Avropa nəsillərinə qarışır |
  | Territory 5301 | CX (China) (9149) 2018–2023 | CX 2022–i.z. | 2024–2026 üçün Territory nəsli yoxdur |
- **Repro**: `curl 'http://localhost:8080/api/vehicle/makes/2/models/83/profile?year=1983&generationId=17'` → kateqoriyalarda `Sedan`, `Universal, 5 qapı` (JSON-da Escort III yalnız `Hetçbek, 3 qapı`). `…/83/profile?year=1998` → nəsillərdə "III (US)" yoxdur.
- **Bütün markalarda**: 26 marka, 40 model, 46 itən nəsil (Ford 7, Dodge 4, Kia 4, Nissan 3, …) — `catalog-agent`-ə aid kod düzəlişi.
- **Niyə data ilə düzəltmirik**: id-ləri dəyişmək mənbə id-lərindən ayrılmaq deməkdir; checker nəsilləri id ilə uyğunlaşdırır və növbəti import geri yazacaq. Düzgün həll kodda: nəsil açarı `(legacyId, name, yearFrom)` olmalı (və ya importer sintetik unikal id yaratmalı + checker uyğunlaşdırması).

### 5.2 Country Squire V/VI illəri (mənbədən gəlir)
- `V (19) 1690 – 1694`, `VI (20) 1695 – 1968` — açıq-aşkar yazı səhvi (real: ~1960–1964 / 1965–1968). Bütün git versiyalarında (2026-07-12-dən) belədir → mənbədən gəlir. Nəticə: picker Country Squire üçün 1690…1968 il siyahısı verir (279 il) və 1962 seçəndə "VI" çıxır.
- Mənbədə də belədirsə — parity tələbi ilə saxlanılır, amma istifadəçi üçün pisdir; sahib qərar verməlidir. Canlı yoxlama lazımdır.

### 5.3 Üst-üstə düşən nəsillər (mənbədə belədir, təsdiq üçün canlı yoxlama)
- Fusion: `I 2002–2012` və `I Restaylinq 2005–2012` (I 2005-də bitməli idi) — 2005–2012 hər il üçün 2 nəsil.
- Escape: `I Restaylinq 2 2007–2012` və `II 2007–2012` eyni illər.
- Mustang: `I 1964–1973` bütün restaylinqləri əhatə edir; `V Restaylinq 2009–2014` + `V Restaylinq 2 2011–2014`; `III 1978–1986` + `III Restaylinq 1982–1986`.
- Mondeo: `IV 2007–2010` və ardınca `III Restaylinq 2010–2015` (ad qarışıqdır — mənbə adı).
- Ranger: `IV 2015–2022` və `T6 Restaylinq 2 2018–2022`.
- Transit Courier: `I 2014–2023` və `I Restaylinq 2018–i.z.`
- Focus: hər restaylinq bir il üst-üstə (II 2004–2008 / II R 2007–2011 …) — normaldır.

### 5.3a B2 — shard düzəlişi sayta özü-özünə çatmır
- API nəsil/modifikasiyaları DB-dən oxuyur (`VehicleCatalogService.loadGenerationsForMake` → `loadGenerationsFromDatabase`), `VehicleCatalogBackfillRunner` isə yalnız **əlavə edir** (mövcud `legacy_source_id`-ni atlayır, yenilə/sil etmir). Yəni `2.json`-da il/ad düzəlişi DB resync olmadan sayta düşmür. Heç bir maddə yalnız JSON əsasında "düzəldi" sayılmamalıdır — API ilə yoxla.
- 2026-10-19 vəziyyəti: shard-dakı 103 picker modeli üçün API = JSON (dublikat-id nəsilləri istisna, §5.1).

### 5.3b B5 — importer hər kuzov×yanacaq×qutu üçün yalnız bir modifikasiya tapır
- Ford shard-da modifikasiyalar seyrəkdir; mühərrik/ötürücü variantları itir. Sübut (elanlardan çıxarılmış `vehicle-model-specs.json` variantları + `cars` cədvəli, populyar modellər):
  | Model | Real elanlarda olan, kataloqda olmayan (yanacaq / cc / a.g. / qutu) |
  |---|---|
  | Mustang 88 | **bizim elan #78: 2017, AT, 2300 cc, 317 a.g.** — API 2017 üçün yalnız `Mexaniki (MT)` verir (VI 2.3/309 MT, VI Restaylinq 2.3/310 MT). Həmçinin 3.7/305 AT, 3.7/309 AT (2011–2014) yoxdur; VI/VI R/VII-də 5.0 V8 ümumiyyətlə yoxdur |
  | Focus 85 | 1.0/123 AT, 1.0/125 AT, 1.5/182 AT, 1.6/100 AT, 1.6/125 robot, 2.0/130 AT, 2.0/150 robot |
  | Escape 637 | 3.0/240 AT (V6) |
  | Fusion 640 | 1.4/80 robot, 1.6/101 AT |
- Nəticə: bu modellərdə diler real konfiqurasiyanı seçə bilmir. Mənbədə həmin variantlar varmı — canlı yoxlama lazımdır (mənbə trafiki dayandırılıb).

### 5.4 Keçmiş baqlar
- 2026-10-18: f8cb5211 — model-səviyyəli specs-in yanacaqları bütün nəsillərə yayılırdı. Ford-da modsuz nəsil olmadığı üçün indiki halda təsir yoxdur (2026-10-19 API=JSON yoxlaması).
- 2026-10-18/19: 6fbffaa9 — import kuratorlu populyar sıranı saxlayır; Ford-da sıra qorunub.

## 6. Model-nəsil cədvəli (shard `2.json`, 2026-10-19)

Sıra: əvvəl populyar (1–4), sonra əlifba. "Mühərrik" = litr/a.g.; EV = elektrik. Ətraflı tam siyahı və kuzov adları üçün `FACTS.md`.
nbə id-ləridir (`legacy_source_id`) — id dəyişmək mobil keşdəki seçimləri qırar.
- JSON düzəlişi DB-yə avtomatik keçmir (§2.2) — hər data düzəlişi üçün "DB sync addımı" ayrıca planlaşdırılmalıdır.

## 7. Model × nəsil cədvəli (shard = DB, 2026-10-19)

Populyar 5 əvvəl, sonra əlifba. "Elan" = `SELECT model, count(*) FROM cars WHERE make='Chevrolet'`. Qısaltmalar: Hb=Hetçbek, Univ=Universal.


### Fusion (`640`) — 2 nəsil, 2002–2012 — popular #1
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 2002 – 2012 | Hb 5 qapı | Benzin, Dizel | Ön | (Robot), Mexaniki (MT) | 3 | 1.4/80, 1.4/68, 1.4/68 |
| I Restaylinq (44) | 2005 – 2012 | Hb 5 qapı | Benzin, Dizel | Ön | (Robot), Mexaniki (MT) | 3 | 1.2/75, 1.4/68, 1.4/68 |

### Focus (`85`) — 8 nəsil, 1998–2026 — popular #2
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1998 – 2001 | Hb 3 qapı Hb 5 qapı Sedan Univ. 5 qapı | Benzin, Dizel | Ön | (AT), Mexaniki (MT) | 12 | 1.4/75, 1.8/75, 1.8/90 |
| I Restaylinq (44) | 2001 – 2005 | Hb 3 qapı Hb 5 qapı Sedan Univ. 5 qapı | Benzin, Dizel | Ön | (AT), Mexaniki (MT) | 12 | 1.4/75, 1.8/75 |
| II (45) | 2004 – 2008 | Hb 3 qapı Hb 5 qapı Kabriolet Sedan Univ. 5 qapı | Benzin, Dizel | Ön | (AT), (Variator), Mexaniki (MT) | 19 | 1.4/80, 1.6/90, 1.6/109, 1.6/100, 2.0/136 |
| II Restaylinq (46) | 2007 – 2011 | Hb 3 qapı Hb 5 qapı Kabriolet Sedan Univ. 5 qapı | Benzin, Dizel | Ön | (Robot), Mexaniki (MT) | 14 | 1.4/80, 1.6/90, 1.6/100, 2.0/110, 2.0/136 |
| III (17) | 2010 – 2015 | Hb 5 qapı Sedan Univ. 5 qapı | Benzin, Dizel, Elektro, Qaz | Ön | (Reduktor), (Robot), Mexaniki (MT) | 11 | EV/145, 1.0/100, 1.6/95, 1.6/115, 2.0/115 |
| III Restaylinq (281) | 2014 – 2019 | Hb 5 qapı Sedan Univ. 5 qapı | Benzin, Dizel, Elektro, Qaz | Ön | (Reduktor), (Robot), Mexaniki (MT) | 12 | EV/145, 1.0/100, 1.5/95, 1.5/120, 1.6/117 |
| IV (18) | 2018 – 2021 | Hb 5 qapı Sedan Univ. 5 qapı | Benzin, Dizel | Ön | (AT), Mexaniki (MT) | 9 | 1.0/85, 1.0/100, 1.5/95, 1.5/120, 1.5/95, 1.5/120 |
| IV Restaylinq (232) | 2021 – i.z. | Hb 5 qapı Univ. 5 qapı | Benzin, Dizel, Hibrid | Ön | (AT), (Robot), Mexaniki (MT) | 10 | 1.0/100, 1.0/125, 1.5/120, 1.5/95 |

### Mustang (`88`) — 16 nəsil, 1964–2026 — popular #3
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1964 – 1973 | Fastbek Kabriolet Kupe | Benzin | Arxa | Mexaniki (MT) | 3 | 2.8/102, 3.3/120 |
| I Restaylinq (44) | 1966 – 1968 | Fastbek Kabriolet Kupe | Benzin | Arxa | Mexaniki (MT) | 3 | 3.3/115 |
| I Restaylinq 2 (241) | 1968 – 1970 | Fastbek Kabriolet Kupe | Benzin | Arxa | Mexaniki (MT) | 3 | 3.3/115 |
| I Restaylinq 3 (292) | 1970 – 1973 | Fastbek Kabriolet Kupe | Benzin | Arxa | Mexaniki (MT) | 3 | 4.1/94 |
| II (45) | 1974 – 1978 | Hb 3 qapı Kupe | Benzin | Arxa | Mexaniki (MT) | 2 | 2.3/89 |
| III (17) | 1978 – 1986 | Hb 3 qapı Kabriolet Kupe | Benzin | Arxa | Mexaniki (MT) | 3 | 2.3/86, 4.9/228 |
| III Restaylinq (281) | 1982 – 1986 | Hb 3 qapı Kabriolet Kupe | Benzin | Arxa | (AT), Mexaniki (MT) | 3 | 2.3/88, 2.3/145 |
| III Restaylinq 2 (296) | 1986 – 1993 | Hb 3 qapı Kabriolet Kupe | Benzin | Arxa | Mexaniki (MT) | 3 | 2.3/88, 2.3/105 |
| IV (18) | 1993 – 1998 | Kabriolet Kupe | Benzin | Arxa | Mexaniki (MT) | 2 | 3.8/147 |
| IV Restaylinq (232) | 1998 – 2004 | Kabriolet Kupe | Benzin | Arxa | Mexaniki (MT) | 2 | 3.8/152, 3.8/190 |
| V (19) | 2004 – 2008 | Kabriolet Kupe | Benzin | Arxa | Mexaniki (MT) | 2 | 4.0/210 |
| V Restaylinq (234) | 2009 – 2014 | Kabriolet Kupe | Benzin | Arxa | Mexaniki (MT) | 2 | 3.7/309 |
| V Restaylinq 2 (264) | 2011 – 2014 | Kabriolet Kupe | Benzin | Arxa | Mexaniki (MT) | 2 | 3.7/305 |
| VI (20) | 2014 – 2017 | Kabriolet Kupe | Benzin | Arxa | Mexaniki (MT) | 2 | 2.3/309 |
| VI Restaylinq (21) | 2017 – 2022 | Kabriolet Kupe | Benzin | Arxa | Mexaniki (MT) | 2 | 2.3/310 |
| VII (22) | 2022 – i.z. | Kabriolet Kupe | Benzin | Arxa | (AT) | 2 | 2.3/310 |

### Escape (`637`) — 9 nəsil, 2000–2026 — popular #4; dublikat nəsil id: 18
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 2000 – 2004 | SUV 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 2.0/129 |
| I Restaylinq (44) | 2004 – 2007 | SUV 5 qapı | Benzin, Hibrid | Ön | (Variator), Mexaniki (MT) | 2 | 2.3/155, 2.3/157 |
| I Restaylinq 2 (241) | 2007 – 2012 | SUV 5 qapı | Benzin | Tam | (AT) | 1 | 2.3/145 |
| II (45) | 2007 – 2012 | SUV 5 qapı | Benzin, Hibrid | Ön | (Variator), Mexaniki (MT) | 2 | 2.3/145, 2.3/155 |
| III (17) | 2012 – 2015 | SUV 5 qapı | Benzin | Ön | (AT) | 1 | 1.6/178 |
| III Restaylinq (281) | 2015 – 2019 | SUV 5 qapı | Benzin | Ön | (AT) | 1 | 1.5/182 |
| IV (18) | 2019 – 2022 | SUV 5 qapı | Benzin, Hibrid, Plug-in Hibrid | Tam, Ön | (AT), (Variator) | 5 | 1.5/170, 1.5/180, 2.0/248, 2.5/200, 2.5/209 |
| IV (China Market) (18) | 2019 – i.z. | SUV 5 qapı | Benzin, Hibrid, Plug-in Hibrid | Tam, Ön | (AT), (Variator) | 5 | 1.5/170, 1.5/180, 2.0/248, 2.5/200, 2.5/209 |
| IV Restaylinq (232) | 2023 – i.z. | SUV 5 qapı | Benzin, Hibrid, Plug-in Hibrid | Ön | (AT), (Variator) | 3 | 1.5/180, 2.5/210, 2.5/192 |

### Aerostar (`1219`) — 2 nəsil, 1985–1997
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1985 – 1992 | Furqon Minivan | Benzin | Arxa | Mexaniki (MT) | 2 | 2.3/100 |
| I Restaylinq (44) | 1992 – 1997 | Furqon Minivan | Benzin | Arxa | Mexaniki (MT) | 2 | 3.0/145 |

### Anglia (`8046`) — 2 nəsil, 1948–1968
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| II E494A (10009) | 1948 – 1953 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1 | 0.9/23 |
| 105E (9138) | 1959 – 1968 | Furqon Kupe Univ. 3 qapı | Benzin | Arxa | Mexaniki (MT) | 3 | 1.0/39 |

### Aspire (`5262`) — 1 nəsil, 1993–1997
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1993 – 1997 | Hb 3 qapı Hb 5 qapı | Benzin | Ön | Mexaniki (MT) | 2 | 1.3/64 |

### B-MAX (`4731`) — 1 nəsil, 2012–2018
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 2012 – 2018 | Kompakt-Van | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 1.0/100, 1.5/75 |

### Bronco (`567`) — 6 nəsil, 1966–2026
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1966 – 1977 | SUV 3 qapı SUV açıq Pikap tək kabin | Benzin | Arxa | (AT) | 3 | 4.7/200 |
| II (45) | 1978 – 1979 | SUV 3 qapı | Benzin | Arxa | (AT) | 1 | 5.8/210 |
| III (17) | 1980 – 1986 | SUV 3 qapı | Benzin | Arxa | Mexaniki (MT) | 1 | 5.8/210 |
| IV (18) | 1987 – 1991 | SUV 3 qapı | Benzin | Arxa | Mexaniki (MT) | 1 | 4.9/170 |
| V (19) | 1992 – 1996 | SUV 3 qapı | Benzin | Tam | Mexaniki (MT) | 1 | 4.9/185 |
| VI (U275) (20) | 2020 – i.z. | SUV 3 qapı SUV 5 qapı | Benzin | Tam | Mexaniki (MT) | 2 | 2.3/305, 2.3/275 |

### Bronco Sport (`4086`) — 2 nəsil, 2020–2026
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (CX430) (32) | 2020 – i.z. | SUV 5 qapı | Benzin | Tam | (AT) | 1 | 1.5/181 |
| I Restaylinq (44) | 2024 – i.z. | SUV 5 qapı | Benzin | Tam | (AT) | 1 | 1.5/180 |

### Bronco-II (`5263`) — 1 nəsil, 1984–1990
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1984 – 1990 | SUV 3 qapı | Benzin, Dizel | Arxa, Tam | Mexaniki (MT) | 2 | 2.3/87, 2.8/115 |

### C-MAX (`1207`) — 4 nəsil, 2003–2019
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 2003 – 2007 | Kompakt-Van | Benzin, Dizel | Ön | (Robot), (Variator), Mexaniki (MT) | 4 | 1.6/90, 1.6/109, 1.6/103, 2.0/136 |
| I Restaylinq (44) | 2007 – 2010 | Kompakt-Van | Benzin, Dizel | Ön | (Robot), Mexaniki (MT) | 3 | 1.6/90, 1.6/100, 2.0/110 |
| II (45) | 2010 – 2015 | Kompakt-Van | Benzin, Dizel, Hibrid | Ön | (Robot), (Variator), Mexaniki (MT) | 4 | 1.0/100, 1.6/95, 2.0/115, 2.0/191 |
| II Restaylinq (46) | 2015 – 2019 | Kompakt-Van | Benzin, Dizel | Ön | (Robot), Mexaniki (MT) | 3 | 1.0/100, 1.5/95, 1.5/120 |

### Capri (`527`) — 4 nəsil, 1969–2026
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1969 – 1974 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1 | 1.3/50 |
| II (45) | 1974 – 1977 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1 | 1.3/54 |
| III (17) | 1978 – 1987 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1 | 1.3/54 |
| IV (18) | 2024 – i.z. | SUV 5 qapı | Elektro | Arxa | (Reduktor) | 1 | EV/286 |

### Consul (`5264`) — 1 nəsil, 1972–1976
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1972 – 1976 | Kupe Sedan Univ. 5 qapı | Benzin | Arxa | Mexaniki (MT) | 3 | 1.7/75 |

### Contour (`543`) — 2 nəsil, 1994–2000
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1994 – 1997 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 2.0/125 |
| I Restaylinq (44) | 1997 – 2000 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 2.0/131 |

### Cortina (`7930`) — 5 nəsil, 1962–1982
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| Mark I (4199) | 1962 – 1966 | Sedan Univ. 5 qapı | Benzin | Arxa | Mexaniki (MT) | 2 | 1.2/49, 1.5/60 |
| Mark II (4200) | 1966 – 1970 | Kupe Sedan Univ. 5 qapı | Benzin | Arxa | Mexaniki (MT) | 3 | 1.3/63, 1.6/76 |
| III (17) | 1970 – 1976 | Pikap tək kabin Sedan Univ. 5 qapı | Benzin | Arxa | Mexaniki (MT) | 3 | 1.3/58 |
| Mark IV (4202) | 1976 – 1979 | Kupe Pikap tək kabin Sedan Univ. 5 qapı | Benzin | Arxa | Mexaniki (MT) | 4 | 1.3/61, 1.6/74 |
| Mark V (5537) | 1979 – 1982 | Kupe Pikap tək kabin Sedan Univ. 5 qapı | Benzin | Arxa | Mexaniki (MT) | 4 | 1.3/61, 1.6/74 |

### Cougar (`1431`) — 1 nəsil, 1998–2002
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1998 – 2002 | Kupe | Benzin | Ön | Mexaniki (MT) | 1 | 2.0/131 |

### Country Squire (`8047`) — 6 nəsil, 1690–1968
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| V (19) | 1690 – 1694 | Univ. 5 qapı | Benzin | Arxa | Mexaniki (MT) | 1 | 3.7/135 |
| VI (20) | 1695 – 1968 | Univ. 5 qapı | Benzin | Arxa | Mexaniki (MT) | 1 | 3.9/150 |
| I (32) | 1950 – 1951 | Univ. 3 qapı | Benzin | Arxa | Mexaniki (MT) | 1 | 3.7/95 |
| II (45) | 1952 – 1954 | Univ. 5 qapı | Benzin | Arxa | Mexaniki (MT) | 1 | 3.7/117 |
| III (17) | 1955 – 1956 | Univ. 5 qapı | Benzin | Arxa | Mexaniki (MT) | 1 | 3.7/120 |
| IV (18) | 1957 – 1959 | Univ. 5 qapı | Benzin | Arxa | Mexaniki (MT) | 1 | 3.7/144 |

### Courier (`778`) — 2 nəsil, 1991–2013
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1991 – 2002 | Furqon Kompakt-Van | Benzin, Dizel | Ön | Mexaniki (MT) | 4 | 1.3/60, 1.8/60 |
| II (BR) (45) | 1998 – 2013 | Pikap tək kabin | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 1.4/74, 1.8/59 |

### Crown Victoria (`912`) — 2 nəsil, 1992–2011
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1992 – 1997 | Sedan | Benzin | Arxa | (AT) | 1 | 4.6/193 |
| II (45) | 1997 – 2011 | Sedan | Benzin | Arxa | (AT) | 1 | 4.6/223 |

### Custom (`5265`) — 3 nəsil, 1949–1981
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1949 – 1955 | Kabriolet Kupe Sedan Univ. 3 qapı | Benzin | Arxa | Mexaniki (MT) | 4 | 3.7/95 |
| II (45) | 1957 – 1959 | Sedan Univ. 3 qapı | Benzin | Arxa | Mexaniki (MT) | 2 | 3.7/146 |
| III (17) | 1964 – 1981 | Kupe Sedan Univ. 5 qapı | Benzin | Arxa | (AT), Mexaniki (MT) | 3 | 3.9/150, 5.8/165, 6.4/269 |

### Econoline (`2399`) — 5 nəsil, 1968–2007 — picker-də YOXDUR (vehicle-catalog.json/DB-də yoxdur)
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| II (45) | 1968 – 1974 | Minivan | Benzin | Arxa | Mexaniki (MT) | 1 | 4.9/220 |
| III (17) | 1975 – 1992 | Minivan | Benzin, Dizel | Arxa | (AT) | 2 | 4.9/145, 7.3/180 |
| IV (18) | 1992 – 1996 | Furqon Minivan | Benzin, Dizel | Arxa | (AT) | 4 | 4.2/193, 7.3/215 |
| IV Restaylinq (232) | 1997 – 2003 | Furqon Minivan | Benzin, Dizel | Arxa | (AT) | 4 | 4.2/193, 7.3/215 |
| IV Restaylinq 2 (622) | 2003 – 2007 | Furqon Minivan | Benzin, Dizel | Arxa | (AT) | 4 | 4.2/193, 7.3/215 |

### Econovan (`5266`) — 4 nəsil, 1979–2005
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1979 – 1983 | Minivan | Benzin | Arxa | Mexaniki (MT) | 1 | 1.6/70 |
| II (45) | 1983 – 1996 | Minivan | Benzin, Dizel | Arxa | Mexaniki (MT) | 2 | 1.4/60, 2.2/70 |
| II Restaylinq (46) | 1996 – 1999 | Minivan | Benzin | Arxa | Mexaniki (MT) | 1 | 2.0/81 |
| III (17) | 1999 – 2005 | Minivan | Benzin, Dizel | Arxa | Mexaniki (MT) | 2 | 1.8/90, 2.2/79 |

### Ecosport (`399`) — 4 nəsil, 2003–2023
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 2003 – 2007 | SUV 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 1.0/95, 1.4/68 |
| I Restaylinq (44) | 2007 – 2012 | SUV 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 1.0/95, 1.4/68 |
| II (45) | 2014 – 2018 | SUV 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 1.0/125, 1.5/90 |
| II Restaylinq (46) | 2017 – 2023 | SUV 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 1.0/125, 1.5/100 |

### Edge (`714`) — 5 nəsil, 2006–2026
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (U387) (32) | 2006 – 2010 | SUV 5 qapı | Benzin | Ön | (AT) | 1 | 3.5/265 |
| I Restaylinq (U387) (44) | 2010 – 2015 | SUV 5 qapı | Benzin | Ön | (AT) | 1 | 2.0/240 |
| II (45) | 2015 – 2018 | SUV 5 qapı | Benzin, Dizel | Tam, Ön | (AT), (Robot), Mexaniki (MT) | 3 | 2.0/180, 2.0/210, 2.0/245 |
| II Restaylinq (46) | 2018 – i.z. | SUV 5 qapı | Benzin, Dizel | Tam, Ön | (AT) | 2 | 2.0/150, 2.0/245 |
| III (17) | 2023 – i.z. | SUV 5 qapı | Benzin, Hibrid | Ön | (AT), (Variator) | 2 | 2.0/252, 2.0/275 |

### Eifel (`5267`) — 2 nəsil, 1935–1939
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1935 – 1936 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1 | 1.2/34 |
| I Restaylinq (44) | 1936 – 1939 | Kabriolet Kupe | Benzin | Arxa | Mexaniki (MT) | 2 | 1.2/34 |

### Equator (`5268`) — 2 nəsil, 2021–2026
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I Restaylinq (44) | 2024 – 2026 | SUV 5 qapı | Benzin | Ön | (Variator) | 1 | 1.5/368 |
| I (32) | 2021 – 2026 | SUV 5 qapı | Benzin | Ön | (Robot) | 1 | 2.0/224 |

### Equator Sport (`5269`) — 1 nəsil, 2021–2026
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 2021 – i.z. | SUV 5 qapı | Benzin | Ön | (Robot) | 1 | 1.5/170 |

### Escort (`83`) — 17 nəsil, 1968–2023 — dublikat nəsil id: 17
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| Mk I (258) | 1968 – 1976 | Kupe Sedan Univ. 3 qapı | Benzin | Arxa | Mexaniki (MT) | 3 | 1.1/39, 1.1/44, 1.3/57 |
| Mk II (259) | 1973 – 1981 | Sedan Univ. 3 qapı | Benzin | Arxa | Mexaniki (MT) | 2 | 1.0/45, 1.3/54 |
| III (17) | 1980 – 1986 | Hb 3 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 1.1/50, 1.6/54 |
| Mk III (260) | 1980 – 1986 | Hb 5 qapı Kabriolet Univ. 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 5 | 1.1/50, 1.3/69, 1.6/54 |
| I (US) (32) | 1981 – 1985 | Liftbek Univ. 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 4 | 1.6/65, 1.6/70, 2.0/52 |
| I Restaylinq (US) (44) | 1985 – 1988 | Hb 3 qapı Liftbek Univ. 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 6 | 1.9/86, 2.0/52 |
| IV (18) | 1986 – 1990 | Hb 3 qapı Hb 5 qapı Kabriolet Univ. 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 7 | 1.1/50, 1.3/60, 1.4/73, 1.6/54 |
| I Restaylinq 2 (US) (241) | 1988 – 1990 | Hb 3 qapı Liftbek Univ. 5 qapı | Benzin | Ön | Mexaniki (MT) | 3 | 1.9/90 |
| II (US) (45) | 1990 – 1996 | Hb 3 qapı Liftbek Sedan Univ. 5 qapı | Benzin | Ön | Mexaniki (MT) | 4 | 1.8/128, 1.8/128 |
| V (19) | 1990 – 1992 | Hb 3 qapı Hb 5 qapı Kabriolet Univ. 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 6 | 1.3/60, 1.4/71, 1.8/60 |
| V Restaylinq (234) | 1991 – 1996 | Hb 3 qapı Hb 5 qapı Kabriolet Sedan Univ. 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 9 | 1.3/60, 1.3/60, 1.4/73, 1.8/60 |
| V Restaylinq 2 (264) | 1995 – 2000 | Hb 3 qapı Hb 5 qapı Kabriolet Sedan Univ. 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 10 | 1.3/60, 1.6/90, 1.8/60, 1.8/90 |
| III (US) (17) | 1996 – 2002 | Sedan Univ. 5 qapı | Benzin | Ön | Mexaniki (MT) | 2 | 2.0/112 |
| III Restaylinq (US) (281) | 2002 – 2003 | Kupe | Benzin | Ön | Mexaniki (MT) | 1 | 2.0/130 |
| VI (20) | 2015 – 2019 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1.5/113 |
| VI Restaylinq (21) | 2019 – 2021 | Sedan | Benzin | Ön | (AT) | 1 | 1.0/128 |
| VI Restaylinq 2 (2235) | 2021 – 2023 | Sedan | Benzin | Ön | (AT) | 1 | 1.5/122 |

### Escort (North America) (`5270`) — 1 nəsil, 1996–2003
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| III (17) | 1996 – 2003 | Kupe | Benzin | Ön | Mexaniki (MT) | 1 | 2.0/132 |

### Everest (`5271`) — 8 nəsil, 2003–2026
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 2003 – 2006 | SUV 5 qapı | Benzin, Dizel | Arxa | Mexaniki (MT) | 2 | 2.5/118, 2.6/121 |
| I Restaylinq (44) | 2006 – 2009 | SUV 5 qapı | Dizel | Tam | (AT), Mexaniki (MT) | 2 | 3.0/156 |
| I Restaylinq 2 (241) | 2009 – 2013 | SUV 5 qapı | Benzin, Dizel | Tam | (AT), Mexaniki (MT) | 3 | 2.5/143, 2.6/121 |
| I Restaylinq 3 (292) | 2013 – 2014 | SUV 5 qapı | Benzin, Dizel | Tam | (AT), Mexaniki (MT) | 3 | 2.5/143, 2.6/121 |
| II (45) | 2015 – 2019 | SUV 5 qapı | Benzin, Dizel | Tam | (AT), Mexaniki (MT) | 3 | 2.0/245, 2.2/160 |
| II Restaylinq (46) | 2018 – 2021 | SUV 5 qapı | Benzin, Dizel | Tam | (AT) | 2 | 2.0/213, 2.3/270 |
| II Restaylinq 2 (449) | 2021 – 2022 | SUV 5 qapı | Benzin, Dizel | Tam | (AT) | 2 | 2.0/213, 2.3/270 |
| III (17) | 2022 – i.z. | SUV 5 qapı | Dizel | Arxa | (AT) | 1 | 2.0/170 |

### Evos (`5272`) — 1 nəsil, 2021–2026
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 2021 – 2026 | SUV 5 qapı | Benzin | Ön | (AT) | 1 | 2.0/238 |

### Excursion (`3206`) — 1 nəsil, 1999–2005
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1999 – 2005 | SUV 5 qapı | Benzin, Dizel | Arxa | (AT) | 2 | 5.4/258, 5.9/329 |

### Expedition (`643`) — 8 nəsil, 1996–2026
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1996 – 2002 | SUV 5 qapı | Benzin | Arxa | (AT) | 1 | 4.6/218 |
| I Restaylinq (44) | 1998 – 2002 | SUV 5 qapı | Benzin | Tam | (AT) | 1 | 4.6/232 |
| II (45) | 2002 – 2006 | SUV 5 qapı | Benzin | Arxa | (AT) | 1 | 4.6/235 |
| III (17) | 2006 – 2014 | SUV 5 qapı | Benzin | Arxa | (AT) | 1 | 5.4/310 |
| III Restaylinq (281) | 2014 – 2017 | SUV 5 qapı | Benzin | Arxa | (AT) | 1 | 3.5/370 |
| IV (18) | 2017 – 2022 | SUV 5 qapı | Benzin | Arxa | (AT) | 1 | 3.5/380 |
| IV Restaylinq (232) | 2021 – i.z. | SUV 5 qapı | Benzin | Arxa | (AT) | 1 | 3.5/380 |
| V (19) | 2024 – i.z. | SUV 5 qapı | Benzin | Arxa | (AT) | 1 | 3.5/400 |

### Explorer (`89`) — 10 nəsil, 1990–2026
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (UN46) (32) | 1990 – 1994 | SUV 3 qapı SUV 5 qapı | Benzin | Arxa | Mexaniki (MT) | 2 | 4.0/160 |
| II (UN105) (45) | 1994 – 2001 | SUV 3 qapı SUV 5 qapı | Benzin | Arxa | Mexaniki (MT) | 2 | 4.0/160 |
| II Restaylinq (UN105) (46) | 2000 – 2003 | SUV 3 qapı SUV 5 qapı | Benzin | Arxa | Mexaniki (MT) | 2 | 4.0/210, 4.0/212 |
| III (UN152) (17) | 2001 – 2005 | SUV 5 qapı | Benzin | Arxa | Mexaniki (MT) | 1 | 4.0/210 |
| IV (U251) (18) | 2005 – 2011 | SUV 5 qapı | Benzin | Arxa | (AT) | 1 | 4.0/208 |
| V (U502) (19) | 2010 – 2016 | SUV 5 qapı | Benzin | Ön | (AT) | 1 | 2.0/240 |
| V Restaylinq (U502) (234) | 2014 – 2018 | SUV 5 qapı | Benzin | Ön | (AT) | 1 | 2.3/280 |
| V Restaylinq 2 (U502) (264) | 2017 – 2019 | SUV 5 qapı | Benzin | Ön | (AT) | 1 | 2.3/284 |
| VI (20) | 2019 – i.z. | SUV 5 qapı | Benzin | Arxa | (AT) | 1 | 2.3/300 |
| VI Restaylinq (21) | 2022 – i.z. | SUV 5 qapı | Benzin | Arxa | (AT) | 1 | 2.3/276 |

### Explorer Sport Trac (`5273`) — 2 nəsil, 2000–2010
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 2000 – 2005 | Pikap ikiqat kabin | Benzin | Arxa | Mexaniki (MT) | 1 | 4.0/202 |
| II (45) | 2006 – 2010 | Pikap ikiqat kabin | Benzin | Tam | Mexaniki (MT) | 1 | 4.0/213 |

### F-150 (`874`) — 12 nəsil, 1978–2026 — dublikat nəsil id: 213
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| VI (20) | 1978 – 1979 | Pikap tək kabin | Benzin | Tam | Mexaniki (MT) | 1 | 3.9/114 |
| VII (22) | 1979 – 1986 | Pikap bir yarım kabin Pikap tək kabin | Benzin | Arxa, Tam | Mexaniki (MT) | 2 | 4.9/120, 5.8/210 |
| VIII (24) | 1986 – 1991 | Pikap bir yarım kabin Pikap ikiqat kabin Pikap tək kabin | Benzin | Arxa | Mexaniki (MT) | 3 | 4.2/202 |
| IX (213) | 1991 – 1996 | Pikap tək kabin | Benzin | Arxa | Mexaniki (MT) | 1 | 4.9/145 |
| IX (4) (213) | 1992 – 1996 | Pikap bir yarım kabin | Benzin | Arxa | Mexaniki (MT) | 1 | 4.9/145 |
| X (218) | 1996 – 2004 | Pikap bir yarım kabin Pikap ikiqat kabin Pikap tək kabin | Benzin | Arxa | (AT) | 3 | 4.2/217, 4.6/231, 4.6/231 |
| XI (219) | 2003 – 2008 | Pikap bir yarım kabin Pikap ikiqat kabin Pikap tək kabin | Benzin | Arxa | (AT) | 3 | 4.2/202, 4.2/202 |
| XII (220) | 2008 – 2014 | Pikap bir yarım kabin Pikap ikiqat kabin Pikap tək kabin | Benzin | Arxa | (AT) | 3 | 3.5/365 |
| XIII (221) | 2014 – 2018 | Pikap bir yarım kabin Pikap ikiqat kabin Pikap tək kabin | Benzin | Arxa | (AT) | 3 | 2.7/325 |
| XIII Restaylinq (2440) | 2017 – 2020 | Pikap bir yarım kabin Pikap ikiqat kabin Pikap tək kabin | Benzin, Dizel | Arxa | (AT) | 6 | 2.7/325, 3.0/250 |
| XIV (222) | 2020 – i.z. | Pikap bir yarım kabin Pikap ikiqat kabin Pikap tək kabin | Benzin, Dizel, Elektro, Hibrid | Arxa, Tam | (AT), (Reduktor) | 7 | EV/458, 2.7/325, 3.0/250, 3.5/430 |
| XIV Restaylinq (9840) | 2024 – i.z. | Pikap ikiqat kabin Pikap tək kabin | Benzin, Hibrid | Arxa, Tam | (AT) | 3 | 2.7/325, 3.5/430 |

### F-250 (`5274`) — 6 nəsil, 1998–2026
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1998 – 2004 | Pikap ikiqat kabin Pikap tək kabin | Benzin | Arxa | Mexaniki (MT) | 2 | 5.4/255 |
| I Restaylinq (44) | 2004 – 2007 | Pikap ikiqat kabin Pikap tək kabin | Benzin, Dizel | Arxa, Tam | (AT), Mexaniki (MT) | 6 | 5.4/300, 6.0/325 |
| II (45) | 2006 – 2010 | Pikap tək kabin | Benzin | Arxa | Mexaniki (MT) | 1 | 5.4/300 |
| III (17) | 2010 – 2016 | Pikap ikiqat kabin Pikap tək kabin | Benzin, Dizel | Arxa | (AT) | 4 | 6.2/385, 6.7/400 |
| IV (18) | 2016 – 2019 | Pikap ikiqat kabin Pikap tək kabin | Benzin, Dizel | Arxa | (AT) | 4 | 6.2/385, 6.7/440 |
| IV Restaylinq (232) | 2019 – i.z. | Pikap ikiqat kabin Pikap tək kabin | Benzin, Dizel | Arxa | (AT) | 4 | 6.2/385, 6.7/475 |

### Fairlane (`5275`) — 8 nəsil, 1955–1981 — dublikat nəsil id: 20
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1955 – 1956 | Kabriolet Kupe Sedan | Benzin | Arxa | Mexaniki (MT) | 3 | 3.7/120 |
| II (45) | 1957 – 1959 | Kabriolet Kupe | Benzin | Arxa | Mexaniki (MT) | 2 | 4.8/209 |
| III (17) | 1960 – 1961 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1 | 3.7/147 |
| IV (18) | 1962 – 1965 | Kupe Sedan Univ. 5 qapı | Benzin | Arxa | Mexaniki (MT) | 3 | 2.8/102, 2.8/105 |
| V (19) | 1966 – 1967 | Kabriolet Kupe Sedan Univ. 5 qapı | Benzin | Arxa | (AT), Mexaniki (MT) | 4 | 3.3/120, 3.3/122 |
| VI (US) (20) | 1968 – 1969 | Fastbek Kabriolet Kupe Sedan Univ. 5 qapı | Benzin | Arxa | Mexaniki (MT) | 6 | 3.6/109, 4.1/157 |
| VI (Argentina) (20) | 1969 – 1981 | Sedan | Benzin | Arxa | Mexaniki (MT) | 2 | 3.6/109, 4.1/157 |
| VII (22) | 1970 – 1970 | Kupe Sedan Univ. 5 qapı | Benzin | Arxa | Mexaniki (MT) | 3 | 4.1/157 |

### Fairmont (`5276`) — 1 nəsil, 1978–1983
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1978 – 1983 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1 | 2.3/87 |

### Falcon (`5277`) — 3 nəsil, 1960–1979
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (XK, XL, XM, XP) (32) | 1960 – 1966 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1 | 2.4/91 |
| II (XR, XT, XW, XY) (45) | 1966 – 1972 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1 | 2.8/106 |
| III (XA, XB, XC) (17) | 1972 – 1979 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1 | 3.3/132 |

### Festiva (`5278`) — 3 nəsil, 1986–2003
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1986 – 1993 | Hb 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 1.3/63 |
| II (45) | 1993 – 2000 | Hb 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 1.3/64 |
| III (17) | 1996 – 2003 | Hb 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 1.3/83 |

### Fiesta (`84`) — 12 nəsil, 1976–2023
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| Mk1 (266) | 1976 – 1981 | Hb 3 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 1.0/45 |
| MK1 Restaylinq (7949) | 1981 – 1983 | Hb 3 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 1.0/40 |
| Mk2 (267) | 1983 – 1989 | Hb 3 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 1.0/45, 1.6/53 |
| Mk3 (268) | 1989 – 1996 | Hb 3 qapı Hb 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 4 | 1.0/44, 1.8/60 |
| Mk4 (269) | 1995 – 1999 | Hb 3 qapı Hb 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 4 | 1.2/75, 1.8/60 |
| Mk4 Restaylinq (270) | 1999 – 2002 | Hb 3 qapı Hb 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 4 | 1.2/75, 1.8/60 |
| Mk5 (271) | 2002 – 2008 | Hb 3 qapı Hb 5 qapı | Benzin, Dizel | Ön | (Robot), Mexaniki (MT) | 6 | 1.2/75, 1.4/68 |
| Mk5 Restaylinq (272) | 2005 – 2008 | Hb 3 qapı Hb 5 qapı | Benzin, Dizel | Ön | (Robot), Mexaniki (MT) | 6 | 1.3/60, 1.4/68 |
| Mk6 (273) | 2008 – 2013 | Hb 3 qapı Hb 5 qapı Sedan | Benzin, Dizel, Qaz | Ön | Mexaniki (MT) | 7 | 1.2/60, 1.4/92, 1.4/68, 1.6/120 |
| Mk6 Restaylinq (274) | 2012 – 2019 | Hb 3 qapı Hb 5 qapı Sedan | Benzin, Dizel, Qaz | Ön | Mexaniki (MT) | 8 | 1.0/125, 1.0/65, 1.4/92, 1.5/75, 1.6/95 |
| Mk7 (275) | 2016 – 2021 | Hb 3 qapı Hb 5 qapı | Benzin, Dizel, Hibrid | Ön | Mexaniki (MT) | 6 | 1.0/85, 1.0/95, 1.0/125, 1.5/85 |
| MK7 Restaylinq (265) | 2021 – 2023 | Hb 3 qapı Hb 5 qapı | Benzin, Hibrid | Ön | (Robot), Mexaniki (MT) | 6 | 1.0/100, 1.0/125 |

### Fiesta ST (`5279`) — 5 nəsil, 2004–2023
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| V (19) | 2004 – 2005 | Hb 3 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 2.0/150 |
| V Restaylinq (234) | 2005 – 2008 | Hb 3 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 2.0/150 |
| VI (20) | 2013 – 2018 | Hb 3 qapı Hb 5 qapı | Benzin | Ön | Mexaniki (MT) | 2 | 1.6/182, 1.6/182 |
| VII (22) | 2018 – 2021 | Hb 3 qapı Hb 5 qapı | Benzin | Ön | Mexaniki (MT) | 2 | 1.5/200 |
| VII Restaylinq (23) | 2021 – 2023 | Hb 3 qapı Hb 5 qapı | Benzin | Ön | Mexaniki (MT) | 2 | 1.5/200 |

### Figo (`8048`) — 4 nəsil, 2010–2021
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 2010 – 2012 | Hb 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 1.2/71, 1.4/69 |
| I Restaylinq (44) | 2012 – 2015 | Hb 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 1.2/71, 1.4/69 |
| II (45) | 2015 – 2018 | Hb 5 qapı Sedan | Benzin, Dizel | Ön | Mexaniki (MT) | 4 | 1.2/88, 1.5/100, 1.5/100 |
| II Restaylinq (46) | 2018 – 2021 | Hb 5 qapı Sedan | Benzin, Dizel | Ön | Mexaniki (MT) | 4 | 1.2/96, 1.5/100 |

### Five Hundred (`1026`) — 1 nəsil, 2004–2007
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 2004 – 2007 | Sedan | Benzin | Ön | (AT) | 1 | 3.0/203 |

### Flex (`993`) — 1 nəsil, 2012–2019
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I Restaylinq (44) | 2012 – 2019 | SUV 5 qapı | Benzin | Ön | (AT) | 1 | 3.5/287 |

### Focus (North America) (`5280`) — 3 nəsil, 1999–2010
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1999 – 2004 | Hb 3 qapı Hb 5 qapı Sedan Univ. 5 qapı | Benzin | Ön | (AT), Mexaniki (MT) | 4 | 2.0/110, 2.0/111, 2.0/130 |
| I Restaylinq (44) | 2004 – 2007 | Hb 3 qapı Hb 5 qapı Sedan Univ. 5 qapı | Benzin | Ön | Mexaniki (MT) | 4 | 2.0/136 |
| II (45) | 2007 – 2010 | Kupe Sedan | Benzin | Ön | Mexaniki (MT) | 2 | 2.0/132, 2.0/145 |

### Focus RS (`5281`) — 3 nəsil, 2002–2018
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 2002 – 2005 | Hb 3 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 2.0/215 |
| II (45) | 2009 – 2011 | Hb 3 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 2.5/305 |
| III (17) | 2016 – 2018 | Hb 5 qapı | Benzin | Tam | Mexaniki (MT) | 1 | 2.3/350 |

### Focus ST (`5282`) — 6 nəsil, 2001–2021
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 2001 – 2005 | Hb 3 qapı Hb 5 qapı Univ. 5 qapı | Benzin | Ön | Mexaniki (MT) | 3 | 2.0/172, 2.0/172 |
| II (45) | 2005 – 2008 | Hb 3 qapı Hb 5 qapı | Benzin | Ön | Mexaniki (MT) | 2 | 2.5/225 |
| II Restaylinq (46) | 2008 – 2011 | Hb 3 qapı Hb 5 qapı | Benzin | Ön | Mexaniki (MT) | 2 | 2.5/225 |
| III (17) | 2012 – 2015 | Hb 5 qapı Univ. 5 qapı | Benzin | Ön | Mexaniki (MT) | 2 | 2.0/249 |
| III Restaylinq (281) | 2015 – 2018 | Hb 5 qapı Univ. 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 4 | 2.0/185, 2.0/250 |
| IV (18) | 2019 – 2021 | Hb 5 qapı Univ. 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 4 | 2.0/190, 2.3/280 |

### Freda (`5283`) — 2 nəsil, 1995–2002
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1995 – 1999 | Minivan | Benzin, Dizel | Arxa | (AT), Mexaniki (MT) | 3 | 2.0/105, 2.5/125 |
| I Restaylinq (44) | 1999 – 2002 | Minivan | Benzin, Dizel | Arxa | (AT) | 2 | 2.0/105, 2.5/125 |

### Freestar (`5284`) — 1 nəsil, 2003–2007
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 2003 – 2007 | Minivan | Benzin | Ön | (AT) | 1 | 3.9/195 |

### Freestyle (`1365`) — 1 nəsil, 2004–2009
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 2004 – 2009 | SUV 5 qapı | Benzin | Ön | (AT) | 1 | 3.0/203 |

### Fusion (North America) (`5285`) — 5 nəsil, 2005–2020
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 2005 – 2009 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 2.3/162 |
| I Restaylinq (44) | 2009 – 2012 | Sedan | Benzin, Hibrid, Qaz | Ön | (AT), (Variator), Mexaniki (MT) | 3 | 2.5/156, 2.5/175, 3.0/250 |
| II (45) | 2012 – 2016 | Sedan | Benzin, Hibrid, Plug-in Hibrid | Ön | (AT), (Variator) | 3 | 1.5/181, 2.0/141 |
| II Restaylinq (46) | 2016 – 2018 | Sedan | Benzin, Hibrid, Plug-in Hibrid | Ön | (AT), (Variator) | 3 | 1.5/184, 2.0/188, 2.0/190 |
| II Restaylinq 2 (449) | 2018 – 2020 | Sedan | Benzin, Hibrid, Plug-in Hibrid | Ön | (AT), (Variator) | 3 | 1.5/181, 2.0/141, 2.0/195 |

### Galaxie (`2419`) — 3 nəsil, 1960–1974
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| II (45) | 1960 – 1964 | Kabriolet Kupe Sedan | Benzin | Arxa | Mexaniki (MT) | 3 | 3.7/137, 3.7/140, 5.8/220 |
| III (17) | 1965 – 1968 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1 | 3.9/170 |
| IV (18) | 1968 – 1974 | Kabriolet Kupe Sedan | Benzin | Arxa | Mexaniki (MT) | 3 | 3.9/142, 3.9/152 |

### Galaxy (`602`) — 6 nəsil, 1995–2026
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1995 – 2000 | Minivan | Benzin, Dizel | Ön | (AT), Mexaniki (MT) | 3 | 1.9/90, 1.9/110, 2.0/116 |
| I Restaylinq (44) | 2000 – 2006 | Minivan | Benzin, Dizel | Ön | (AT), Mexaniki (MT) | 3 | 1.9/90, 1.9/116, 2.0/116 |
| II (45) | 2006 – 2010 | Minivan | Benzin, Dizel | Ön | (AT), Mexaniki (MT) | 3 | 1.8/101, 2.0/130, 2.0/145 |
| II Restaylinq (46) | 2010 – 2015 | Minivan | Benzin, Dizel | Ön | (AT), (Robot), Mexaniki (MT) | 4 | 1.6/115, 1.6/160, 2.0/140 |
| III (17) | 2015 – 2019 | Minivan | Benzin, Dizel | Ön | (Robot), Mexaniki (MT) | 3 | 1.5/160, 2.0/120, 2.0/150 |
| III Restaylinq (281) | 2019 – i.z. | Minivan | Benzin, Dizel, Hibrid | Ön | (AT), (Variator), Mexaniki (MT) | 4 | 1.5/165, 2.0/150, 2.5/190 |

### GPA (`5286`) — 1 nəsil, 1942–1943
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1942 – 1943 | SUV açıq | Benzin | Tam | Mexaniki (MT) | 1 | 2.2/60 |

### Granada (`1293`) — 5 nəsil, 1972–1985 — dublikat nəsil id: 32, 45
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1972 – 1977 | Kupe Sedan Univ. 5 qapı | Benzin | Arxa | Mexaniki (MT) | 4 | 1.7/69, 2.3/107, 3.3/82 |
| I (US) (32) | 1975 – 1980 | Sedan | Benzin | Arxa | Mexaniki (MT) | 2 | 1.7/69, 3.3/82 |
| II (45) | 1977 – 1985 | Sedan Univ. 5 qapı | Benzin, Dizel | Arxa | Mexaniki (MT) | 5 | 1.6/75, 2.1/63, 2.3/87, 2.5/69 |
| II (US) (45) | 1980 – 1982 | Sedan | Benzin, Dizel | Arxa | Mexaniki (MT) | 3 | 1.6/75, 2.1/63, 2.3/87 |
| II Restaylinq (46) | 1981 – 1985 | Sedan Univ. 5 qapı | Benzin, Dizel | Arxa | Mexaniki (MT) | 4 | 1.6/75, 2.1/63, 2.5/69 |

### Grand C-Max (`3283`) — 2 nəsil, 2010–2019
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 2010 – 2015 | Kompakt-Van | Benzin, Dizel, Hibrid | Ön | (Robot), (Variator), Mexaniki (MT) | 4 | 1.0/100, 1.6/95, 1.6/115, 2.0/188 |
| I Restaylinq (44) | 2015 – 2019 | Kompakt-Van | Benzin, Dizel | Ön | (Robot), Mexaniki (MT) | 3 | 1.0/100, 1.5/95, 1.5/120 |

### GT (`5287`) — 2 nəsil, 2005–2022
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 2005 – 2006 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1 | 5.4/507 |
| II (45) | 2016 – 2022 | Kupe | Benzin | Arxa | (Robot) | 1 | 3.5/655 |

### GT40 (`5288`) — 1 nəsil, 1964–1969
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1964 – 1969 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1 | 4.7/335 |

### Ikon (`5289`) — 2 nəsil, 1999–2015
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1999 – 2011 | Sedan | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 1.3/68, 1.8/58 |
| II (45) | 2007 – 2015 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1.6/92 |

### Ixion (`5290`) — 1 nəsil, 1999–2005
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1999 – 2005 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1 | 1.8/133 |

### Ka (`398`) — 4 nəsil, 1996–2018
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1996 – 2008 | Hb 3 qapı Kabriolet | Benzin | Ön | Mexaniki (MT) | 2 | 1.3/50, 1.6/95 |
| I Restaylinq (44) | 2005 – 2008 | Hb 3 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 1.3/50 |
| II (45) | 2008 – 2016 | Hb 3 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 1.2/69, 1.2/75 |
| III (17) | 2014 – 2018 | Hb 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 1.2/70, 1.5/95 |

### Kuga (`1208`) — 4 nəsil, 2008–2026
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 2008 – 2013 | SUV 5 qapı | Benzin, Dizel | Tam, Ön | (Robot), Mexaniki (MT) | 3 | 2.0/136, 2.5/200 |
| II (45) | 2012 – 2016 | SUV 5 qapı | Benzin, Dizel | Tam, Ön | (AT), Mexaniki (MT) | 2 | 1.6/150, 2.0/140 |
| II Restaylinq (46) | 2016 – 2019 | SUV 5 qapı | Benzin | Tam | (AT) | 1 | 1.5/150 |
| III (17) | 2019 – i.z. | SUV 5 qapı | Benzin, Dizel, Hibrid, Plug-in Hibrid | Tam, Ön | (AT), (Variator), Mexaniki (MT) | 5 | 1.5/120, 1.5/120, 2.5/190, 2.5/225 |

### Laser (`5292`) — 4 nəsil, 1981–2003
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (US) (32) | 1981 – 1985 | Hb 3 qapı Hb 5 qapı Sedan | Benzin | Ön | Mexaniki (MT) | 3 | 1.3/65, 1.5/85 |
| II (45) | 1985 – 1989 | Kabriolet Sedan | Benzin | Ön | Mexaniki (MT) | 2 | 1.5/100 |
| III (17) | 1989 – 1994 | Kupe Sedan | Benzin, Dizel | Ön | Mexaniki (MT) | 3 | 1.3/79, 1.5/94, 1.7/58 |
| IV (18) | 1994 – 2003 | Hb 5 qapı Sedan | Benzin | Ön | (AT) | 2 | 1.5/110 |

### LTD (`8049`) — 1 nəsil, 1967–1968
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1967 – 1968 | Kupe Sedan | Benzin | Arxa | Mexaniki (MT) | 2 | 4.9/213, 6.4/320 |

### LTD Country Squire (`8050`) — 2 nəsil, 1969–1991
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1969 – 1978 | Univ. 5 qapı | Benzin | Arxa | (AT) | 1 | 4.9/210 |
| II (45) | 1979 – 1991 | Univ. 5 qapı | Benzin | Arxa | (AT) | 1 | 4.9/129 |

### LTD Crown Victoria (`5291`) — 1 nəsil, 1983–1991
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1983 – 1991 | Sedan | Benzin | Arxa | (AT) | 1 | 4.9/132 |

### M151 (`5293`) — 1 nəsil, 1959–1982
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1959 – 1982 | SUV açıq | Benzin | Tam | Mexaniki (MT) | 1 | 2.3/61 |

### Mainline (`5294`) — 1 nəsil, 1952–1956
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1952 – 1956 | Sedan | Benzin | Arxa | (AT) | 1 | 3.9/112 |

### Maverick (`465`) — 5 nəsil, 1993–2026
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1993 – 1998 | SUV 3 qapı SUV 5 qapı | Benzin, Dizel | Tam | Mexaniki (MT) | 4 | 2.4/116, 2.4/118, 2.7/100 |
| II (45) | 2000 – 2007 | SUV 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 2.0/124 |
| II Restaylinq (46) | 2004 – 2007 | SUV 5 qapı | Benzin | Tam | Mexaniki (MT) | 1 | 2.3/150 |
| III (17) | 2021 – i.z. | Pikap ikiqat kabin | Benzin, Hibrid | Ön | (AT), (Variator) | 2 | 2.0/250, 2.5/191 |
| III Restaylinq (281) | 2024 – i.z. | Pikap ikiqat kabin | Benzin, Hibrid | Ön | (AT) | 2 | 2.0/242, 2.5/194 |

### Model A (`3333`) — 1 nəsil, 1927–1931
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1927 – 1931 | Hb 3 qapı | Benzin | Arxa | Mexaniki (MT) | 1 | 3.3/40 |

### Model T (`5295`) — 1 nəsil, 1908–1927
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1908 – 1927 | Kabriolet | Benzin | Arxa | Mexaniki (MT) | 1 | 2.9/20 |

### Mondeo (`86`) — 9 nəsil, 1993–2026
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1993 – 1996 | Liftbek Sedan Univ. 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 6 | 1.6/88, 1.8/88 |
| I Restaylinq (44) | 1994 – 2001 | Sedan Univ. 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 4 | 1.6/90, 1.8/90 |
| II (45) | 2000 – 2003 | Liftbek Sedan Univ. 5 qapı | Benzin, Dizel | Ön | (AT), Mexaniki (MT) | 9 | 1.8/110, 2.0/90, 2.0/115 |
| II Restaylinq (46) | 2003 – 2007 | Liftbek Sedan Univ. 5 qapı | Benzin, Dizel | Ön | (AT), Mexaniki (MT) | 9 | 1.8/103, 2.0/90, 2.0/115 |
| IV (18) | 2007 – 2010 | Liftbek Sedan Univ. 5 qapı | Benzin, Dizel | Ön | (AT), Mexaniki (MT) | 9 | 1.6/110, 1.6/125, 1.8/101, 1.8/125 |
| III Restaylinq (281) | 2010 – 2015 | Liftbek Sedan Univ. 5 qapı | Benzin, Dizel | Ön | (AT), (Robot), Mexaniki (MT) | 12 | 1.6/115, 1.6/120, 2.0/140 |
| V (19) | 2014 – 2019 | Liftbek Sedan Univ. 5 qapı | Benzin, Dizel, Hibrid | Ön | (Robot), (Variator), Mexaniki (MT) | 10 | 1.0/125, 1.5/120, 2.0/150, 2.0/187 |
| V Restaylinq (234) | 2019 – 2022 | Liftbek Sedan Univ. 5 qapı | Benzin, Dizel, Hibrid | Ön | (AT), (Variator), Mexaniki (MT) | 7 | 1.5/182, 2.0/120, 2.0/150, 2.0/187 |
| VI (20) | 2022 – i.z. | Sedan | Benzin | Ön | (AT) | 1 | 1.5/190 |

### Mondeo ST (`5296`) — 2 nəsil, 1999–2007
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| II (45) | 1999 – 2001 | Hb 5 qapı Sedan Univ. 5 qapı | Benzin | Ön | Mexaniki (MT) | 3 | 2.5/205 |
| III (17) | 2002 – 2007 | Hb 5 qapı Sedan Univ. 5 qapı | Benzin | Ön | Mexaniki (MT) | 3 | 3.0/226 |

### Mustang Mach-E (`4166`) — 1 nəsil, 2020–2026
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (CX430) (32) | 2020 – i.z. | SUV Kupe | Elektro | Arxa | (Reduktor) | 1 | EV/266 |

### Orion (`3551`) — 3 nəsil, 1983–1993
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1983 – 1986 | Sedan | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 1.3/69, 1.6/54 |
| II (45) | 1985 – 1990 | Sedan | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 1.3/60, 1.6/54 |
| III (17) | 1990 – 1993 | Sedan | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 1.3/60, 1.8/60 |

### Probe (`1115`) — 2 nəsil, 1988–1997
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1988 – 1992 | Hb 3 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 2.2/111 |
| II (45) | 1992 – 1997 | Kupe | Benzin | Ön | Mexaniki (MT) | 1 | 2.0/117 |

### Puma (`1899`) — 3 nəsil, 1997–2026
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1997 – 2003 | Hb 3 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 1.4/90 |
| II (45) | 2019 – i.z. | SUV 5 qapı | Benzin, Dizel, Hibrid | Ön | (AT), Mexaniki (MT) | 3 | 1.0/95, 1.0/125, 1.5/120 |
| II Restaylinq (46) | 2024 – i.z. | SUV 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 1.0/125 |

### Ranchero (`5297`) — 2 nəsil, 1957–1976
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1957 – 1960 | Pikap tək kabin | Benzin | Arxa | (AT) | 1 | 5.8/300 |
| VI (20) | 1972 – 1976 | Pikap tək kabin | Benzin | Arxa | (AT) | 1 | 5.8/275 |

### Ranger (`609`) — 7 nəsil, 1998–2026
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1998 – 2006 | Pikap bir yarım kabin Pikap ikiqat kabin | Dizel | Arxa | (AT), Mexaniki (MT) | 4 | 2.5/109 |
| II (45) | 2006 – 2009 | Pikap bir yarım kabin Pikap ikiqat kabin | Benzin, Dizel | Arxa | (AT), Mexaniki (MT) | 6 | 2.3/143, 2.5/143 |
| II Restaylinq (46) | 2009 – 2011 | Pikap bir yarım kabin Pikap ikiqat kabin Pikap tək kabin | Dizel | Arxa, Tam | (AT), Mexaniki (MT) | 5 | 2.5/143 |
| III (17) | 2011 – 2015 | Pikap bir yarım kabin Pikap ikiqat kabin Pikap tək kabin | Benzin, Dizel | Arxa, Tam | (AT), Mexaniki (MT) | 7 | 2.2/125, 2.2/150, 2.5/166 |
| IV (18) | 2015 – 2022 | Pikap bir yarım kabin Pikap ikiqat kabin Pikap tək kabin | Benzin, Dizel | Arxa, Tam | (AT), Mexaniki (MT) | 8 | 2.2/130, 2.2/160, 2.3/270 |
| T6 Restaylinq 2 (9357) | 2018 – 2022 | Pikap bir yarım kabin Pikap ikiqat kabin | Benzin, Dizel | Arxa, Tam | (AT), Mexaniki (MT) | 5 | 2.0/170, 2.3/270 |
| T6.2 (9358) | 2022 – i.z. | Pikap bir yarım kabin Pikap ikiqat kabin Pikap tək kabin | Benzin, Dizel | Arxa | (AT), Mexaniki (MT) | 6 | 2.0/150, 2.0/170, 2.3/256 |

### Ranger (North America) (`5298`) — 6 nəsil, 1983–2011
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1983 – 1988 | Pikap tək kabin | Benzin | Arxa | Mexaniki (MT) | 1 | 2.3/80 |
| I Restaylinq (44) | 1989 – 1992 | Pikap tək kabin | Benzin | Arxa | Mexaniki (MT) | 1 | 2.3/80 |
| II (45) | 1993 – 1997 | Pikap tək kabin | Benzin | Arxa | Mexaniki (MT) | 1 | 2.3/99 |
| III (17) | 1997 – 2011 | Pikap bir yarım kabin Pikap tək kabin | Benzin | Arxa | Mexaniki (MT) | 2 | 2.3/143 |
| III Restaylinq 2 (296) | 2003 – 2006 | Pikap bir yarım kabin Pikap tək kabin | Benzin | Arxa | Mexaniki (MT) | 2 | 2.3/143, 3.0/148 |
| III Restaylinq (281) | 2006 – 2011 | Pikap bir yarım kabin Pikap tək kabin | Benzin | Arxa | Mexaniki (MT) | 2 | 2.3/145 |

### S-MAX (`1384`) — 4 nəsil, 2006–2023
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (U387) (32) | 2006 – 2010 | Minivan | Benzin, Dizel | Ön | (AT), Mexaniki (MT) | 3 | 1.8/100, 2.0/130, 2.0/145 |
| I Restaylinq (U387) (44) | 2010 – 2015 | Minivan | Benzin, Dizel | Ön | (AT), (Robot), Mexaniki (MT) | 4 | 1.6/115, 1.6/160, 2.0/140 |
| II (45) | 2015 – 2019 | Minivan | Benzin, Dizel | Ön | (Robot), Mexaniki (MT) | 3 | 1.5/160, 2.0/120, 2.0/150 |
| II Restaylinq (46) | 2019 – 2023 | Minivan | Benzin, Dizel, Hibrid | Ön | (AT), (Variator), Mexaniki (MT) | 3 | 1.5/165, 2.0/190, 2.5/190 |

### Scorpio (`441`) — 2 nəsil, 1985–1998
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1985 – 1994 | Hb 5 qapı Sedan Univ. 5 qapı | Benzin, Dizel | Arxa | Mexaniki (MT) | 6 | 1.8/90, 2.0/115, 2.5/69, 2.5/92 |
| II (45) | 1994 – 1998 | Sedan Univ. 5 qapı | Benzin, Dizel | Arxa | Mexaniki (MT) | 4 | 2.0/115, 2.5/115 |

### Sierra (`565`) — 3 nəsil, 1982–1993
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1982 – 1989 | Hb 3 qapı Liftbek Univ. 5 qapı | Benzin, Dizel | Arxa | Mexaniki (MT) | 6 | 1.3/59, 1.6/74, 2.3/66 |
| I Restaylinq (44) | 1987 – 1993 | Hb 3 qapı Hb 5 qapı Liftbek Sedan Univ. 5 qapı | Benzin, Dizel | Arxa | (AT), Mexaniki (MT) | 13 | 1.6/90, 1.6/71, 1.6/72, 1.8/75, 2.3/66, 2.3/67 |
| I Restaylinq 2 (241) | 1990 – 1993 | Hb 3 qapı Liftbek Sedan Univ. 5 qapı | Benzin, Dizel | Arxa | Mexaniki (MT) | 7 | 1.6/79, 1.8/74, 2.0/118 |

### Spectron (`5299`) — 1 nəsil, 1983–1995
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1983 – 1995 | Minivan | Benzin, Dizel | Arxa | (AT), Mexaniki (MT) | 3 | 2.0/69, 2.0/76, 2.0/82 |

### Taunus (`944`) — 4 nəsil, 1964–1982
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| P5 (2534) | 1964 – 1967 | Kabriolet Sedan Univ. 3 qapı Univ. 5 qapı | Benzin | Arxa | Mexaniki (MT) | 4 | 1.5/60, 1.7/70 |
| I (32) | 1970 – 1976 | Kupe Sedan Univ. 5 qapı | Benzin | Arxa | Mexaniki (MT) | 3 | 1.3/54 |
| II (45) | 1975 – 1979 | Sedan Univ. 5 qapı | Benzin | Arxa | Mexaniki (MT) | 2 | 1.3/54 |
| III (17) | 1979 – 1982 | Sedan Univ. 5 qapı | Benzin | Arxa | Mexaniki (MT) | 2 | 1.3/59 |

### Taurus (`90`) — 8 nəsil, 1985–2019
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1985 – 1991 | Sedan Univ. 5 qapı | Benzin | Ön | Mexaniki (MT) | 2 | 2.5/90, 3.0/140 |
| II (45) | 1991 – 1995 | Sedan Univ. 5 qapı | Benzin | Ön | (AT) | 2 | 3.0/140 |
| III (17) | 1995 – 1999 | Sedan Univ. 5 qapı | Benzin | Ön | (AT) | 2 | 3.0/145 |
| IV (18) | 1999 – 2004 | Sedan Univ. 5 qapı | Benzin | Ön | (AT) | 2 | 3.0/150 |
| IV Restaylinq (232) | 2004 – 2006 | Sedan Univ. 5 qapı | Benzin | Ön | (AT) | 2 | 3.0/150 |
| V (19) | 2007 – 2009 | Sedan | Benzin | Ön | (AT) | 1 | 3.5/263 |
| VI (20) | 2009 – 2012 | Sedan | Benzin | Ön | (AT) | 1 | 3.5/263 |
| VI Restaylinq (21) | 2012 – 2019 | Sedan | Benzin | Ön | (AT) | 1 | 2.0/240 |

### Taurus X (`5300`) — 1 nəsil, 2007–2009
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 2007 – 2009 | SUV 5 qapı | Benzin | Ön | (AT) | 1 | 3.5/260 |

### Telstar (`4046`) — 5 nəsil, 1982–1999
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1982 – 1987 | Hb 5 qapı Sedan | Benzin, Dizel | Ön | Mexaniki (MT) | 4 | 1.6/80, 1.6/82, 2.0/62 |
| II (45) | 1987 – 1992 | Hb 5 qapı Sedan Univ. 5 qapı | Benzin, Dizel | Ön | (AT), Mexaniki (MT) | 9 | 1.8/82, 1.8/115, 2.0/82 |
| III (17) | 1991 – 1997 | Hb 5 qapı Sedan | Benzin | Ön | Mexaniki (MT) | 2 | 1.8/140 |
| IV (18) | 1994 – 1997 | Hb 5 qapı Sedan | Benzin | Ön | Mexaniki (MT) | 2 | 1.8/122 |
| V (19) | 1996 – 1999 | Sedan Univ. 5 qapı | Benzin | Ön | Mexaniki (MT) | 2 | 1.8/125 |

### Tempo (`352`) — 1 nəsil, 1983–1994
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1983 – 1994 | Kupe Sedan | Benzin, Dizel | Ön | (AT), Mexaniki (MT) | 4 | 2.0/52, 2.3/86, 2.3/99 |

### Territory (`5301`) — 7 nəsil, 2004–2026 — dublikat nəsil id: 9149
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| SX (7515) | 2004 – 2005 | SUV 5 qapı | Benzin | Arxa | (AT) | 1 | 4.0/244 |
| SY (7516) | 2005 – 2009 | SUV 5 qapı | Benzin | Arxa | (AT) | 1 | 4.0/250 |
| SY Restaylinq (7517) | 2009 – 2011 | SUV 5 qapı | Benzin | Arxa | (AT) | 1 | 4.0/250 |
| SZ (7518) | 2011 – 2014 | SUV 5 qapı | Benzin | Arxa | (AT) | 1 | 4.0/261 |
| SZ Restaylinq (7519) | 2014 – 2016 | SUV 5 qapı | Benzin | Arxa | (AT) | 1 | 4.0/261 |
| CX (China) (9149) | 2018 – 2023 | SUV 5 qapı | Benzin, Elektro | Ön | (AT), (Reduktor), Mexaniki (MT) | 3 | EV/163, 1.5/140, 1.8/190 |
| CX (9149) | 2022 – i.z. | SUV 5 qapı | Benzin, Elektro | Ön | (AT), (Reduktor), Mexaniki (MT) | 3 | EV/163, 1.5/140, 1.8/190 |

### Thunderbird (`748`) — 11 nəsil, 1955–2005
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1955 – 1957 | Kabriolet Kupe | Benzin | Arxa | Mexaniki (MT) | 2 | 4.8/196 |
| II (45) | 1958 – 1960 | Kabriolet Kupe | Benzin | Arxa | Mexaniki (MT) | 2 | 5.4/235, 5.8/304 |
| III (17) | 1961 – 1963 | Kabriolet Kupe | Benzin | Arxa | (AT) | 2 | 6.4/304 |
| IV (18) | 1964 – 1966 | Kabriolet Kupe | Benzin | Arxa | (AT) | 2 | 6.4/320 |
| V (19) | 1967 – 1971 | Kupe Sedan | Benzin | Arxa | (AT) | 2 | 7.0/365 |
| VI (20) | 1972 – 1976 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1 | 7.0/345 |
| VII (22) | 1977 – 1979 | Kupe | Benzin | Arxa | (AT) | 1 | 4.9/135 |
| VIII (24) | 1980 – 1982 | Kupe | Benzin | Arxa | (AT) | 1 | 3.3/88 |
| IX (Aero Birds) (213) | 1983 – 1988 | Kupe | Benzin | Arxa | (AT) | 1 | 2.3/147 |
| X (Super Birds) (218) | 1988 – 1997 | Kupe | Benzin | Arxa | (AT) | 1 | 3.8/140 |
| XI (Retro Birds) (219) | 2000 – 2005 | Kabriolet | Benzin | Arxa | (AT) | 1 | 4.0/256 |

### Torino (`5302`) — 3 nəsil, 1968–1976
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1968 – 1969 | Fastbek Kabriolet Kupe Sedan Univ. 5 qapı | Benzin | Arxa | Mexaniki (MT) | 5 | 7.0/345 |
| II (45) | 1970 – 1971 | Fastbek Kabriolet Kupe Sedan Univ. 5 qapı | Benzin | Arxa | Mexaniki (MT) | 5 | 7.0/345 |
| III (17) | 1972 – 1976 | Fastbek Kupe Sedan Univ. 5 qapı | Benzin | Arxa | Mexaniki (MT) | 4 | 5.0/372, 5.8/250 |

### Tourneo (`5303`) — 3 nəsil, 1994–2014
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1994 – 1999 | Minivan | Benzin, Dizel | Arxa | (AT), Mexaniki (MT) | 3 | 2.0/115, 2.5/70, 2.5/85 |
| II (45) | 2000 – 2006 | Minivan | Dizel | Ön | Mexaniki (MT) | 1 | 2.0/100 |
| III (17) | 2006 – 2014 | Minivan | Dizel | Ön | Mexaniki (MT) | 1 | 2.2/115 |

### Tourneo Connect (`801`) — 5 nəsil, 2002–2026
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 2002 – 2009 | Minivan | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 1.8/75, 1.8/115 |
| I Restaylinq (44) | 2009 – 2013 | Minivan | Benzin, Dizel, Elektro | Ön | (Reduktor), Mexaniki (MT) | 3 | EV/67, 1.8/75, 1.8/115 |
| II (45) | 2013 – 2018 | Minivan | Benzin, Dizel | Ön | (Robot), Mexaniki (MT) | 3 | 1.0/100, 1.5/75, 1.5/120 |
| II Restaylinq (46) | 2018 – 2022 | Minivan | Benzin, Dizel | Ön | (AT), Mexaniki (MT) | 3 | 1.0/100, 1.5/75, 1.5/100 |
| III (17) | 2021 – i.z. | Minivan | Benzin, Dizel | Ön | (Robot), Mexaniki (MT) | 3 | 1.5/114, 2.0/102, 2.0/122 |

### Tourneo Courier (`5304`) — 3 nəsil, 2014–2026
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 2014 – 2018 | Kompakt-Van | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 1.0/100, 1.5/75 |
| I Restaylinq (44) | 2018 – 2023 | Kompakt-Van | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 1.0/100, 1.5/75 |
| II (45) | 2023 – i.z. | Kompakt-Van | Benzin, Elektro | Ön | (Reduktor), Mexaniki (MT) | 2 | EV/136, 1.0/125 |

### Tourneo Custom (`2576`) — 2 nəsil, 2012–2026
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 2012 – 2018 | Minivan | Dizel | Ön | (AT), Mexaniki (MT) | 2 | 2.0/130 |
| I Restaylinq (China Market) (44) | 2023 – i.z. | Minivan | Benzin | Ön | (AT) | 1 | 2.0/136 |

### Transit (`91`) — 1 nəsil, 1978–1985 — picker-də YOXDUR (vehicle-catalog.json/DB-də yoxdur)
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| III (17) | 1978 – 1985 | Furqon Minivan | Benzin, Dizel | Arxa | Mexaniki (MT) | 4 | 1.6/65, 2.5/68 |

### Transit Connect (`5305`) — 4 nəsil, 2002–2026 — picker-də YOXDUR (vehicle-catalog.json/DB-də yoxdur)
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 2002 – 2009 | Furqon | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 1.8/75, 1.8/115 |
| I Restaylinq (44) | 2009 – 2013 | Furqon | Benzin, Dizel | Ön | (AT), Mexaniki (MT) | 2 | 1.8/75, 2.0/138 |
| II (45) | 2013 – 2018 | Furqon | Benzin, Dizel | Ön | (AT), Mexaniki (MT) | 3 | 1.0/100, 1.5/75, 1.5/100 |
| II Restaylinq (46) | 2018 – i.z. | Furqon | Benzin, Dizel | Ön | (AT), Mexaniki (MT) | 3 | 1.0/100, 1.5/75, 1.5/100 |

### Transit Courier (`8896`) — 2 nəsil, 2014–2026
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 2014 – 2023 | Furqon | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 1.0/100, 1.5/75 |
| I Restaylinq (44) | 2018 – i.z. | Furqon | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 1.0/100, 1.5/75 |

### Transit Custom (`8054`) — 4 nəsil, 2012–2026 — picker-də YOXDUR (vehicle-catalog.json/DB-də yoxdur)
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 2012 – 2018 | Furqon | Dizel | Ön | Mexaniki (MT) | 1 | 2.2/100 |
| I Restaylinq (44) | 2017 – 2023 | Furqon Minivan | Dizel, Hibrid | Ön | (AT), Mexaniki (MT) | 4 | 1.0/126, 2.0/105, 2.0/130 |
| I (China Market) (10730) | 2023 – i.z. | Furqon Minivan | Benzin, Dizel | Ön | (AT), Mexaniki (MT) | 5 | 2.0/143, 2.0/220 |
| II (45) | 2023 – i.z. | Furqon | Dizel, Elektro, Hibrid | Arxa, Ön | (AT), (Reduktor), (Variator), Mexaniki (MT) | 4 | EV/136, 2.0/110, 2.0/136, 2.5/233 |

### V8 (`5306`) — 2 nəsil, 1932–1939
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1932 – 1932 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1 | 3.6/66 |
| II (Model 91A-73B) (45) | 1938 – 1939 | Fastbek | Benzin | Arxa | Mexaniki (MT) | 1 | 2.2/60 |

### Windstar (`1007`) — 2 nəsil, 1994–2003
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| I (32) | 1994 – 1998 | Minivan | Benzin | Ön | (AT) | 1 | 3.0/152 |
| II (45) | 1998 – 2003 | Minivan | Benzin | Ön | (AT) | 1 | 3.0/147 |

### Zephyr (`5307`) — 1 nəsil, 1956–1962
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc / a.g.) |
|---|---|---|---|---|---|---|---|
| II (45) | 1956 – 1962 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1 | 2.6/85 |

## 7. Açıq təkliflər (sahibin qərarı)
- Populyar sıraya `Fusion (North America)` (5285) əlavə etmək və ya `Fusion` əvəzinə qoymaq — bazarda Fusion elanlarının əksəriyyəti ABŞ sedanıdır. Kuratorlu sahədir, mən dəyişmirəm.
- `Gran Torino` 9564: shard nəsil məlumatı yoxdur — mərkəzi fetch ilə doldurulmalı, yoxsa picker-dən gizlədilməlidir (boş profil).
- `Transit` 91 və digər kommersiya modelləri: mənbənin minik elan formasında yoxdur; bizim 7 Transit elanı üçün qərar lazımdır (kommersiya bölməsi və ya istisna olaraq picker-də saxlamaq).
