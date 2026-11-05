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

### 5.1 SAYT — dublikat nəsil id-si: nəsil itir, modifikasiyalar qarışır (KOD BAĞI)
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

### 5.4 Keçmiş baqlar
- 2026-10-18: f8cb5211 — model-səviyyəli specs-in yanacaqları bütün nəsillərə yayılırdı. Ford-da modsuz nəsil olmadığı üçün indiki halda təsir yoxdur (2026-10-19 API=JSON yoxlaması).
- 2026-10-18/19: 6fbffaa9 — import kuratorlu populyar sıranı saxlayır; Ford-da sıra qorunub.

## 6. Model-nəsil cədvəli (shard `2.json`, 2026-10-19)

Sıra: əvvəl populyar (1–4), sonra əlifba. "Mühərrik" = litr/a.g.; EV = elektrik. Ətraflı tam siyahı və kuzov adları üçün `FACTS.md`.
nbə id-ləridir (`legacy_source_id`) — id dəyişmək mobil keşdəki seçimləri qırar.
- JSON düzəlişi DB-yə avtomatik keçmir (§2.2) — hər data düzəlişi üçün "DB sync addımı" ayrıca planlaşdırılmalıdır.

## 7. Model × nəsil cədvəli (shard = DB, 2026-10-19)

Populyar 5 əvvəl, sonra əlifba. "Elan" = `SELECT model, count(*) FROM cars WHERE make='Chevrolet'`. Qısaltmalar: Hb=Hetçbek, Univ=Universal.

| Model (id) | Elan | Nəsil [gen id] | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod |
|---|---|---|---|---|---|---|---|---|
| **Cruze** (1058) | 3 | I (J300) [32] | 2009 – 2012 | Hb 5 qapı, Sedan | Benzin, Dizel | Ön | AT, MT | 5 |
|  |  | I Restaylinq (J300) [44] | 2012 – 2016 | Hb 5 qapı, Sedan, Univ 5 qapı | Benzin, Dizel | Ön | AT, MT | 9 |
|  |  | II (D2LC) [45] | 2015 – 2019 | Hb 5 qapı, Sedan | Benzin, Dizel | Ön | AT, MT | 4 |
|  |  | II Restaylinq (D2LC) [46] | 2018 – 2019 | Hb 5 qapı, Sedan | Benzin, Dizel | Ön | AT | 4 |
| **Equinox** (1940) | 3 | I [32] | 2004 – 2009 | SUV 5 qapı | Benzin | Ön | AT | 1 |
|  |  | II [45] | 2009 – 2015 | SUV 5 qapı | Benzin | Ön | AT | 1 |
|  |  | II Restaylinq [46] | 2015 – 2017 | SUV 5 qapı | Benzin | Ön | AT | 1 |
|  |  | III [17] | 2017 – 2021 | SUV 5 qapı | Benzin, Dizel | Ön | AT | 2 |
|  |  | III Restaylinq (M300) [281] | 2020 – i.z. | SUV 5 qapı | Benzin | Ön | AT | 1 |
|  |  | IV [18] | 2024 – i.z. | SUV 5 qapı | Benzin, Hibrid | Tam, Ön | AT | 2 |
| **Malibu** (970) | 2 | IV [18] | 1978 – 1983 | Sedan | Benzin, Dizel | Arxa | AT, MT | 3 |
|  |  | V [19] | 1996 – 2000 | Sedan | Benzin | Ön | AT | 1 |
|  |  | V Restaylinq [234] | 2000 – 2003 | Sedan | Benzin | Ön | AT | 1 |
|  |  | VI [20] | 2003 – 2006 | Hb 5 qapı, Sedan | Benzin | Ön | AT | 2 |
|  |  | VI Restaylinq [21] | 2006 – 2008 | Hb 5 qapı, Sedan | Benzin | Ön | AT | 2 |
|  |  | VII [22] | 2008 – 2012 | Sedan | Benzin, Hibrid | Ön | AT | 2 |
|  |  | VIII [24] | 2011 – 2014 | Sedan | Benzin, Dizel, Hibrid | Ön | AT | 3 |
|  |  | VIII Restaylinq [25] | 2013 – 2016 | Sedan | Benzin | Ön | AT | 1 |
|  |  | IX [213] | 2015 – 2018 | Sedan | Benzin, Hibrid | Ön | AT, Variator | 2 |
|  |  | IX Restaylinq [344] | 2018 – 2025 | Sedan | Benzin, Dizel, Hibrid | Ön | AT, Reduktor, Variator | 3 |
| **Cobalt** (677) | 0 | I [32] | 2004 – 2010 | Kupe, Sedan | Benzin | Ön | MT | 2 |
|  |  | II [45] | 2011 – 2016 | Sedan | Benzin | Ön | MT | 1 |
|  |  | II Restaylinq [46] | 2020 – i.z. | Sedan | Benzin | Ön | MT | 1 |
| **Aveo** (639) | 1 | I (T200) [32] | 2002 – 2008 | Hb 5 qapı, Sedan | Benzin | Ön | MT | 2 |
|  |  | I Restaylinq (T250) [44] | 2006 – 2022 | Hb 3 qapı, Hb 5 qapı, Sedan | Benzin | Ön | MT | 3 |
|  |  | II (T300) [45] | 2011 – 2019 | Hb 5 qapı, Sedan | Benzin, Dizel | Ön | MT | 4 |
|  |  | II Restaylinq [46] | 2016 – 2020 | Sedan | Benzin | Ön | MT | 1 |
|  |  | III [17] | 2023 – i.z. | Hb 5 qapı, Sedan | Benzin | Ön | MT | 2 |
| **Alero** (1350) | 0 | I [32] | 1999 – 2004 | Sedan | Benzin | Ön | MT | 1 |
| **Apache** (6556) | 0 | I [32] | 1955 – 1960 | Pikap tək kabin | Benzin | Tam | AT | 1 |
| **Astra** (1246) | 0 | I [32] | 1998 – 2011 | Hb 5 qapı, Sedan | Benzin, Dizel | Ön | MT | 3 |
| **Astro** (1085) | 0 | I [32] | 1985 – 2005 | Minivan | Benzin | Arxa | AT | 1 |
| **Avalanche** (843) | 0 | I [32] | 2001 – 2006 | Pikap ikiqat kabin | Benzin | Arxa | AT | 1 |
|  |  | II [45] | 2006 – 2013 | Pikap ikiqat kabin | Benzin | Arxa | AT | 1 |
| **Bel Air** (6557) | 0 | I [32] | 1949 – 1954 | Kabriolet, Kupe | Benzin | Arxa | MT | 2 |
|  |  | II [45] | 1955 – 1957 | Kabriolet, Kupe, Sedan, Univ 3 qapı | Benzin | Arxa | MT | 4 |
| **Beretta** (6558) | 0 | I [32] | 1987 – 1996 | Kupe | Benzin | Ön | MT | 1 |
| **Blazer** (363) | 0 | II [45] | 1994 – 1998 | SUV 3 qapı, SUV 5 qapı | Benzin | Arxa | MT | 2 |
|  |  | II Restaylinq [46] | 1998 – 2005 | SUV 3 qapı, SUV 5 qapı | Benzin | Arxa | MT | 2 |
|  |  | III [17] | 2018 – 2022 | SUV 5 qapı | Benzin | Ön | AT | 1 |
|  |  | III Restaylinq [281] | 2022 – i.z. | SUV 5 qapı | Benzin | Ön | AT | 1 |
| **Blazer EV** (8776) | 0 | I [32] | 2023 – i.z. | SUV 5 qapı | Elektro | Tam | Reduktor | 1 |
| **Blazer K5** (6559) | 0 | II [45] | 1972 – 1991 | SUV 3 qapı | Benzin, Dizel | Tam | AT, MT | 3 |
|  |  | III [17] | 1991 – 1994 | SUV 3 qapı | Benzin, Dizel | Tam | AT, MT | 3 |
| **Blazer S-10** (6560) | 0 | I [32] | 1982 – 1990 | SUV 3 qapı | Benzin, Dizel | Arxa | MT | 2 |
|  |  | I Restaylinq [44] | 1990 – 1994 | SUV 3 qapı, SUV 5 qapı | Benzin | Arxa | MT | 2 |
|  |  | II [45] | 1994 – 1997 | SUV 3 qapı, SUV 5 qapı | Benzin | Arxa | AT | 2 |
|  |  | II Restaylinq [46] | 1997 – 2000 | SUV 3 qapı, SUV 5 qapı | Benzin | Arxa | AT, MT | 2 |
|  |  | II Restaylinq 2 [449] | 2000 – 2005 | SUV 3 qapı, SUV 5 qapı | Benzin | Arxa | AT, MT | 2 |
| **Bolt** (4065) | 0 | I [32] | 2016 – 2021 | Hb 5 qapı | Elektro | Ön | Reduktor | 1 |
|  |  | I Restaylinq [44] | 2021 – i.z. | Hb 5 qapı | Elektro | Ön | Reduktor | 1 |
| **C-10** (6561) | 0 | I [32] | 1960 – 1988 | Pikap tək kabin | Benzin | Arxa | AT | 1 |
| **C/K** (6562) | 0 | II [45] | 1967 – 1972 | Pikap tək kabin | Benzin | Arxa | MT | 1 |
|  |  | III [17] | 1972 – 1991 | Pikap tək kabin | Benzin, Dizel | Arxa | AT, MT | 3 |
|  |  | IV (GMT400) [18] | 1988 – 2000 | Pikap bir yarım kabin, Pikap ikiqat kabin, Pikap tək kabin | Benzin, Dizel | Arxa | AT, MT | 9 |
| **Camaro** (475) | 0 | I [32] | 1967 – 1969 | Kabriolet, Kupe | Benzin | Arxa | MT | 2 |
|  |  | II [45] | 1970 – 1981 | Kupe | Benzin | Arxa | MT | 1 |
|  |  | III [17] | 1982 – 1985 | Kupe | Benzin | Arxa | MT | 1 |
|  |  | III Restaylinq [281] | 1985 – 1992 | Kupe | Benzin | Arxa | MT | 1 |
|  |  | IV [18] | 1992 – 1998 | Kabriolet, Kupe | Benzin | Arxa | MT | 2 |
|  |  | IV Restaylinq [232] | 1998 – 2002 | Kabriolet, Kupe | Benzin | Arxa | MT | 2 |
|  |  | V [19] | 2009 – 2013 | Kabriolet, Kupe | Benzin | Arxa | MT | 2 |
|  |  | V Restaylinq [234] | 2013 – 2015 | Kabriolet, Kupe | Benzin | Arxa | MT | 2 |
|  |  | VI [20] | 2015 – 2018 | Kabriolet, Kupe | Benzin | Arxa | AT, MT | 2 |
|  |  | VI Restaylinq [21] | 2018 – 2023 | Kabriolet, Kupe | Benzin | Arxa | AT, MT | 2 |
| **Caprice** (559) | 0 | I [32] | 1965 – 1970 | Sedan | Benzin | Arxa | AT | 1 |
|  |  | II [45] | 1970 – 1976 | Sedan | Benzin | Arxa | AT | 1 |
|  |  | III [17] | 1976 – 1990 | Sedan | Benzin | Arxa | AT | 1 |
|  |  | IV [18] | 1990 – 1996 | Sedan, Univ 5 qapı | Benzin | Arxa | AT | 2 |
|  |  | V [19] | 1999 – 2006 | Sedan | Benzin | Arxa | AT | 1 |
|  |  | VI [20] | 2006 – 2017 | Sedan | Benzin | Arxa | AT | 1 |
| **Captiva** (715) | 0 | I [32] | 2006 – 2011 | SUV 5 qapı | Benzin, Dizel | Ön | AT, MT | 3 |
|  |  | I Restaylinq [44] | 2011 – 2013 | SUV 5 qapı | Benzin, Dizel | Ön | AT, MT | 2 |
|  |  | I Restaylinq 2 [241] | 2013 – 2016 | SUV 5 qapı | Benzin, Dizel | Ön | AT, MT | 2 |
|  |  | I Restaylinq 3 [292] | 2015 – 2018 | SUV 5 qapı | Benzin, Dizel | Tam | AT, MT | 3 |
|  |  | II [45] | 2018 – i.z. | SUV 5 qapı | Benzin | Ön | MT | 1 |
|  |  | II Restaylinq [46] | 2021 – i.z. | SUV 5 qapı | Benzin | Ön | Variator | 1 |
| **Cavalier** (364) | 0 | I [32] | 1982 – 1987 | Sedan | Benzin | Ön | MT | 1 |
|  |  | II [45] | 1988 – 1994 | Kabriolet, Kupe, Sedan, Univ 5 qapı | Benzin | Ön | MT | 4 |
|  |  | III [17] | 1995 – 2005 | Kabriolet, Kupe, Sedan | Benzin | Ön | MT | 3 |
| **Celebrity** (2925) | 0 | I [32] | 1982 – 1990 | Sedan | Benzin | Ön | MT | 1 |
| **Celta** (6564) | 0 | I [32] | 2000 – 2006 | Hb 3 qapı, Hb 5 qapı | Benzin | Ön | MT | 2 |
| **Chevelle** (6565) | 0 | I [32] | 1963 – 1967 | Kupe, Sedan | Benzin | Arxa | AT | 2 |
|  |  | II [45] | 1967 – 1972 | Kabriolet, Kupe | Benzin | Arxa | AT | 2 |
|  |  | III [17] | 1973 – 1977 | Kupe | Benzin | Arxa | MT | 1 |
| **Chevette** (6566) | 0 | I [32] | 1975 – 1987 | Hb 3 qapı, Hb 5 qapı | Benzin, Dizel | Arxa | AT, MT | 6 |
| **Citation** (6567) | 0 | I [32] | 1980 – 1985 | Hb 5 qapı | Benzin | Arxa | MT | 1 |
| **Classic** (6568) | 0 | I [32] | 2004 – 2008 | Sedan | Benzin | Ön | AT | 1 |
| **Colorado** (2736) | 0 | I [32] | 2004 – 2012 | Pikap bir yarım kabin, Pikap ikiqat kabin, Pikap tək kabin | Benzin | Arxa | MT | 3 |
|  |  | II [45] | 2012 – 2022 | Pikap bir yarım kabin, Pikap ikiqat kabin | Benzin, Dizel | Arxa, Tam | AT, MT | 4 |
|  |  | III [17] | 2022 – i.z. | Pikap ikiqat kabin | Benzin | Arxa | AT | 1 |
| **Corsa** (6569) | 0 | I [32] | 1994 – 2004 | Hb 3 qapı, Hb 5 qapı, Sedan, Univ 5 qapı | Benzin, Dizel | Ön | MT | 5 |
| **Corsica** (932) | 0 | I [32] | 1987 – 1996 | Sedan | Benzin | Ön | MT | 1 |
| **Corvair** (6570) | 0 | I [32] | 1959 – 1964 | Kabriolet, Kupe, Sedan, Univ 5 qapı | Benzin | Arxa | MT | 4 |
|  |  | II [45] | 1965 – 1969 | Kupe, Sedan | Benzin | Arxa | MT | 2 |
| **Corvette** (604) | 0 | C1 [1766] | 1953 – 1962 | Kabriolet, Kupe | Benzin | Arxa | MT | 2 |
|  |  | C2 [1767] | 1963 – 1967 | Kabriolet, Kupe | Benzin | Arxa | MT | 2 |
|  |  | C3 [1768] | 1968 – 1982 | Kabriolet, Kupe | Benzin | Arxa | MT | 2 |
|  |  | C4 [1769] | 1984 – 1998 | Kabriolet, Kupe | Benzin | Arxa | AT, MT | 2 |
|  |  | C5 [1770] | 1997 – 2004 | Kupe, Rodster | Benzin | Arxa | MT | 2 |
|  |  | C6 [1771] | 2004 – 2014 | Kabriolet, Kupe | Benzin | Arxa | MT | 2 |
|  |  | C7 [1772] | 2013 – 2019 | Kabriolet, Kupe | Benzin | Arxa | MT | 2 |
|  |  | C8 [1773] | 2020 – i.z. | Kabriolet, Tarqa | Benzin, Hibrid | Arxa, Tam | Robot | 3 |
| **Cruze (HR)** (6571) | 0 | I [32] | 2001 – 2008 | Hb 5 qapı | Benzin | Ön | AT | 1 |
| **CSV CR8** (6563) | 0 | I [32] | 2008 – 2009 | Sedan | Benzin | Arxa | MT | 1 |
| **Damas** (1152) | 0 | I [32] | 2021 – i.z. | Minivan | Benzin | Arxa | MT | 1 |
| **Deluxe** (6572) | 0 | II [45] | 1949 – 1952 | Sedan | Benzin | Arxa | MT | 1 |
| **El Camino** (6573) | 0 | I [32] | 1959 – 1960 | Pikap tək kabin | Benzin | Arxa | MT | 1 |
|  |  | II [45] | 1964 – 1967 | Pikap tək kabin | Benzin | Arxa | MT | 1 |
|  |  | III [17] | 1968 – 1972 | Pikap tək kabin | Benzin | Arxa | MT | 1 |
|  |  | IV [18] | 1973 – 1977 | Pikap tək kabin | Benzin | Arxa | MT | 1 |
|  |  | V [19] | 1978 – 1987 | Pikap tək kabin | Benzin, Dizel | Arxa | MT | 2 |
| **Epica** (627) | 0 | II (V250) [45] | 2006 – 2008 | Sedan | Benzin, Dizel | Ön | AT, MT | 3 |
|  |  | II Restaylinq (V250) [46] | 2008 – 2012 | Sedan | Benzin | Ön | MT | 1 |
|  |  | II Restaylinq 2 (V250) [449] | 2012 – 2014 | Sedan | Benzin | Ön | MT | 1 |
| **Equinox EV** (9091) | 0 | I [32] | 2024 – i.z. | SUV 5 qapı | Elektro | Ön | Reduktor | 1 |
| **Evanda** (362) | 0 | I [32] | 2004 – 2006 | Sedan | Benzin | Ön | MT | 1 |
| **Express** (765) | 0 | I [32] | 1996 – 2002 | Furqon, Minivan | Benzin, Dizel | Arxa | AT | 3 |
|  |  | II [45] | 2002 – i.z. | Furqon, Minivan | Benzin, Dizel | Arxa | AT | 4 |
| **Fleetmaster** (6574) | 0 | I [32] | 1946 – 1948 | Kabriolet | Benzin | Arxa | MT | 1 |
| **Groove** (6575) | 0 | I [32] | 2020 – i.z. | SUV 5 qapı | Benzin | Ön | Variator | 1 |
| **HHR** (671) | 0 | I [32] | 2005 – 2011 | Furqon, Univ 5 qapı | Benzin | Ön | AT | 2 |
| **Impala** (2475) | 0 | II [45] | 1958 – 1960 | Kabriolet, Kupe, Sedan | Benzin | Arxa | MT | 3 |
|  |  | IV [18] | 1964 – 1970 | Kabriolet, Kupe, Sedan, Univ 5 qapı | Benzin | Arxa | MT | 4 |
|  |  | V [19] | 1970 – 1976 | Kabriolet, Kupe, Sedan | Benzin | Arxa | MT | 3 |
|  |  | VII [22] | 1994 – 1996 | Sedan | Benzin | Arxa | AT | 1 |
|  |  | VIII [24] | 1999 – 2006 | Sedan | Benzin | Ön | AT | 1 |
|  |  | IX [213] | 2006 – 2016 | Sedan | Benzin | Ön | AT | 1 |
|  |  | X [218] | 2013 – 2020 | Sedan | Benzin, Hibrid | Ön | AT | 2 |
| **Kalos** (2866) | 0 | I [32] | 2003 – 2008 | Hb 3 qapı, Hb 5 qapı | Benzin | Ön | MT | 2 |
| **Lacetti** (361) | 0 | I [32] | 2004 – 2013 | Hb 5 qapı, Sedan, Univ 5 qapı | Benzin, Dizel | Ön | MT | 5 |
|  |  | I Restaylinq [44] | 2013 – 2024 | Sedan | Benzin | Ön | MT | 1 |
| **Lanos** (1340) | 0 | I [32] | 2002 – 2009 | Sedan | Benzin | Ön | MT | 1 |
| **Lumina** (365) | 0 | I [32] | 1989 – 2001 | Sedan | Benzin | Ön | AT | 1 |
| **Lumina APV** (6577) | 0 | I [32] | 1989 – 1996 | Minivan | Benzin | Ön | AT | 1 |
| **LUV D-MAX** (6576) | 0 | I [32] | 2006 – 2011 | Pikap ikiqat kabin | Benzin, Dizel | Arxa | MT | 2 |
| **Master** (6579) | 0 | I [32] | 1933 – 1940 | Kabriolet, Kupe, Sedan | Benzin | Arxa | MT | 3 |
| **Matiz** (2984) | 0 | I (M150) [32] | 2004 – 2005 | Hb 5 qapı | Benzin | Ön | MT | 1 |
|  |  | II (M200) [45] | 2005 – 2007 | Hb 5 qapı | Benzin | Ön | MT | 1 |
|  |  | III (M250) [17] | 2007 – 2010 | Hb 5 qapı | Benzin | Ön | MT | 1 |
| **Menlo** (4383) | 0 | I [32] | 2020 – i.z. | Hb 5 qapı | Elektro | Ön | Reduktor | 1 |
| **Metro** (6580) | 0 | I [32] | 1998 – 2001 | Hb 3 qapı, Sedan | Benzin | Ön | MT | 2 |
| **Monte Carlo** (6581) | 0 | I [32] | 1970 – 1972 | Kupe | Benzin | Arxa | AT | 1 |
|  |  | II [45] | 1973 – 1977 | Kupe | Benzin | Arxa | AT | 1 |
|  |  | III [17] | 1978 – 1980 | Kupe | Benzin | Arxa | AT | 1 |
|  |  | IV [18] | 1980 – 1988 | Kupe | Benzin | Arxa | AT | 1 |
|  |  | V [19] | 1994 – 1999 | Kupe | Benzin | Ön | AT | 1 |
|  |  | VI [20] | 1999 – 2007 | Kupe | Benzin | Ön | AT | 1 |
| **Monza** (5073) | 0 | I (NA Market) [32] | 1975 – 1977 | Kupe | Benzin | Arxa | MT | 1 |
|  |  | I Restaylinq (NA Market) [44] | 1978 – 1980 | Kupe | Benzin | Arxa | MT | 1 |
|  |  | I [32] | 1982 – 1996 | Sedan | Benzin | Ön | MT | 1 |
|  |  | II [45] | 2019 – 2022 | Sedan | Benzin | Ön | MT | 1 |
|  |  | IV Restaylinq (T1XX) [232] | 2022 – i.z. | Sedan | Benzin | Ön | AT | 1 |
| **MW** (6578) | 0 | I [32] | 2001 – 2010 | Hb 5 qapı | Benzin | Ön | AT | 1 |
| **Nexia** (4127) | 0 | II [45] | 2016 – 2024 | Sedan | Benzin | Ön | MT | 1 |
| **Niva** (360) | 0 | I [32] | 2002 – 2009 | SUV 5 qapı | Benzin | Tam | MT | 1 |
|  |  | I Restaylinq [44] | 2009 – 2020 | SUV 5 qapı | Benzin | Tam | MT | 1 |
| **Nova** (6582) | 0 | III [17] | 1967 – 1974 | Kupe | Benzin | Arxa | MT | 1 |
|  |  | VI [20] | 1985 – 1988 | Hb 5 qapı, Sedan | Benzin | Ön | MT | 2 |
| **Nubira** (2581) | 0 | I [32] | 2003 – 2010 | Sedan, Univ 5 qapı | Benzin, Dizel | Ön | AT, MT | 4 |
| **Omega** (6583) | 0 | A [1098] | 1992 – 1998 | Sedan, Univ 5 qapı | Benzin | Arxa | MT | 2 |
|  |  | B [1099] | 1998 – 2007 | Sedan | Benzin | Arxa | MT | 1 |
| **Onix** (4790) | 0 | I [32] | 2012 – 2019 | Hb 5 qapı | Benzin | Ön | MT | 1 |
|  |  | I Restaylinq [44] | 2016 – 2019 | Hb 5 qapı | Benzin | Ön | MT | 1 |
|  |  | II [45] | 2019 – i.z. | Hb 5 qapı, Sedan | Benzin | Ön | MT | 2 |
| **Orlando** (1218) | 0 | I (J309) [32] | 2009 – 2017 | Kompakt-Van | Benzin, Dizel | Ön | AT, MT | 2 |
|  |  | II [45] | 2018 – 2023 | Kompakt-Van | Benzin | Ön | MT | 1 |
| **Prizm** (6584) | 0 | I [32] | 1997 – 2002 | Sedan | Benzin | Ön | MT | 1 |
| **Rezzo** (622) | 0 | I [32] | 2000 – 2008 | Kompakt-Van | Benzin | Ön | MT | 1 |
| **S-10** (1282) | 0 | I [32] | 1982 – 1994 | Pikap bir yarım kabin, Pikap tək kabin | Benzin | Arxa | MT | 2 |
|  |  | II [45] | 1993 – 2012 | Pikap bir yarım kabin, Pikap ikiqat kabin, Pikap tək kabin | Benzin | Arxa | MT | 3 |
| **Sail** (6587) | 0 | II [45] | 2010 – 2014 | Sedan | Benzin | Ön | MT | 1 |
| **Silverado** (2334) | 0 | I (GMT800) [32] | 1998 – 2003 | Pikap bir yarım kabin, Pikap ikiqat kabin, Pikap tək kabin | Benzin | Arxa | MT | 3 |
|  |  | I Restaylinq (GMT800) [44] | 2002 – 2007 | Pikap bir yarım kabin, Pikap ikiqat kabin, Pikap tək kabin | Benzin | Arxa | AT | 3 |
|  |  | II (GMT900) [45] | 2007 – 2013 | Pikap bir yarım kabin, Pikap ikiqat kabin, Pikap tək kabin | Benzin, Dizel, Hibrid | Arxa | AT | 7 |
|  |  | III (K2XX) [17] | 2013 – 2015 | Pikap bir yarım kabin, Pikap ikiqat kabin, Pikap tək kabin | Benzin | Arxa | AT | 3 |
|  |  | III Restaylinq (K2XX) [281] | 2015 – 2019 | Pikap ikiqat kabin, Pikap tək kabin | Benzin | Arxa | AT | 2 |
|  |  | IV (T1XX) [18] | 2019 – 2022 | Pikap bir yarım kabin, Pikap ikiqat kabin, Pikap tək kabin | Benzin, Dizel | Arxa | AT | 6 |
|  |  | IV Restaylinq (T1XX) [232] | 2022 – i.z. | Pikap ikiqat kabin, Pikap tək kabin | Benzin, Dizel, Elektro | Arxa, Tam | AT, Reduktor | 5 |
| **Sonic** (3477) | 0 | I [32] | 2011 – 2016 | Hb 5 qapı, Sedan | Benzin | Ön | MT | 2 |
|  |  | I Restaylinq [44] | 2016 – 2020 | Hb 5 qapı, Sedan | Benzin | Ön | MT | 2 |
| **Spark** (386) | 0 | II [45] | 2005 – 2009 | Hb 5 qapı | Benzin | Ön | MT | 1 |
|  |  | III [17] | 2009 – 2016 | Hb 5 qapı | Benzin, Elektro | Ön | MT, Reduktor | 2 |
|  |  | IV [18] | 2015 – 2022 | Hb 5 qapı | Benzin | Ön | MT | 1 |
|  |  | IV Restaylinq [232] | 2018 – i.z. | Hb 5 qapı | Benzin | Ön | MT | 1 |
|  |  | III Restaylinq (M300) [281] | 2020 – i.z. | Hb 5 qapı | Benzin | Ön | AT | 1 |
| **Spark EUV** (8777) | 0 | I [32] | 2025 – i.z. | SUV 5 qapı | Elektro | Ön | Reduktor | 1 |
| **Special DeLuxe** (6588) | 0 | I [32] | 1941 – 1948 | Sedan | Benzin | Arxa | MT | 1 |
| **Spin** (6589) | 0 | I [32] | 2012 – 2018 | Minivan | Benzin | Ön | MT | 1 |
| **SS** (6585) | 0 | I [32] | 2013 – 2015 | Sedan | Benzin | Arxa | AT | 1 |
|  |  | I Restaylinq [44] | 2015 – 2017 | Sedan | Benzin | Arxa | MT | 1 |
| **SSR** (6586) | 0 | I [32] | 2003 – 2006 | Pikap tək kabin | Benzin | Arxa | AT | 1 |
| **Starcraft** (6590) | 0 | I [32] | 1992 – 1996 | Minivan | Benzin, Dizel | Tam | AT, MT | 3 |
| **Suburban** (452) | 0 | VIII [24] | 1973 – 1991 | SUV 5 qapı | Benzin, Dizel | Arxa | AT, MT | 3 |
|  |  | IX [213] | 1991 – 2001 | SUV 5 qapı | Benzin, Dizel | Arxa | AT | 2 |
|  |  | X [218] | 2000 – 2006 | SUV 5 qapı | Benzin | Arxa | AT | 1 |
|  |  | XI [219] | 2006 – 2014 | SUV 5 qapı | Benzin | Arxa | AT | 1 |
|  |  | XII [220] | 2014 – 2020 | SUV 5 qapı | Benzin | Arxa | AT | 1 |
|  |  | XIII [221] | 2020 – i.z. | SUV 5 qapı | Benzin, Dizel | Arxa | AT | 2 |
|  |  | XIII Restaylinq [2440] | 2024 – i.z. | SUV 5 qapı | Benzin, Dizel | Arxa | AT | 2 |
| **Tacuma** (1321) | 0 | I [32] | 2000 – 2008 | Kompakt-Van | Benzin | Ön | AT, MT | 3 |
| **Tahoe** (705) | 0 | I (GMT400) [32] | 1994 – 2000 | SUV 3 qapı, SUV 5 qapı | Benzin, Dizel | Arxa, Tam | AT, MT | 6 |
|  |  | II (GMT800) [45] | 1999 – 2007 | SUV 5 qapı | Benzin | Arxa | AT | 1 |
|  |  | III (GMT900) [17] | 2006 – 2014 | SUV 5 qapı | Benzin, Hibrid | Arxa, Tam | AT, Variator | 3 |
|  |  | IV (K2UC) [18] | 2013 – 2021 | SUV 5 qapı | Benzin | Arxa | AT | 1 |
|  |  | V (GMT T1xx) [19] | 2019 – i.z. | SUV 5 qapı | Benzin | Tam | AT | 1 |
|  |  | V Restaylinq [234] | 2024 – i.z. | SUV 5 qapı | Benzin, Dizel | Arxa, Tam | AT | 2 |
| **Tavera** (6591) | 0 | I [32] | 2002 – 2017 | Kompakt-Van | Benzin | Arxa | MT | 1 |
| **Tracker** (1255) | 0 | I [32] | 1989 – 1998 | SUV 3 qapı, SUV 5 qapı, SUV açıq | Benzin | Arxa | MT | 3 |
|  |  | II [45] | 1998 – 2016 | SUV 5 qapı, SUV açıq | Benzin | Arxa | MT | 2 |
|  |  | III [17] | 2013 – 2020 | SUV 5 qapı | Benzin, Dizel | Ön | AT, MT | 3 |
|  |  | III Restaylinq [281] | 2016 – 2021 | SUV 5 qapı | Benzin | Tam | MT | 1 |
|  |  | IV [18] | 2019 – i.z. | SUV 5 qapı | Benzin | Ön | MT | 1 |
| **TrailBlazer** (718) | 0 | I [32] | 2001 – 2006 | SUV 5 qapı | Benzin | Arxa | MT | 1 |
|  |  | I Restaylinq [44] | 2005 – 2009 | SUV 5 qapı | Benzin | Arxa | AT | 1 |
|  |  | II [45] | 2012 – 2016 | SUV 5 qapı | Benzin, Dizel | Tam | AT, MT | 3 |
|  |  | II Restaylinq [46] | 2016 – 2022 | SUV 5 qapı | Benzin, Dizel | Arxa, Tam | AT | 2 |
|  |  | III [17] | 2020 – 2024 | SUV 5 qapı | Benzin | Ön | Variator | 1 |
|  |  | III Restaylinq [281] | 2023 – i.z. | SUV 5 qapı | Benzin | Ön | Variator | 1 |
| **Trans Sport** (6592) | 0 | I [32] | 1996 – 2005 | Minivan | Benzin | Ön | AT | 1 |
| **Traverse** (914) | 0 | I [32] | 2008 – 2012 | SUV 5 qapı | Benzin | Ön | AT | 1 |
|  |  | I Restaylinq [44] | 2012 – 2017 | SUV 5 qapı | Benzin | Ön | AT | 1 |
|  |  | II [45] | 2017 – 2021 | SUV 5 qapı | Benzin | Ön | AT | 1 |
|  |  | III [17] | 2024 – i.z. | SUV 5 qapı | Benzin | Tam | AT | 1 |
| **Trax** (2537) | 1 | I [32] | 2012 – 2017 | SUV 5 qapı | Benzin, Dizel | Ön | AT, MT | 2 |
|  |  | I Restaylinq [44] | 2016 – 2022 | SUV 5 qapı | Benzin, Dizel | Ön | AT, MT | 3 |
|  |  | II [45] | 2023 – i.z. | SUV 5 qapı | Benzin | Ön | AT | 1 |
| **Uplander** (6593) | 0 | I [32] | 2004 – 2008 | Minivan | Benzin | Ön | AT | 1 |
| **Van** (366) | 0 | I [32] | 1971 – 1996 | Minivan | Benzin, Dizel | Arxa, Tam | AT, MT | 3 |
| **Vectra** (6594) | 0 | B [1099] | 1993 – 1996 | Sedan | Benzin | Ön | MT | 1 |
|  |  | B Restaylinq [1100] | 1996 – 2005 | Sedan | Benzin | Ön | MT | 1 |
| **Venture** (1420) | 0 | I [32] | 1996 – 2005 | Kompakt-Van | Benzin | Ön | AT | 1 |
| **Viva** (1247) | 0 | I [32] | 2004 – 2008 | Sedan | Benzin | Ön | MT | 1 |
| **Volt** (3406) | 0 | I [32] | 2010 – 2015 | Liftbek | Plug-in Hibrid | Ön | Variator | 1 |
|  |  | II (D2LC) [45] | 2015 – 2019 | Liftbek | Plug-in Hibrid | Ön | Variator | 1 |
| **Zafira** (6595) | 0 | I [32] | 2001 – 2012 | Kompakt-Van | Benzin | Ön | MT | 1 |


## 7. Açıq təkliflər (sahibin qərarı)
- Populyar sıraya `Fusion (North America)` (5285) əlavə etmək və ya `Fusion` əvəzinə qoymaq — bazarda Fusion elanlarının əksəriyyəti ABŞ sedanıdır. Kuratorlu sahədir, mən dəyişmirəm.
- `Gran Torino` 9564: shard nəsil məlumatı yoxdur — mərkəzi fetch ilə doldurulmalı, yoxsa picker-dən gizlədilməlidir (boş profil).
- `Transit` 91 və digər kommersiya modelləri: mənbənin minik elan formasında yoxdur; bizim 7 Transit elanı üçün qərar lazımdır (kommersiya bölməsi və ya istisna olaraq picker-də saxlamaq).
### Cruze (1058)

- **I (J300)** [32] 2009 – 2012
  - 14416: Hetçbek, 5 qapı · Benzin · 1598cc 109 a.g. · Ön · Mexaniki (MT)
  - 14424: Hetçbek, 5 qapı · Dizel · 1991cc 150 a.g. · Ön · Mexaniki (MT)
  - 14972: Sedan · Benzin · 1364cc 140 a.g. · Ön · Mexaniki (MT)
  - 61694: Sedan · Dizel · 1991cc 150 a.g. · Ön · Mexaniki (MT)
  - 61693: Sedan · Dizel · 1991cc 150 a.g. · Ön · Avtomat (AT)
- **I Restaylinq (J300)** [44] 2012 – 2016
  - 14427: Hetçbek, 5 qapı · Benzin · 1362cc 140 a.g. · Ön · Mexaniki (MT)
  - 14431: Hetçbek, 5 qapı · Dizel · 1686cc 110 a.g. · Ön · Mexaniki (MT)
  - 14437: Hetçbek, 5 qapı · Dizel · 1998cc 163 a.g. · Ön · Avtomat (AT)
  - 61696: Sedan · Benzin · 1362cc 140 a.g. · Ön · Mexaniki (MT)
  - 61699: Sedan · Dizel · 1686cc 130 a.g. · Ön · Mexaniki (MT)
  - 61703: Sedan · Dizel · 1998cc 163 a.g. · Ön · Avtomat (AT)
  - 61707: Universal, 5 qapı · Benzin · 1398cc 100 a.g. · Ön · Mexaniki (MT)
  - 61683: Universal, 5 qapı · Dizel · 1686cc 110 a.g. · Ön · Mexaniki (MT)
  - 61717: Universal, 5 qapı · Dizel · 1998cc 163 a.g. · Ön · Avtomat (AT)
- **II (D2LC)** [45] 2015 – 2019
  - 14364: Hetçbek, 5 qapı · Benzin · 1399cc 155 a.g. · Ön · Mexaniki (MT)
  - 61705: Sedan · Benzin · 1399cc 153 a.g. · Ön · Mexaniki (MT)
  - 61706: Sedan · Dizel · 1598cc 137 a.g. · Ön · Mexaniki (MT)
  - 61678: Sedan · Dizel · 1598cc 137 a.g. · Ön · Avtomat (AT)
- **II Restaylinq (D2LC)** [46] 2018 – 2019
  - 14440: Hetçbek, 5 qapı · Benzin · 1399cc 153 a.g. · Ön · Avtomat (AT)
  - 14441: Hetçbek, 5 qapı · Dizel · 1598cc 137 a.g. · Ön · Avtomat (AT)
  - 61689: Sedan · Benzin · 1399cc 153 a.g. · Ön · Avtomat (AT)
  - 61644: Sedan · Dizel · 1598cc 137 a.g. · Ön · Avtomat (AT)

### Equinox (1940)

- **I** [32] 2004 – 2009
  - 61736: Offroader / SUV, 5 qapı · Benzin · 3350cc 185 a.g. · Ön · Avtomat (AT)
- **II** [45] 2009 – 2015
  - 61739: Offroader / SUV, 5 qapı · Benzin · 2384cc 182 a.g. · Ön · Avtomat (AT)
- **II Restaylinq** [46] 2015 – 2017
  - 61745: Offroader / SUV, 5 qapı · Benzin · 2384cc 182 a.g. · Ön · Avtomat (AT)
- **III** [17] 2017 – 2021
  - 82363: Offroader / SUV, 5 qapı · Benzin · 1490cc 170 a.g. · Ön · Avtomat (AT)
  - 32441: Offroader / SUV, 5 qapı · Dizel · 1598cc 137 a.g. · Ön · Avtomat (AT)
- **III Restaylinq (M300)** [281] 2020 – i.z.
  - 61753: Offroader / SUV, 5 qapı · Benzin · 1499cc 170 a.g. · Ön · Avtomat (AT)
- **IV** [18] 2024 – i.z.
  - 79688: Offroader / SUV, 5 qapı · Benzin · 1490cc 175 a.g. · Tam · Avtomat (AT)
  - 79689: Offroader / SUV, 5 qapı · Hibrid · 1498cc 370 a.g. · Ön · Avtomat (AT)

### Malibu (970)

- **IV** [18] 1978 – 1983
  - 61771: Sedan · Benzin · 3300cc 95 a.g. · Arxa · Mexaniki (MT)
  - 61832: Sedan · Dizel · 4300cc 85 a.g. · Arxa · Mexaniki (MT)
  - 61833: Sedan · Dizel · 4300cc 85 a.g. · Arxa · Avtomat (AT)
- **V** [19] 1996 – 2000
  - 61835: Sedan · Benzin · 2393cc 150 a.g. · Ön · Avtomat (AT)
- **V Restaylinq** [234] 2000 – 2003
  - 61837: Sedan · Benzin · 3135cc 173 a.g. · Ön · Avtomat (AT)
- **VI** [20] 2003 – 2006
  - 14450: Hetçbek, 5 qapı · Benzin · 3498cc 203 a.g. · Ön · Avtomat (AT)
  - 61838: Sedan · Benzin · 2198cc 147 a.g. · Ön · Avtomat (AT)
- **VI Restaylinq** [21] 2006 – 2008
  - 61870: Hetçbek, 5 qapı · Benzin · 3498cc 203 a.g. · Ön · Avtomat (AT)
  - 61841: Sedan · Benzin · 2198cc 147 a.g. · Ön · Avtomat (AT)
- **VII** [22] 2008 – 2012
  - 61847: Sedan · Benzin · 2384cc 167 a.g. · Ön · Avtomat (AT)
  - 61845: Sedan · Hibrid · 2384cc 166 a.g. · Ön · Avtomat (AT)
- **VIII** [24] 2011 – 2014
  - 61851: Sedan · Benzin · 1998cc 263 a.g. · Ön · Avtomat (AT)
  - 61850: Sedan · Dizel · 1956cc 160 a.g. · Ön · Avtomat (AT)
  - 61854: Sedan · Hibrid · 2384cc 200 a.g. · Ön · Avtomat (AT)
- **VIII Restaylinq** [25] 2013 – 2016
  - 61858: Sedan · Benzin · 1998cc 259 a.g. · Ön · Avtomat (AT)
- **IX** [213] 2015 – 2018
  - 61860: Sedan · Benzin · 1490cc 160 a.g. · Ön · Avtomat (AT)
  - 61861: Sedan · Hibrid · 1800cc 182 a.g. · Ön · Avtomat (Variator) · `FHEV`
- **IX Restaylinq** [344] 2018 – 2025
  - 61863: Sedan · Benzin · 1341cc 156 a.g. · Ön · Avtomat (Variator)
  - 79371: Sedan · Dizel · 1598cc 136 a.g. · Ön · Avtomat (AT)
  - 61865: Sedan · Hibrid · 1796cc 124 a.g. · Ön · Avtomat (Reduktor) · `Hybrid`

### Cobalt (677)

- **I** [32] 2004 – 2010
  - 8332: Kupe · Benzin · 1998cc 205 a.g. · Ön · Mexaniki (MT)
  - 61461: Sedan · Benzin · 2198cc 145 a.g. · Ön · Mexaniki (MT)
- **II** [45] 2011 – 2016
  - 61471: Sedan · Benzin · 1485cc 105 a.g. · Ön · Mexaniki (MT)
- **II Restaylinq** [46] 2020 – i.z.
  - 80950: Sedan · Benzin · 1485cc 106 a.g. · Ön · Mexaniki (MT)

### Aveo (639)

- **I (T200)** [32] 2002 – 2008
  - 14383: Hetçbek, 5 qapı · Benzin · 1150cc 72 a.g. · Ön · Mexaniki (MT)
  - 61082: Sedan · Benzin · 1150cc 72 a.g. · Ön · Mexaniki (MT)
- **I Restaylinq (T250)** [44] 2006 – 2022
  - 65498: Hetçbek, 3 qapı · Benzin · 1206cc 84 a.g. · Ön · Mexaniki (MT)
  - 61098: Hetçbek, 5 qapı · Benzin · 1206cc 84 a.g. · Ön · Mexaniki (MT)
  - 61093: Sedan · Benzin · 1150cc 72 a.g. · Ön · Mexaniki (MT)
- **II (T300)** [45] 2011 – 2019
  - 14394: Hetçbek, 5 qapı · Benzin · 1229cc 70 a.g. · Ön · Mexaniki (MT)
  - 14396: Hetçbek, 5 qapı · Dizel · 1248cc 75 a.g. · Ön · Mexaniki (MT)
  - 79428: Sedan · Benzin · 1229cc 70 a.g. · Ön · Mexaniki (MT)
  - 82189: Sedan · Dizel · 1248cc 95 a.g. · Ön · Mexaniki (MT)
- **II Restaylinq** [46] 2016 – 2020
  - 61115: Sedan · Benzin · 1398cc 100 a.g. · Ön · Mexaniki (MT)
- **III** [17] 2023 – i.z.
  - 81293: Hetçbek, 5 qapı · Benzin · 1485cc 99 a.g. · Ön · Mexaniki (MT)
  - 81295: Sedan · Benzin · 1485cc 99 a.g. · Ön · Mexaniki (MT)

## 9. Tarixçə və istinadlar

- 2026-07-14 — shard son dəfə mənbədən çəkilib (`fetchedAt`); a442d86f Tacuma/Classic və başqa 303 modeli əlavə edib, DB backfill.
- 2026-10-18 — f8cb5211: spec-lərin model üzrə yanacaq tiplərini hər nəslə yaydığı bug düzəldi (Chevrolet-ə təsiri yox idi — hamısının real modu var).
- 2026-10-18 — import: `vehicle-catalog.json`-da Damas çıxdı, `adCount` 2104→2194; populyar sıra bərpa olundu. 41.json dəyişməyib.
- 2026-10-19 — sahib agentin ilk sessiyası: bax `AGENT-LOG.md`.
