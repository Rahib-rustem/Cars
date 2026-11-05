# Opel (make id 29) — bilik bazası

_Sahibi: `catalog-make-opel`. Son yeniləmə: 2026-10-19. Mənbə: lokal data (`vehicle-generations/29.json`, `vehicle-catalog.json`, `vehicle-model-specs.json`, `vehicle-picker-suggestions.json`), DB (`carsdb`), API (`localhost:8080`). Mənbəyə canlı müqayisə hələ aparılmayıb (NOTES.md: 0 model yoxlanılıb) — aşağıdakı "mənbə ilə fərqlər" bölməsi buna görə "şübhəli / canlı yoxlama lazımdır" kimi qeyd olunub._

## 1. Ümumi şəkil

| Göstərici | Dəyər |
|---|---|
| Shard | `backend/src/main/resources/data/vehicle-generations/29.json` — 51 model, 145 nəsil, `modelCount: 50` (Movano sayılmır) |
| Picker (`vehicle-catalog.json` → make `29` → `models`) | 50 model (Movano yoxdur) |
| DB | `vehicle_makes.id = 23` (`legacy_source_id = '29'`), 50 `vehicle_models` — catalog ilə eyni; `popular=t, sort_order=8` |
| `adCount` | HEAD 1639 → iş ağacında 1443 (import yeniləməsi) |
| `vehicle-model-specs.json` | 36 Opel modeli (`29:<modelId>`); 2026-10-18 düzəlişindən (f8cb5211) sonra yalnız modifikasiyası olmayan nəsilləri doldurur — Opel-də belə nəsil **yoxdur**, yəni specs heç nəyi dəyişmir |
| Bizim elanlar (`cars WHERE make='Opel'`) | **5** — hamısı `Astra` (id 64, 67, 98, 107, 142; illər 1998/1999/2005/2006/2009), hamısında `generation_id` və `modification_id` **NULL** |
| Saxlanmış filtrlər | DB-də saved-search cədvəli yoxdur (yalnız `favorites`) — təsir yoxdur |
| SEO hub | `/elanlar/marka/opel/<model-slug>` (köhnə `/cars/make/opel/<model>` → 308). Slug model adından yaranır — **model adının dəyişməsi URL-i dəyişir** |

## 2. Picker: populyar sıra (curated — toxunmaq olmaz)

`modelGroups` (populyar, sortOrder): 1 Astra (318) · 2 Vectra (319) · 3 Zafira (657) · 4 Vita (405) · 5 Meriva (1188). Qalan 45 model bir adsız qrupda əlifba ilə. DB-də eyni (`vehicle_models.popular/sort_order`). HEAD ilə iş ağacı arasında `modelGroups` **eynidir**.

`/picker-models` cavabında `suggested: true` ilk 23 modeldə: 5 populyar + `vehicle-picker-suggestions.json`-dakı 20 ad. Həmin 20 ad mənbənin **əlifba ilə ilk 20 modeli**dir (Adam … GT, içində bizdə olmayan `BedFord CF250`) — populyarlıq deyil. Bu bütün markalara aiddir (bax §6, kod/data qeydi).

Mənbə adlandırması: seriya qrupu yoxdur (`series: false` hamısında). Performans versiyaları ayrıca model kimi verilir: Astra OPC, Corsa OPC, Insignia OPC, Meriva OPC, Vectra OPC, Zafira OPC; Mokka və Mokka X ayrı modellərdir; Zafira Life ayrıca model; Crossland X / Grandland X "X" ilə (yeni "Grandland"/"Crossland" adı yoxdur).

## 3. Mənbə ilə fərqlər / şübhəli yerlər (canlı yoxlama gözləyir)

| # | Yer | Nə | Status |
|---|---|---|---|
| Q1 | Movano (1158) | Shard-da var (1 nəsil: II Restaylinq 2019–i.z., Furqon, 2.3 dizel), amma `vehicle-catalog.json` və DB-də yoxdur → picker-də görünmür; `/profile` boş qaytarır. Çox güman ki mənbədə kommersiya kateqoriyasındadır. Nəsil dəsti yarımçıq görünür (Movano A/B yoxdur) | canlı yoxlama lazımdır |
| Q2 | `BedFord CF250` | Mənbənin Opel model siyahısında var (suggestions faylı), bizdə heç yerdə yoxdur | canlı yoxlama lazımdır (minik/kommersiya?) |
| Q3 | Zafira B Restaylinq (gen 1100) | 2005–2014 — baza B (2005–2008) ilə eyni ildən başlayır; real facelift 2008. Mənbənin öz dəyəri ola bilər | canlı yoxlama lazımdır; uyğun gəlirsə saxla |
| Q4 | Kiril hərfləri | Corsa `В Restaylinq` (1844), Omega `А Restaylinq` (1103), Vectra `А Restaylinq` (1103) — ilk hərf kirildir. Mənbədən hərfi-hərf gəlib; dəyişmək mənbə uyğunluğunu pozar | mənbədə də belədirsə saxla (axtarış/sort üçün qeyd) |
| Q5 | Vita | Nəsillər `B` (1099, 1995–2000), `I Restaylinq` (44, 1997–2001), `C` (1101) — qarışıq adlandırma | canlı yoxlama lazımdır |
| Q6 | Combo | `Cargo` (2376) və `E Restaylinq` (1641) ikisi də 2021–2023 | mənbə quruluşu ola bilər |
| Q7 | Astra G 1998–2009 (sedan/hetçbek 2004+ satışı), Astra H Restaylinq 2006–2014 | uzun aralıqlar — mənbə ilə yoxlanmalıdır | canlı yoxlama lazımdır |

## 4. Xidmət qatı (API) yoxlaması — 2026-10-19

Hər 145 nəsil üçün `yearFrom` və `yearTo` ilində `/profile?year=&generationId=` çağırıldı; yanacaq, qutu, ötürücü, kuzov və modifikasiya sayı JSON ilə müqayisə edildi: **50 modelin hamısı tam uyğun**. Yeganə fərq Movano (Q1) — DB-də olmadığı üçün API heç nə vermir. Qeyd: mövcud olmayan model üçün `/profile` 404 əvəzinə ümumi standart kuzov siyahısı (Liftbek, Universal, Sedan, SUV, Fastbek, Kupe) qaytarır.

Skript: oxşarını təkrar etmək üçün — shard-dakı hər nəsil üçün profil çağır, `fuelTypes/transmissions/gears/categories` adlarını və `modifications` sayını müqayisə et.

## 5. Dəyişiklik təsiri — "bunu etsək problem olar" siyahısı

- **Astra adını/ID-sini dəyişmək və ya silmək** → 5 canlı elan (`cars.model='Astra'`) və `/elanlar/marka/opel/astra` hub-ı qırılar. NOT safe.
- **Populyar 5 modeldən birini silmək/adını dəyişmək** → `modelGroups` boş qalar, picker sırası pozular, hub URL dəyişər.
- **Nəsil silmək/yenidən nömrələmək** → elanlarımızda `generation_id` NULL olduğu üçün elanlara təsir yoxdur, amma mobil tətbiq və veb kaskadında yadda saxlanmış `generationId` (qaralama formalar) itər. Nəsil ID-ləri mənbənin ID-ləridir və modellər arasında təkrarlanır (məs. `1098` = Vectra A, Agila A, Kadett A …) — ID yalnız model daxilində unikaldır.
- **Movano əlavə etmək** (Q1) → `vehicle-catalog.json`-a yeni model + DB backfill tələb edir; populyar sıraya təsir etməməlidir (adsız qrupa əlifba ilə).
- **Import / `--force-refetch`** → `modelGroups`-u sıfırlaya bilər (2026-10-18 hadisəsi); bitdikdən sonra §2-dəki sıranı yoxla.

## 6. Kod / ümumi qeydlər (Opel-dən kənar — sahibinə bildirilib)

- `vehicle-picker-suggestions.json` = mənbənin hər marka üçün əlifba ilə ilk 20 modeli; `VehiclePickerSuggestions.java` bunu "suggested" kimi verir → Opel-də Adam/Admiral/Ascona kimi nadir modellər "tövsiyə" görünür. catalog-agent-ə aid.
- `/api/vehicle/makes/{m}/models/{unknown}/profile` 404 yox, standart kuzov siyahısı qaytarır.

## 7. Tarixçə

- 2026-07-12 … 2026-10-06: shard 4 commit-də yaradılıb/yenilənib (son: `a442d86f` — yalnız Meriva OPC A Restaylinq əlavə olunub).
- 2026-10-18: f8cb5211 — specs yanacaqlarının bütün nəsillərə sızması düzəldildi; Opel-də təsiri yox idi (hər nəsildə real modifikasiya var).
- 2026-10-19: ilk sahib sessiyası — bax `AGENT-LOG.md`.

## 8. Model-model (populyarlar əvvəl, sonra əlifba)

Sütunlar: Ötürücü = gearName (Ön/Arxa/Tam); Qutu: MT, AT, Robot, CVT (variator), Reduktor; Mühərriklər: `cc/hp` + yanacaq hərfi (B benzin, D dizel, Q qaz, H hibrid, P plug-in, E elektro).

### Astra (modelId `318`) — populyar #1
Elan sayı (`cars`): 5 · Hub: `/elanlar/marka/opel/astra`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 1088 | F | 1991–2002 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kabriolet, Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | MT | 9 | 1199/65B, 1388/60B, 1389/60B, 1389/82B, 1700/57D |
| 1089 | F Restaylinq | 1994–2002 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kabriolet, Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | AT, MT | 14 | 1199/75B, 1389/82B, 1598/100B, 1686/75D, 1700/68D, 1796/100B, 1995/82D, 2172/125D |
| 1090 | G | 1998–2009 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kabriolet, Kupe, Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | AT, MT | 16 | 1199/65B, 1598/101B, 1598/103B, 1686/68D, 1686/75D, 1700/68D, 1995/82D, 2171/125D |
| 1091 | H | 2004–2007 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kabriolet, Universal, 5 qapı | Benzin, Dizel, Qaz | Ön | AT, Robot, MT | 18 | 1248/90D, 1364/75B, 1364/90B, 1598/94Q, 1598/105B, 1910/120D, 1910/150D |
| 1092 | H Restaylinq | 2006–2014 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kabriolet, Sedan, Universal, 5 qapı | Benzin, Dizel, Qaz | Ön | AT, Robot, MT | 18 | 1248/90D, 1284/90D, 1364/90B, 1364/90Q, 1598/105B, 1598/112Q, 1598/115B, 1910/120D, 1910/150D |
| 1093 | J | 2009–2012 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Universal, 5 qapı | Benzin, Dizel | Ön | AT, MT | 9 | 1248/95D, 1364/140B, 1398/85B, 1398/100B, 1686/130D, 1956/160D |
| 1094 | J Restaylinq | 2012–2018 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Sedan, Universal, 5 qapı | Benzin, Dizel, Qaz | Ön | AT, MT | 14 | 1248/95D, 1364/140Q, 1398/87B, 1398/100B, 1598/136D, 1686/130D, 1956/131D |
| 1095 | K | 2015–2019 | Hetçbek, 5 qapı, Universal, 5 qapı | Benzin, Dizel | Ön | AT, MT | 6 | 998/105B, 1598/95D, 1598/136D |
| 1096 | K Restaylinq | 2019–2022 | Hetçbek, 5 qapı, Universal, 5 qapı | Benzin, Dizel | Ön | AT, MT | 6 | 1199/110B, 1496/105D, 1496/122D |
| 1097 | L | 2021–2026 (i.z.) | Hetçbek, 5 qapı, Universal, 5 qapı | Benzin, Dizel, Plug-in Hibrid | Ön | AT, MT | 7 | 1199/110B, 1498/130D, 1499/130D, 1598/180P |

### Vectra (modelId `319`) — populyar #2
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/vectra`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 1098 | A | 1988–1995 | Liftbek, Sedan | Benzin, Dizel | Ön | MT | 4 | 1389/75B, 1700/57D |
| 1103 | А Restaylinq | 1992–1995 | Liftbek, Sedan | Benzin, Dizel | Ön | MT | 4 | 1598/71B, 1700/60D |
| 1099 | B | 1995–2002 | Liftbek, Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | MT | 6 | 1598/75B, 1686/82D, 1995/82D |
| 1100 | B Restaylinq | 1999–2002 | Liftbek, Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | MT | 6 | 1598/75B, 1598/100B, 1995/82D, 1995/101D |
| 1101 | C | 2002–2005 | Liftbek, Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | AT, MT | 9 | 1598/100B, 1796/110B, 1910/120D, 1910/150D |
| 1102 | C Restaylinq | 2005–2008 | Liftbek, Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | AT, MT | 9 | 1598/105B, 1910/100D, 1910/120D |

### Zafira (modelId `657`) — populyar #3
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/zafira`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 1098 | A | 1999–2003 | Kompakt-Van | Benzin, Dizel | Ön | AT, MT | 3 | 1598/97B, 1995/82D, 1995/101D |
| 1625 | A Restaylinq | 2003–2006 | Kompakt-Van | Benzin, Dizel | Ön | AT, MT | 3 | 1598/97B, 1995/101D |
| 1099 | B | 2005–2008 | Kompakt-Van | Benzin, Dizel, Qaz | Ön | AT, MT | 4 | 1598/94Q, 1598/105B, 1910/100D |
| 1100 | B Restaylinq | 2005–2014 | Kompakt-Van | Benzin, Dizel, Qaz | Ön | AT, MT | 4 | 1598/94Q, 1598/115B, 1686/110D, 1910/120D |
| 1101 | C | 2011–2016 | Kompakt-Van | Benzin, Dizel, Qaz | Ön | AT, MT | 4 | 1364/120B, 1598/120D, 1598/150Q, 1956/130D |
| 1102 | C Restaylinq | 2016–2019 | Kompakt-Van | Benzin, Dizel, Qaz | Ön | AT, MT | 4 | 1364/120B, 1364/140Q, 1598/135D, 1956/130D |

### Vita (modelId `405`) — populyar #4
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/vita`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 1099 | B | 1995–2000 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | AT | 2 | 1198/65B |
| 44 | I Restaylinq | 1997–2001 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | AT | 2 | 1198/65B |
| 1101 | C | 2001–2004 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | MT | 2 | 1199/75B |

### Meriva (modelId `1188`) — populyar #5
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/meriva`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 1098 | A | 2003–2006 | Kompakt-Van | Benzin, Dizel | Ön | MT | 2 | 1248/70D, 1364/90B |
| 1625 | A Restaylinq | 2006–2010 | Kompakt-Van | Benzin, Dizel, Qaz | Ön | AT, MT | 4 | 1248/75D, 1364/90B, 1364/90Q, 1686/101D |
| 1099 | B | 2010–2014 | Kompakt-Van | Benzin, Dizel | Ön | AT, MT | 3 | 1248/75D, 1398/100B, 1686/100D |
| 1100 | B Restaylinq | 2014–2018 | Kompakt-Van | Benzin, Dizel, Qaz | Ön | AT, MT | 4 | 1364/120Q, 1398/100B, 1598/95D, 1686/110D |

### Adam (modelId `6393`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/adam`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2013–2019 | Hetçbek, 3 qapı | Benzin, Qaz | Ön | MT | 2 | 999/90B, 1398/87Q |

### Admiral (modelId `6394`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/admiral`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 1635 | 37 | 1937–1939 | Sedan | Benzin | Arxa | MT | 1 | 3626/86B |
| 1098 | A | 1964–1968 | Sedan | Benzin | Arxa | MT | 1 | 2605/100B |
| 1099 | B | 1969–1978 | Sedan | Benzin | Arxa | MT | 1 | 2800/129B |

### Agila (modelId `897`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/agila`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 1098 | A | 2000–2004 | Mikrovan | Benzin, Dizel | Ön | MT | 2 | 973/58B, 1248/70D |
| 1625 | A Restaylinq | 2004–2007 | Mikrovan | Benzin, Dizel | Ön | MT | 2 | 998/60B, 1248/70D |
| 1099 | B | 2008–2014 | Hetçbek, 5 qapı | Benzin, Dizel | Ön | MT | 2 | 998/65B, 1248/70D |

### Ampera (modelId `3850`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/ampera`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2011–2015 | Hetçbek, 5 qapı | Hibrid | Ön | CVT | 1 | 1398/86H |
| 45 | II | 2017–2021 | Hetçbek, 5 qapı | Elektro | Ön | Reduktor | 1 | 0/201E |

### Antara (modelId `710`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/antara`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2006–2011 | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | AT, MT | 3 | 1991/127D, 2405/140B |
| 44 | I Restaylinq | 2010–2017 | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | AT, MT | 3 | 1956/170D, 2384/167B |

### Ascona (modelId `591`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/ascona`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 1098 | A | 1970–1975 | Sedan, Universal, 3 qapı | Benzin | Arxa | MT | 2 | 1196/60B, 1584/60B |
| 1099 | B | 1975–1981 | Sedan | Benzin, Dizel | Arxa | MT | 2 | 1196/55B, 1988/58D |
| 1101 | C | 1981–1988 | Hetçbek, 5 qapı, Kupe, Sedan | Benzin, Dizel | Ön | AT, MT | 7 | 1297/60B, 1297/75B, 1598/54D |

### Astra OPC (modelId `6395`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/astra-opc`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 1090 | G | 1999–2002 | Hetçbek, 3 qapı | Benzin | Ön | MT | 1 | 1998/160B |
| 5090 | G Restaylinq | 2002–2004 | Hetçbek, 3 qapı, Kabriolet, Universal, 5 qapı | Benzin | Ön | MT | 3 | 1998/192B |
| 1091 | H | 2005–2010 | Hetçbek, 3 qapı | Benzin | Ön | MT | 1 | 1998/240B |
| 1093 | J | 2012–2015 | Hetçbek, 3 qapı | Benzin | Ön | MT | 1 | 1998/280B |

### Calibra (modelId `464`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/calibra`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 1990–1997 | Kupe | Benzin | Ön | MT | 1 | 1998/115B |

### Campo (modelId `6396`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/campo`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 1991–2000 | Pikap, bir yarım kabin, Pikap, ikiqat kabin, Pikap, tək kabin | Benzin, Dizel | Arxa | AT, MT | 9 | 2255/94B, 2499/76D |

### Cascada (modelId `3326`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/cascada`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2013–2019 | Kabriolet | Benzin, Dizel | Ön | AT, MT | 3 | 1364/120B, 1956/165D |

### Combo (modelId `838`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/combo`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 1099 | B | 1993–2001 | Furqon | Benzin, Dizel | Ön | MT | 2 | 1195/45B, 1686/60D |
| 1101 | C | 2001–2003 | Furqon, Kompakt-Van | Benzin, Dizel, Qaz | Ön | MT | 5 | 1248/70D, 1364/90B, 1598/87B, 1598/94Q |
| 1102 | C Restaylinq | 2003–2011 | Furqon, Kompakt-Van | Benzin, Dizel, Qaz | Ön | MT | 5 | 1248/70D, 1248/75D, 1364/90B, 1598/94Q |
| 1639 | D | 2011–2017 | Furqon, Kompakt-Van | Benzin, Dizel, Qaz | Ön | Robot, MT | 8 | 1248/90D, 1364/120Q, 1368/95B, 1368/120Q, 1598/90D |
| 1640 | E | 2018–2024 | Furqon, Kompakt-Van | Benzin, Dizel | Ön | AT, MT | 5 | 1199/110B, 1499/76D, 1499/130D |
| 2376 | Cargo | 2021–2023 | Furqon | Benzin, Dizel | Ön | MT | 2 | 1560/90D, 1587/115B |
| 1641 | E Restaylinq | 2021–2023 | Kompakt-Van | Benzin, Dizel | Ön | MT | 2 | 1560/90D, 1587/115B |

### Commodore (modelId `6397`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/commodore`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 1098 | A | 1967–1971 | Kabriolet, Kupe, Sedan | Benzin | Arxa | MT | 3 | 2200/95B |
| 1099 | B | 1972–1978 | Kupe, Sedan | Benzin | Arxa | MT | 2 | 2490/115B |
| 1101 | C | 1978–1982 | Sedan, Universal, 5 qapı | Benzin | Arxa | MT | 2 | 2490/115B |

### Corsa (modelId `636`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/corsa`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 1098 | A | 1982–1993 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Sedan | Benzin, Dizel | Ön | MT | 6 | 993/45B, 1487/50D, 1488/50D |
| 1099 | B | 1993–2000 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel | Ön | MT | 4 | 973/54B, 1487/50D, 1488/67D |
| 1844 | В Restaylinq | 1997–2000 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Pikap, tək kabin, Sedan | Benzin, Dizel | Ön | MT | 8 | 973/55B, 1389/87B, 1398/89B, 1488/67D, 1686/56D, 1686/74D |
| 1101 | C | 2000–2003 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel | Ön | MT | 4 | 973/58B, 1686/65D |
| 1102 | C Restaylinq | 2003–2006 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Pikap, tək kabin, Sedan | Benzin, Dizel | Ön | Robot, MT | 10 | 998/60B, 1248/70D, 1389/87B, 1398/89B, 1686/56D, 1686/99D |
| 1639 | D | 2006–2010 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel | Ön | Robot, MT | 6 | 998/60B, 1248/75D, 1248/90D |
| 1840 | D Restaylinq I | 2010–2011 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel, Qaz | Ön | MT | 6 | 998/65B, 1229/80Q, 1248/95D |
| 1841 | D Restaylinq II | 2011–2014 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel, Qaz | Ön | MT | 6 | 998/65B, 1229/83Q, 1248/75D |
| 1640 | E | 2014–2019 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel, Qaz | Ön | Robot, MT | 8 | 998/90B, 1248/75D, 1248/95D, 1398/90Q |
| 1088 | F | 2019–2023 | Hetçbek, 5 qapı | Benzin, Dizel, Elektro | Ön | Reduktor, MT | 3 | 0/136E, 1199/75B, 1499/102D |
| 1089 | F Restaylinq | 2023–2026 (i.z.) | Hetçbek, 5 qapı | Benzin, Elektro | Ön | Reduktor, MT | 2 | 0/136E, 1199/75B |

### Corsa OPC (modelId `6398`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/corsa-opc`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 1639 | D | 2007–2010 | Hetçbek, 3 qapı | Benzin | Ön | MT | 1 | 1598/192B |

### Crossland X (modelId `3317`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/crossland-x`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2017–2020 | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | AT, MT | 3 | 1199/81B, 1499/102D, 1499/120D |
| 44 | I Restaylinq | 2020–2024 | Offroader / SUV, 5 qapı | Benzin | Ön | AT | 1 | 1199/110B |

### Diplomat (modelId `6399`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/diplomat`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 1098 | A | 1964–1968 | Kupe | Benzin | Arxa | AT | 1 | 5400/230B |
| 1099 | B | 1969–1978 | Kabriolet | Benzin | Arxa | MT | 1 | 2800/165B |

### Frontera (modelId `489`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/frontera`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 1098 | A | 1992–1998 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin, Dizel | Arxa, Tam | MT | 4 | 1998/115B, 2198/136B, 2260/100D, 2499/115D |
| 1099 | B | 1998–2001 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin, Dizel | Arxa, Tam | AT, MT | 6 | 1998/116B, 2171/116D, 2172/116D, 2198/136B |
| 1100 | B Restaylinq | 2001–2004 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin, Dizel | Arxa, Tam | AT, MT | 6 | 2171/116D, 2198/136B |
| 9960 | OV24 | 2024–2026 (i.z.) | Offroader / SUV, 5 qapı | Benzin, Elektro | Ön | AT, Reduktor | 2 | 0/113E, 1199/100B |

### Grandland X (modelId `3319`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/grandland-x`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2017–2021 | Offroader / SUV, 5 qapı | Benzin, Dizel, Hibrid | Ön | AT, MT | 4 | 1199/130B, 1499/130D, 1598/224H |
| 44 | I Restaylinq | 2021–2024 | Offroader / SUV, 5 qapı | Benzin, Dizel, Hibrid | Ön | AT, MT | 3 | 1199/130B, 1499/130D, 1598/180H |

### GT (modelId `2373`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/gt`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 1968–1973 | Kupe | Benzin | Arxa | MT | 1 | 1078/60B |
| 45 | II | 2006–2009 | Rodster | Benzin | Arxa | MT | 1 | 1998/264B |

### Insignia (modelId `1155`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/insignia`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2008–2013 | Liftbek, Sedan, Universal, 5 qapı | Benzin, Dizel, Qaz | Ön | AT, MT | 12 | 1364/140B, 1598/112Q, 1598/115B, 1956/110D, 1956/130D |
| 44 | I Restaylinq | 2013–2017 | Liftbek, Sedan, Universal, 5 qapı | Benzin, Dizel, Qaz | Ön | AT, MT | 12 | 1364/140B, 1364/140Q, 1598/120D, 1598/136D |
| 45 | II | 2017–2020 | Liftbek, Universal, 5 qapı | Benzin, Dizel | Ön | AT, MT | 6 | 1490/140B, 1598/110D, 1598/136D |
| 46 | II Restaylinq | 2020–2022 | Liftbek, Universal, 5 qapı | Benzin, Dizel | Ön | AT, MT | 6 | 1496/122D, 1998/200B |

### Insignia OPC (modelId `6400`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/insignia-opc`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2009–2013 | Liftbek, Sedan, Universal, 5 qapı | Benzin | Tam | MT | 3 | 2792/325B |

### Kadett (modelId `538`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/kadett`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 1635 | 37 | 1937–1940 | Sedan | Benzin | Arxa | MT | 1 | 1074/23B |
| 1098 | A | 1962–1965 | Kupe, Sedan, Universal, 3 qapı | Benzin | Arxa | MT | 3 | 993/40B |
| 1099 | B | 1965–1973 | Kupe, Sedan, Universal, 3 qapı, Universal, 5 qapı | Benzin | Arxa | MT | 4 | 1078/45B |
| 1101 | C | 1973–1979 | Hetçbek, 3 qapı, Kupe, Sedan, Universal, 3 qapı | Benzin | Arxa | MT | 4 | 993/40B |
| 1639 | D | 1979–1984 | Furqon, Hetçbek, 3 qapı, Hetçbek, 5 qapı, Universal, 3 qapı, Universal, 5 qapı | Benzin, Dizel | Ön | AT, MT | 10 | 1196/52B, 1196/60B, 1598/54D |
| 1640 | E | 1984–1989 | Furqon, Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kabriolet, Sedan, Universal, 3 qapı, Universal, 5 qapı | Benzin, Dizel | Ön | MT | 13 | 1196/54B, 1196/55B, 1297/75B, 1488/72D, 1598/54D |
| 1641 | E Restaylinq | 1989–1993 | Furqon, Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kabriolet, Sedan, Universal, 3 qapı, Universal, 5 qapı | Benzin, Dizel | Ön | AT, MT | 15 | 1297/60B, 1297/75B, 1389/60B, 1389/75B, 1488/72D, 1598/54D, 1688/57D, 1700/57D |

### Kapitan (modelId `6401`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/kapitan`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 1938–1950 | Kabriolet, Sedan | Benzin | Arxa | MT | 2 | 2500/54B |
| 44 | I Restaylinq | 1951–1953 | Kabriolet, Sedan | Benzin | Arxa | MT | 2 | 2500/58B |
| 45 | II | 1953–1958 | Sedan | Benzin | Arxa | MT | 1 | 2500/68B |
| 6319 | P1 | 1958–1959 | Sedan | Benzin | Arxa | MT | 1 | 2473/79B |
| 6320 | P2 | 1959–1963 | Sedan | Benzin | Arxa | MT | 1 | 2600/89B |
| 1099 | B | 1969–1970 | Sedan | Benzin | Arxa | MT | 1 | 2800/138B |

### Karl (modelId `6402`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/karl`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2015–2019 | Hetçbek, 5 qapı | Benzin | Ön | MT | 1 | 999/75B |

### Manta (modelId `6403`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/manta`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 1098 | A | 1970–1975 | Kupe | Benzin | Arxa | MT | 1 | 1196/60B |
| 1099 | B | 1975–1988 | Hetçbek, 3 qapı, Kupe | Benzin | Arxa | MT | 2 | 1196/55B, 1297/60B |

### Meriva OPC (modelId `6404`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/meriva-opc`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 1625 | A Restaylinq | 2006–2010 | Kompakt-Van | Benzin | Ön | MT | 1 | 1600/180B |

### Mokka (modelId `2471`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/mokka`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I (J13) | 2012–2016 | Offroader / SUV, 5 qapı | Benzin, Dizel, Qaz | Ön | AT, MT | 4 | 1364/140B, 1364/140Q, 1598/110D, 1598/136D |
| 45 | II (B) | 2020–2024 | Offroader / SUV, 5 qapı | Benzin, Dizel, Elektro | Ön | Reduktor, MT | 3 | 0/136E, 1199/100B, 1499/110D |

### Mokka X (modelId `3318`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/mokka-x`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2016–2019 | Offroader / SUV, 5 qapı | Benzin, Dizel, Qaz | Ön | AT, MT | 4 | 1364/120B, 1364/140Q, 1598/110D, 1598/136D |

### Monterey (modelId `528`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/monterey`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 1625 | A Restaylinq | 1998–1999 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | AT, MT | 6 | 2999/159D, 3494/215B |

### Monza (modelId `6405`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/monza`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 1978–1986 | Hetçbek, 3 qapı | Benzin | Arxa | MT | 1 | 1979/100B |

### Movano (modelId `1158`) — PICKER-DƏ YOXDUR (vehicle-catalog.json/DB-də yoxdur)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/movano`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 46 | II Restaylinq | 2019–2026 (i.z.) | Furqon | Dizel | Arxa | MT | 1 | 2298/131D |

### Olympia (modelId `6406`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/olympia`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 1935–1949 | Sedan | Benzin | Arxa | MT | 1 | 1288/24B |
| 45 | II | 1950–1953 | Kabriolet, Kupe | Benzin | Arxa | MT | 2 | 1488/37B |
| 1098 | A | 1967–1970 | Kupe, Sedan | Benzin | Arxa | MT | 2 | 1100/60B |

### Omega (modelId `320`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/omega`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 1098 | A | 1984–1994 | Sedan, Universal, 5 qapı | Benzin, Dizel | Arxa | AT, MT | 6 | 1796/82B, 2260/73D, 2260/89D, 2260/100D |
| 1103 | А Restaylinq | 1989–1994 | Sedan, Universal, 5 qapı | Benzin, Dizel | Arxa | AT, MT | 6 | 1796/82B, 2260/73D, 2260/89D, 2260/100D |
| 1099 | B | 1994–1999 | Sedan, Universal, 5 qapı | Benzin, Dizel | Arxa | AT, MT | 6 | 1995/101D, 1998/116B, 2497/131D |
| 1100 | B Restaylinq | 1999–2004 | Sedan, Universal, 5 qapı | Benzin, Dizel | Arxa | AT, MT | 6 | 1995/101D, 1998/136B, 2497/131D |

### P4 (modelId `6407`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/p4`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 1935–1937 | Sedan | Benzin | Arxa | MT | 1 | 1100/23B |

### Rekord (modelId `852`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/rekord`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 1098 | A | 1963–1965 | Kabriolet, Kupe, Universal, 3 qapı | Benzin | Arxa | MT | 3 | 1488/54B |
| 1099 | B | 1965–1966 | Kupe, Sedan | Benzin | Arxa | MT | 2 | 1492/59B |
| 1101 | C | 1967–1971 | Kabriolet, Kupe, Sedan, Universal, 5 qapı | Benzin | Arxa | MT | 4 | 1492/58B |
| 1639 | D | 1972–1977 | Kupe, Sedan, Universal, 5 qapı | Benzin, Dizel | Arxa | MT | 5 | 1698/60B, 1700/83B, 1988/58D |
| 1640 | E | 1977–1986 | Sedan, Universal, 5 qapı | Benzin, Dizel | Arxa | MT | 4 | 1698/60B, 1988/58D, 2068/60D |

### Rocks-e (modelId `5215`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/rocks-e`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2021–2026 (i.z.) | Hetçbek, 3 qapı | Elektro | Ön | Reduktor | 1 | 0/8E |

### Senator (modelId `1449`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/senator`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 1098 | A | 1978–1987 | Sedan | Benzin, Dizel | Arxa | MT | 2 | 1979/100B, 2260/86D |
| 1099 | B | 1987–1993 | Sedan | Benzin | Arxa | MT | 1 | 2490/140B |

### Signum (modelId `986`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/signum`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2003–2005 | Hetçbek, 5 qapı | Benzin, Dizel | Ön | AT, MT | 3 | 1796/122B, 1910/120D, 1910/150D |
| 44 | I Restaylinq | 2005–2008 | Hetçbek, 5 qapı | Benzin, Dizel | Ön | AT, MT | 3 | 1796/140B, 1910/100D, 1910/150D |

### Sintra (modelId `424`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/sintra`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 1996–1999 | Minivan | Benzin, Dizel | Ön | MT | 2 | 2198/116D, 2198/141B |

### Speedster (modelId `3804`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/speedster`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2000–2005 | Tarqa | Benzin | Arxa | MT | 1 | 1998/200B |

### Super Six (modelId `6408`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/super-six`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 1936–1938 | Kabriolet, Sedan | Benzin | Arxa | MT | 2 | 2500/40B |

### Tigra (modelId `321`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/tigra`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 1098 | A | 1994–2001 | Kupe | Benzin | Ön | MT | 1 | 1389/90B |
| 1099 | B | 2004–2009 | Rodster | Benzin, Dizel | Ön | MT | 2 | 1248/70D, 1364/90B |

### Vectra OPC (modelId `6409`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/vectra-opc`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 1102 | C Restaylinq | 2005–2008 | Hetçbek, 5 qapı | Benzin | Ön | MT | 1 | 2792/255B |

### Vivaro (modelId `1817`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/vivaro`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 1098 | A | 2001–2006 | Furqon, Minivan | Benzin, Dizel | Ön | Robot, MT | 6 | 1870/82D, 1995/115D, 1997/120B |
| 1625 | A Restaylinq | 2006–2014 | Furqon, Minivan | Benzin, Dizel | Ön | Robot, MT | 6 | 1995/90D, 1995/114D, 1998/117B |
| 1099 | B | 2014–2018 | Furqon, Minivan | Dizel | Ön | MT | 2 | 1598/90D |
| 1101 | C | 2019–2026 (i.z.) | Furqon, Minivan | Dizel | Ön | AT, MT | 4 | 1500/102D, 2000/122D |
| 1102 | C Restaylinq | 2024–2026 (i.z.) | Furqon | Dizel, Elektro | Ön | AT, Reduktor, MT | 3 | 0/136E, 1499/120D, 1997/177D |

### Zafira Life (modelId `6410`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/zafira-life`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2019–2026 (i.z.) | Minivan | Dizel, Elektro | Ön | AT, Reduktor, MT | 3 | 0/136E, 1499/102D, 1997/122D |

### Zafira OPC (modelId `6411`)
Elan sayı (`cars`): 0 · Hub: `/elanlar/marka/opel/zafira-opc`

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 1098 | A | 2001–2003 | Kompakt-Van | Benzin | Ön | MT | 1 | 1998/192B |
| 1625 | A Restaylinq | 2003–2005 | Kompakt-Van | Benzin | Ön | MT | 1 | 1998/200B |
| 1099 | B | 2005–2011 | Kompakt-Van | Benzin | Ön | MT | 1 | 1998/240B |
