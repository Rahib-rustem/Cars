# Porsche (make id 32) — bilik faylı

_Sahib: `catalog-make-others`. Yenilənib 2026-10-19. Mənbə: shard `vehicle-generations/32.json` (son import 2026-10-17), `vehicle-catalog.json`, DB (`vehicle_*`), localhost API. Mənbə saytına bu sessiya sorğu göndərilməyib._

## Xülasə

- Mənbədə elan sayı (adCount): **212**; bizim elanlar: **0**
- Kataloq modelləri: **107**; nəsil datası olan: **45** (örtük 42%, səviyyə critical)
- Nəsil: 94, modifikasiya: 124
- Uyğunluq (mərkəzi yoxlayıcı): yoxlanmayıb (mərkəzi yoxlayıcı növbəsində)

## Xüsusiyyətlər, məlum problemlər, qərarlar

- Kurasiya populyar: Cayenne qrupu(150, 19 alt model) → Panamera qrupu(148, 25 alt model).
- Mənbə 2026-da elektrik Cayenne-i ayrı modellərə böldü: Cayenne Electric (9493), Cayenne S Electric (9498), Cayenne Coupe Electric (9494), Cayenne S Coupe Electric (9496). Qrup adları mənbədən qüsurlu gəlib: `' Cayenne Coupе Electric'` (öndə boşluq + KİRİL `е`) və `'Cayenne Electric '` (sonda boşluq). Picker-də `Cayenne Electric` iki dəfə görünür (qrup + DB-dəki qrupsuz model).
- Macan II (2024–) Macan modelindən çıxarılıb, ayrıca `Macan 4` (8489) modelinə keçib (Macan qrupunun içindədir). DB-də hələ Macan/II var, Macan 4-ün datası yoxdur.
- Panamera II Restaylinq (971): Liftbek ban növü əlavə olunub; Panamera I (970) və Cayenne II (958): yeni Hibrid/Dizel modifikasiyaları JSON-da var, saytda yoxdur (B2).

## Picker: kurasiya olunmuş populyar sıra və qruplar

1. **Cayenne** (qrup id 150: Cayenne, Cayenne Coupe, Cayenne Diesel, Cayenne E-Hybrid, Cayenne E-hybrid Coupe, Cayenne GTS, Cayenne GTS Coupe, Cayenne S, Cayenne S Coupe, Cayenne S Diesel, Cayenne S E-Hybrid, Cayenne S E-Hybrid Coupe, Cayenne Turbo, Cayenne Turbo Coupe, Cayenne Turbo E-Hybrid, Cayenne Turbo GT Coupe, Cayenne Turbo S, Cayenne Turbo S E-Hybrid, Cayenne Turbo S E-Hybrid Coupe)
2. **Panamera** (qrup id 148: Panamera, Panamera 4, Panamera 4 E-Hybrid, Panamera 4 E-Hybrid Executive, Panamera 4 E-Hybrid Sport Turismo, Panamera 4 Executive, Panamera 4 Sport Turismo, Panamera 4S, Panamera 4S Diesel, Panamera 4S Diesel Sport Turismo, Panamera 4S E-hybrid, Panamera 4S Executive, Panamera 4S Sport Turismo, Panamera Diesel, Panamera GTS, Panamera S, Panamera S E-Hybrid, Panamera S Hybrid, Panamera Turbo, Panamera Turbo E-Hybrid, Panamera Turbo Executive, Panamera Turbo S, Panamera Turbo S E-Hybrid, Panamera Turbo S E-Hybrid Executive, Panamera Turbo Sport Turismo)

Adlı qruplar (seriya): ` Cayenne Coupе Electric` (1); `911` (13); `928` (2); `Boxster` (3); `Cayenne Electric ` (2); `Cayman` (2); `Macan` (8); `Taycan` (12)

## Son importun (işçi ağac vs HEAD) dəyişiklikləri

- kataloqa əlavə: 'Cayenne Electric', 'Cayenne S Coupe Electric', 'Cayenne S Electric', 'Cayenne Coupe Electric'
- shard-a əlavə: 'Cayenne Electric', 'Macan 4', 'Cayenne Coupe Electric'
- Macan: nəsil silindi II 2024 – i.z.
- Macan / I: mods 1 -> 2 (+1 -0)
- Panamera / II Restaylinq (971): cats ['Universal, 5 qapı'] -> ['Liftbek', 'Universal, 5 qapı']
- Panamera / II Restaylinq (971): mods 1 -> 2 (+1 -0)
- Panamera / I (970): mods 1 -> 2 (+1 -0)
- Cayenne / II (958): mods 1 -> 3 (+2 -0)
- Cayenne / III Restaylinq (PO536): mods 1 -> 2 (+1 -0)
- şəkil URL-ləri media miqrasiyası ilə yerli açarlara keçirildi (2 nəsil)

## Sayt (DB) ilə JSON fərqi — B2 (sayt DB-dən oxuyur, backfill yalnız insert edir)

- Təsirlənən modellər (6): Cayenne, Cayenne Coupe Electric, Cayenne Electric, Macan, Macan 4, Panamera
- Yalnız JSON-da olan modellər (saytda nəsil yoxdur): Cayenne Coupe Electric (9494), Cayenne Electric (9493), Macan 4 (8489)
- Yalnız JSON-da olan nəsillər: —
- Yalnız DB-də olan nəsillər: Macan / II 2024 – i.z.
- İl fərqi: —
- Modifikasiya: JSON-da olub saytda olmayan 6, saytda olub JSON-da olmayan 0

## B6 — heç bir nəslin örtmədiyi illər (model daxilində)

Çoxu real istehsal fasiləsidir; qrup (seriya) modellərində qrup profili boşluğu örtə bilər. Mənbə ilə canlı yoxlanmalıdır.

- 911 (`32:6441`): 1990–2003,2013–2014,2020–2023 (20 il)
- 911 Carrera (`32:330`): 2016–2017 (2 il)
- 911 GT2 (`32:8091`): 1999,2006,2011–2016 (8 il)
- 911 GT3 (`32:3230`): 2001–2002,2012,2020 (4 il)
- 911 GT3 RS (`32:8201`): 2012 (1 il)
- 912 (`32:6442`): 1970–1975 (6 il)
- Cayenne (`32:334`): 2019–2022 (4 il)
- Panamera (`32:911`): 2017–2019 (3 il)

## Modellər

| Model | ID | Qrup | Bizim elan | Nəsil | İllər | B1 təkrar id |
|---|---|---|---|---|---|---|
| 356 | 6439 |  |  | 4 | 1948–1965 |  |
| 718 Boxster | 3232 |  |  | 1 | 2016–2022 |  |
| 718 Boxster S | 3233 |  |  | 1 | 2016–2022 |  |
| 718 Cayman | 3235 |  |  | 2 | 2016–2026 |  |
| 718 Cayman GT4 RS | 8190 |  |  | 1 | 2019–2026 |  |
| 718 Cayman S | 3236 |  |  | 1 | 2016–2021 |  |
| 718 Spyder | 6440 |  |  | 1 | 2019–2026 |  |
| 718 Spyder RS | 8200 |  |  | 1 | 2019–2026 |  |
| 911 | 6441 | 911 |  | 5 | 1973–2026 |  |
| 911 Carrera | 330 | 911 |  | 10 | 1963–2026 |  |
| 911 Carrera 4 | 3222 | 911 |  | DATA YOXDUR |  |  |
| 911 Carrera 4 GTS | 3224 | 911 |  | DATA YOXDUR |  |  |
| 911 Carrera 4S | 3223 | 911 |  | DATA YOXDUR |  |  |
| 911 Carrera GTS | 3221 | 911 |  | 1 | 2015–2019 |  |
| 911 Carrera S | 3220 | 911 |  | 1 | 1993–1998 |  |
| 911 Carrera T | 8564 | 911 |  | DATA YOXDUR |  |  |
| 911 GT2 | 8091 |  |  | 5 | 1995–2019 |  |
| 911 GT3 | 3230 | 911 |  | 8 | 1999–2026 |  |
| 911 GT3 RS | 8201 |  |  | 3 | 2009–2019 |  |
| 911 R | 8092 |  |  | 1 | 2016–2019 |  |
| 911 Targa 4 | 3225 | 911 |  | 3 | 2011–2026 |  |
| 911 Targa 4S | 3226 | 911 |  | DATA YOXDUR |  |  |
| 911 Turbo | 3228 | 911 |  | 1 | 1988–1994 |  |
| 911 Turbo S | 3229 | 911 |  | DATA YOXDUR |  |  |
| 912 | 6442 |  |  | 2 | 1965–1976 |  |
| 914 | 6443 |  |  | 1 | 1969–1976 |  |
| 918 | 6444 |  |  | 1 | 2010–2015 |  |
| 924 | 832 |  |  | 1 | 1975–1988 |  |
| 928 | 6445 | 928 |  | 1 | 1977–1995 |  |
| 928 S4 | 804 | 928 |  | DATA YOXDUR |  |  |
| 944 | 331 |  |  | 1 | 1981–1991 |  |
| 959 | 6446 |  |  | 1 | 1986–1991 |  |
| 968 | 6447 |  |  | 1 | 1991–1995 |  |
| Boxster | 332 | Boxster |  | 6 | 1996–2016 |  |
| Boxster GTS | 3959 | Boxster |  | DATA YOXDUR |  |  |
| Boxster S | 3231 | Boxster |  | DATA YOXDUR |  |  |
| Carrera GT | 6448 |  |  | 1 | 2003–2007 |  |
| Cayenne | 334 | Cayenne |  | 5 | 2002–2026 |  |
| Cayenne Coupe | 3627 | Cayenne |  | 1 | 2023–2026 |  |
| Cayenne Coupe Electric | 9494 |  Cayenne Coupе Electric |  | 1 | 2026–2026 |  |
| Cayenne Diesel | 3258 | Cayenne |  | DATA YOXDUR |  |  |
| Cayenne E-Hybrid | 3260 | Cayenne |  | DATA YOXDUR |  |  |
| Cayenne E-hybrid Coupe | 3628 | Cayenne |  | DATA YOXDUR |  |  |
| Cayenne Electric | 9493 | Cayenne Electric  |  | 1 | 2026–2026 |  |
| Cayenne GTS | 3261 | Cayenne |  | DATA YOXDUR |  |  |
| Cayenne GTS Coupe | 3890 | Cayenne |  | 1 | 2023–2026 |  |
| Cayenne S | 3257 | Cayenne |  | 1 | 2017–2023 |  |
| Cayenne S Coupe | 3629 | Cayenne |  | 1 | 2017–2023 |  |
| Cayenne S Coupe Electric | 9496 |  |  | DATA YOXDUR |  |  |
| Cayenne S Diesel | 3259 | Cayenne |  | DATA YOXDUR |  |  |
| Cayenne S E-Hybrid | 5237 | Cayenne |  | DATA YOXDUR |  |  |
| Cayenne S E-Hybrid Coupe | 5238 | Cayenne |  | DATA YOXDUR |  |  |
| Cayenne S Electric | 9498 | Cayenne Electric  |  | DATA YOXDUR |  |  |
| Cayenne Turbo | 3262 | Cayenne |  | DATA YOXDUR |  |  |
| Cayenne Turbo Coupe | 3630 | Cayenne |  | DATA YOXDUR |  |  |
| Cayenne Turbo E-Hybrid | 5164 | Cayenne |  | DATA YOXDUR |  |  |
| Cayenne Turbo GT Coupe | 4650 | Cayenne |  | DATA YOXDUR |  |  |
| Cayenne Turbo S | 3263 | Cayenne |  | DATA YOXDUR |  |  |
| Cayenne Turbo S E-Hybrid | 3660 | Cayenne |  | DATA YOXDUR |  |  |
| Cayenne Turbo S E-Hybrid Coupe | 3631 | Cayenne |  | DATA YOXDUR |  |  |
| Cayman | 335 | Cayman |  | 3 | 2005–2016 |  |
| Cayman S | 3234 | Cayman |  | DATA YOXDUR |  |  |
| Macan | 2445 | Macan |  | 2 | 2014–2021 |  |
| Macan 4 | 8489 | Macan |  | 1 | 2024–2026 |  |
| Macan 4S | 8490 | Macan |  | DATA YOXDUR |  |  |
| Macan GTS | 3255 | Macan |  | DATA YOXDUR |  |  |
| Macan S | 3253 | Macan |  | DATA YOXDUR |  |  |
| Macan S Diesel | 3254 | Macan |  | DATA YOXDUR |  |  |
| Macan T | 4252 | Macan |  | 1 | 2021–2026 |  |
| Macan Turbo | 3256 | Macan |  | 1 | 2013–2018 |  |
| Panamera | 911 | Panamera |  | 4 | 2009–2026 |  |
| Panamera 4 | 3237 | Panamera |  | DATA YOXDUR |  |  |
| Panamera 4 E-Hybrid | 3245 | Panamera |  | DATA YOXDUR |  |  |
| Panamera 4 E-Hybrid Executive | 3246 | Panamera |  | DATA YOXDUR |  |  |
| Panamera 4 E-Hybrid Sport Turismo | 3247 | Panamera |  | DATA YOXDUR |  |  |
| Panamera 4 Executive | 3238 | Panamera |  | 1 | 2020–2023 |  |
| Panamera 4 Sport Turismo | 3239 | Panamera |  | DATA YOXDUR |  |  |
| Panamera 4S | 3240 | Panamera |  | 1 | 2016–2020 |  |
| Panamera 4S Diesel | 3243 | Panamera |  | DATA YOXDUR |  |  |
| Panamera 4S Diesel Sport Turismo | 3244 | Panamera |  | DATA YOXDUR |  |  |
| Panamera 4S E-hybrid | 4030 | Panamera |  | DATA YOXDUR |  |  |
| Panamera 4S Executive | 3241 | Panamera |  | DATA YOXDUR |  |  |
| Panamera 4S Sport Turismo | 3242 | Panamera |  | DATA YOXDUR |  |  |
| Panamera Diesel | 3665 | Panamera |  | DATA YOXDUR |  |  |
| Panamera GTS | 3330 | Panamera |  | DATA YOXDUR |  |  |
| Panamera S | 3663 | Panamera |  | DATA YOXDUR |  |  |
| Panamera S E-Hybrid | 3666 | Panamera |  | DATA YOXDUR |  |  |
| Panamera S Hybrid | 3664 | Panamera |  | DATA YOXDUR |  |  |
| Panamera Turbo | 3248 | Panamera |  | DATA YOXDUR |  |  |
| Panamera Turbo E-Hybrid | 8399 | Panamera |  | DATA YOXDUR |  |  |
| Panamera Turbo Executive | 3249 | Panamera |  | DATA YOXDUR |  |  |
| Panamera Turbo S | 3291 | Panamera |  | DATA YOXDUR |  |  |
| Panamera Turbo S E-Hybrid | 3251 | Panamera |  | DATA YOXDUR |  |  |
| Panamera Turbo S E-Hybrid Executive | 3252 | Panamera |  | DATA YOXDUR |  |  |
| Panamera Turbo Sport Turismo | 3250 | Panamera |  | 1 | 2016–2020 |  |
| Taycan | 4017 | Taycan |  | 2 | 2019–2026 |  |
| Taycan 4 Cross Turismo | 4955 | Taycan |  | DATA YOXDUR |  |  |
| Taycan 4S | 3745 | Taycan |  | DATA YOXDUR |  |  |
| Taycan 4S Cross Turismo | 4956 | Taycan |  | DATA YOXDUR |  |  |
| Taycan 4S Sport Turismo | 4251 | Taycan |  | DATA YOXDUR |  |  |
| Taycan GTS | 4249 | Taycan |  | DATA YOXDUR |  |  |
| Taycan GTS Sport Turismo | 4250 | Taycan |  | DATA YOXDUR |  |  |
| Taycan Turbo | 3746 | Taycan |  | DATA YOXDUR |  |  |
| Taycan Turbo Cross Turismo | 4957 | Taycan |  | DATA YOXDUR |  |  |
| Taycan Turbo GT | 8202 | Taycan |  | DATA YOXDUR |  |  |
| Taycan Turbo S | 3747 | Taycan |  | DATA YOXDUR |  |  |
| Taycan Turbo S Cross Turismo | 4958 | Taycan |  | DATA YOXDUR |  |  |

## Model × nəsil detalları

### 356 (id 6439)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1948 – 1955 | 1948–1955 | Kabriolet, Kupe | Benzin | Arxa | Mexaniki (MT) | 1086/40 | 2 |
| II (A) | 45 | 1955 – 1959 | 1955–1959 | Kabriolet, Kupe | Benzin | Arxa | Mexaniki (MT) | 1498/100 | 2 |
| III (B) | 17 | 1959 – 1963 | 1959–1963 | Kabriolet, Kupe | Benzin | Arxa | Mexaniki (MT) | 1582/60 | 2 |
| IV (C) | 18 | 1963 – 1965 | 1963–1965 | Kabriolet, Kupe | Benzin | Arxa | Mexaniki (MT) | 1582/75 | 2 |

### 718 Boxster (id 3232)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2016 – 2022 | 2016–2022 | Rodster | Benzin | Arxa | Mexaniki (MT) | 1988/300 | 1 |

### 718 Boxster S (id 3233)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2016 – 2022 | 2016–2022 | Rodster | Benzin | Arxa | Avtomat (Robot), Mexaniki (MT) | 2500/350 | 2 |

### 718 Cayman (id 3235)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2016 – 2021 | 2016–2021 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1988/300 | 1 |
| I Restaylinq | 44 | 2021 – i.z. | 2021–2026 | Kupe | Benzin | Arxa | Avtomat (Robot) | 1988/300 | 1 |

### 718 Cayman GT4 RS (id 8190)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (982) | 32 | 2019 – i.z. | 2019–2026 | Kupe | Benzin | Arxa | Avtomat (Robot) | 3996/500 | 1 |

### 718 Cayman S (id 3236)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2016 – 2021 | 2016–2021 | Kupe | Benzin | Arxa | Avtomat (Robot), Mexaniki (MT) | 2500/350 | 2 |

### 718 Spyder (id 6440)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (982) | 32 | 2019 – i.z. | 2019–2026 | Kabriolet | Benzin | Arxa | Mexaniki (MT) | 3995/420 | 1 |

### 718 Spyder RS (id 8200)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2019 – 2026 | 2019–2026 | Kabriolet | Benzin | Arxa | Avtomat (Robot) | 4000/500 | 1 |

### 911 (id 6441)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II (911, 930) | 45 | 1973 – 1989 | 1973–1989 | Tarqa | Benzin | Arxa | Mexaniki (MT) | 2687/150 | 1 |
| VI (997) | 20 | 2004 – 2009 | 2004–2009 | Tarqa | Benzin | Tam | Mexaniki (MT) | 3596/325 | 1 |
| VI Restaylinq (997) | 21 | 2008 – 2012 | 2008–2012 | Tarqa | Benzin | Tam | Mexaniki (MT) | 3614/345 | 1 |
| VII Restaylinq (991) | 23 | 2015 – 2019 | 2015–2019 | Kupe | Benzin | Tam | Mexaniki (MT) | 2981/370 | 1 |
| VIII Restaylinq (992) | 25 | 2024 – i.z. | 2024–2026 | Kabriolet, Kupe, Tarqa | Benzin | Arxa, Tam | Avtomat (Robot) | 2981/394, 3591/541 | 3 |

### 911 Carrera (id 330)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (901, 911) | 32 | 1963 – 1973 | 1963–1973 | Kupe, Tarqa | Benzin | Arxa | Mexaniki (MT) | 1991/110 | 2 |
| II (911, 930) | 45 | 1973 – 1989 | 1973–1989 | Kupe, Rodster, Spidster | Benzin | Arxa | Mexaniki (MT) | 2687/150, 2687/165, 3164/218 | 3 |
| III (964) | 17 | 1988 – 1994 | 1988–1994 | Kabriolet | Benzin | Arxa | Mexaniki (MT) | 3600/250 | 1 |
| IV (993) | 18 | 1993 – 1998 | 1993–1998 | Kabriolet, Kupe | Benzin | Arxa | Mexaniki (MT) | 3600/272 | 2 |
| V (996) | 19 | 1997 – 2001 | 1997–2001 | Kabriolet, Kupe | Benzin | Arxa | Mexaniki (MT) | 3387/300 | 2 |
| V Restaylinq (996) | 234 | 2000 – 2005 | 2000–2005 | Kabriolet, Kupe, Tarqa | Benzin | Arxa | Mexaniki (MT) | 3596/320, 3600/320 | 3 |
| VI (997) | 20 | 2004 – 2009 | 2004–2009 | Kabriolet, Kupe | Benzin | Arxa | Mexaniki (MT) | 3595/325, 3596/325 | 2 |
| VI Restaylinq (997) | 21 | 2008 – 2012 | 2008–2012 | Kabriolet, Kupe | Benzin | Arxa | Mexaniki (MT) | 3614/345 | 2 |
| VII (991) | 22 | 2011 – 2015 | 2011–2015 | Kabriolet, Kupe | Benzin | Arxa | Mexaniki (MT) | 3436/350 | 2 |
| VIII (992) | 24 | 2018 – i.z. | 2018–2026 | Kabriolet, Kupe | Benzin | Arxa | Avtomat (Robot), Mexaniki (MT) | 2981/385, 3745/385 | 2 |

### 911 Carrera GTS (id 3221)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| VII Restaylinq (991) | 23 | 2015 – 2019 | 2015–2019 | Kabriolet | Benzin | Arxa | Mexaniki (MT) | 2981/370 | 1 |

### 911 Carrera S (id 3220)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| IV (993) | 18 | 1993 – 1998 | 1993–1998 | Tarqa | Benzin | Arxa | Mexaniki (MT) | 3600/285 | 1 |

### 911 GT2 (id 8091)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| 993 | 9259 | 1995 – 1998 | 1995–1998 | Kupe | Benzin | Arxa | Mexaniki (MT) | 3600/430 | 1 |
| 996 | 9260 | 2000 – 2005 | 2000–2005 | Kupe | Benzin | Arxa | Mexaniki (MT) | 3600/462 | 1 |
| 997 | 9261 | 2007 – 2010 | 2007–2010 | Kupe | Benzin | Arxa | Mexaniki (MT) | 3600/530 | 1 |
| 997 Restaylinq | 9262 | 2007 – 2010 | 2007–2010 | Kupe | Benzin | Arxa | Mexaniki (MT) | 3600/620 | 1 |
| 991 | 9258 | 2017 – 2019 | 2017–2019 | Kupe | Benzin | Arxa | Avtomat (Robot) | 3800/700 | 1 |

### 911 GT3 (id 3230)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| 996 | 9260 | 1999 – 2000 | 1999–2000 | Kupe | Benzin | Arxa | Mexaniki (MT) | 3600/360 | 1 |
| 996 Restaylinq | 9266 | 2003 – 2005 | 2003–2005 | Kupe | Benzin | Arxa | Mexaniki (MT) | 3600/381 | 1 |
| 997 | 9261 | 2006 – 2008 | 2006–2008 | Kupe | Benzin | Arxa | Mexaniki (MT) | 3600/415 | 1 |
| 997 Restaylinq | 9262 | 2009 – 2011 | 2009–2011 | Kupe | Benzin | Arxa | Mexaniki (MT) | 3797/435 | 1 |
| 911 | 9257 | 2013 – 2017 | 2013–2017 | Kupe | Benzin | Arxa | Avtomat (Robot) | 3799/475 | 1 |
| 991 Restaylinq | 9263 | 2017 – 2019 | 2017–2019 | Kupe | Benzin | Arxa | Mexaniki (MT) | 3996/500 | 1 |
| 992 | 9264 | 2021 – i.z. | 2021–2026 | Kupe | Benzin | Arxa | Mexaniki (MT) | 3996/510 | 1 |
| 992 Restaylinq | 10034 | 2024 – i.z. | 2024–2026 | Kupe | Benzin | Arxa | Mexaniki (MT) | 3996/510 | 1 |

### 911 GT3 RS (id 8201)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I Restaylinq (997) | 44 | 2009 – 2011 | 2009–2011 | Kupe | Benzin | Arxa | Mexaniki (MT) | 3797/450 | 1 |
| II (991) | 45 | 2013 – 2017 | 2013–2017 | Kupe | Benzin | Arxa | Mexaniki (MT) | 3996/500 | 1 |
| II Restaylinq (997) | 46 | 2017 – 2019 | 2017–2019 | Kupe | Benzin | Arxa | Avtomat (Robot) | 3996/520 | 1 |

### 911 R (id 8092)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| 991 | 9258 | 2016 – 2019 | 2016–2019 | Kupe | Benzin | Arxa | Mexaniki (MT) | 3996/500 | 1 |

### 911 Targa 4 (id 3225)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| VII (991) | 22 | 2011 – 2015 | 2011–2015 | Tarqa | Benzin | Tam | Mexaniki (MT) | 3436/350 | 1 |
| VII Restaylinq (991) | 23 | 2015 – 2019 | 2015–2019 | Tarqa | Benzin | Tam | Mexaniki (MT) | 2981/370 | 1 |
| VIII (992) | 24 | 2018 – i.z. | 2018–2026 | Tarqa | Benzin | Tam | Avtomat (Robot) | 2981/385 | 1 |

### 911 Turbo (id 3228)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| III (964) | 17 | 1988 – 1994 | 1988–1994 | Kupe | Benzin | Arxa | Mexaniki (MT) | 3299/320 | 1 |

### 912 (id 6442)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1965 – 1969 | 1965–1969 | Kupe, Tarqa | Benzin | Arxa | Mexaniki (MT) | 1582/90 | 2 |
| E | 1640 | 1976 – 1976 | 1976–1976 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1971/90 | 1 |

### 914 (id 6443)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1969 – 1976 | 1969–1976 | Tarqa | Benzin | Arxa | Mexaniki (MT) | 1679/80 | 1 |

### 918 (id 6444)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2010 – 2015 | 2010–2015 | Kabriolet | Hibrid | Tam | Avtomat (Robot) | 4593/608 | 1 |

### 924 (id 832)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1975 – 1988 | 1975–1988 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1984/125 | 1 |

### 928 (id 6445)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1977 – 1995 | 1977–1995 | Kupe | Benzin | Arxa | Avtomat (AT) | 4474/240 | 1 |

### 944 (id 331)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1981 – 1991 | 1981–1991 | Kabriolet, Kupe | Benzin | Arxa | Mexaniki (MT) | 2479/150, 2990/211 | 2 |

### 959 (id 6446)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1986 – 1991 | 1986–1991 | Kupe | Benzin | Arxa | Mexaniki (MT) | 2850/450 | 1 |

### 968 (id 6447)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1991 – 1995 | 1991–1995 | Kabriolet, Kupe | Benzin | Arxa | Mexaniki (MT) | 2990/240 | 2 |

### Boxster (id 332)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (986) | 32 | 1996 – 2002 | 1996–2002 | Rodster | Benzin | Arxa | Mexaniki (MT) | 2480/204 | 1 |
| I Restaylinq (986) | 44 | 2002 – 2004 | 2002–2004 | Rodster | Benzin | Arxa | Mexaniki (MT) | 2687/228 | 1 |
| II (987) | 45 | 2004 – 2006 | 2004–2006 | Rodster | Benzin | Arxa | Mexaniki (MT) | 2687/240 | 1 |
| II Restaylinq (987) | 46 | 2006 – 2009 | 2006–2009 | Rodster | Benzin | Arxa | Mexaniki (MT) | 2687/245 | 1 |
| II Restaylinq 2 (987) | 449 | 2009 – 2012 | 2009–2012 | Rodster | Benzin | Arxa | Mexaniki (MT) | 2893/255 | 1 |
| III (981) | 17 | 2012 – 2016 | 2012–2016 | Rodster | Benzin | Arxa | Mexaniki (MT) | 2706/211 | 1 |

### Carrera GT (id 6448)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (980) | 32 | 2003 – 2007 | 2003–2007 | Tarqa | Benzin | Arxa | Mexaniki (MT) | 5733/612 | 1 |

### Cayenne (id 334)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (955) | 32 | 2002 – 2007 | 2002–2007 | Offroader / SUV, 5 qapı | Benzin | Tam | Mexaniki (MT) | 3189/250 | 1 |
| I Restaylinq (957) | 44 | 2007 – 2010 | 2007–2010 | Offroader / SUV, 5 qapı | Benzin | Tam | Mexaniki (MT) | 3598/290 | 1 |
| II (958) | 45 | 2010 – 2014 | 2010–2014 | Offroader / SUV, 5 qapı | Benzin, Dizel, Hibrid | Tam | Avtomat (AT), Mexaniki (MT) | 2967/239, 2995/333, 3598/300 | 3 |
| II Restaylinq (958) | 46 | 2014 – 2018 | 2014–2018 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 3598/300 | 1 |
| III Restaylinq (PO536) | 281 | 2023 – i.z. | 2023–2026 | Offroader / SUV, 5 qapı | Benzin, Hibrid | Tam | Avtomat (AT) | 2995/353, 2995/470 | 2 |

### Cayenne Coupe (id 3627)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| III Restaylinq (PO536) | 281 | 2023 – i.z. | 2023–2026 | SUV Kupe | Benzin | Tam | Avtomat (AT) | 2995/353 | 1 |

### Cayenne Coupe Electric (id 9494)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| IV | 18 | 2026 – i.z. | 2026–2026 | SUV Kupe | Elektro | Tam | Avtomat (Reduktor) | -/442 | 1 |

### Cayenne Electric (id 9493)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| IV | 18 | 2026 – i.z. | 2026–2026 | Offroader / SUV, 5 qapı | Elektro | Tam | Avtomat (Reduktor) | -/442 | 1 |

### Cayenne GTS Coupe (id 3890)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I Restaylinq | 44 | 2023 – i.z. | 2023–2026 | SUV Kupe | Benzin | Tam | Avtomat (AT) | 3996/500 | 1 |

### Cayenne S (id 3257)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| III (PO536) | 17 | 2017 – 2023 | 2017–2023 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 2894/440 | 1 |

### Cayenne S Coupe (id 3629)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| III (PO536) | 17 | 2017 – 2023 | 2017–2023 | SUV Kupe | Benzin | Tam | Avtomat (AT) | 2894/440 | 1 |

### Cayman (id 335)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (987) | 32 | 2005 – 2009 | 2005–2009 | Kupe | Benzin | Arxa | Mexaniki (MT) | 2687/245 | 1 |
| I Restaylinq (987) | 44 | 2009 – 2012 | 2009–2012 | Kupe | Benzin | Arxa | Mexaniki (MT) | 2893/265 | 1 |
| II (981) | 45 | 2013 – 2016 | 2013–2016 | Kupe | Benzin | Arxa | Mexaniki (MT) | 2706/211 | 1 |

### Macan (id 2445)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2014 – 2018 | 2014–2018 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (Robot) | 1984/237, 2967/211 | 2 |
| I Restaylinq | 44 | 2018 – 2021 | 2018–2021 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (Robot) | 1984/252 | 1 |

### Macan 4 (id 8489)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II | 45 | 2024 – i.z. | 2024–2026 | Offroader / SUV, 5 qapı | Elektro | Tam | Avtomat (Reduktor) | -/360 | 1 |

### Macan T (id 4252)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I Restaylinq 2 | 241 | 2021 – i.z. | 2021–2026 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (Robot) | 1984/261 | 1 |

### Macan Turbo (id 3256)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2013 – 2018 | 2013–2018 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (Robot) | 3604/400 | 1 |

### Panamera (id 911)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (970) | 32 | 2009 – 2013 | 2009–2013 | Liftbek | Benzin, Hibrid | Arxa | Avtomat (Robot), Mexaniki (MT) | 2995/333, 3605/300 | 2 |
| I Restaylinq (970) | 44 | 2013 – 2016 | 2013–2016 | Liftbek | Benzin | Arxa | Mexaniki (MT) | 2997/420 | 1 |
| II Restaylinq (971) | 46 | 2020 – 2023 | 2020–2023 | Liftbek, Universal, 5 qapı | Benzin | Arxa, Tam | Avtomat (Robot) | 2894/330, 2995/330 | 2 |
| III (972) | 17 | 2023 – i.z. | 2023–2026 | Liftbek | Benzin | Arxa | Avtomat (Robot) | 2894/353 | 1 |

### Panamera 4 Executive (id 3238)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II Restaylinq (971) | 46 | 2020 – 2023 | 2020–2023 | Liftbek | Benzin | Arxa | Avtomat (Robot) | 2995/330 | 1 |

### Panamera 4S (id 3240)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II (971) | 45 | 2016 – 2020 | 2016–2020 | Liftbek | Benzin | Tam | Avtomat (Robot) | 2894/440 | 1 |

### Panamera Turbo Sport Turismo (id 3250)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II (971) | 45 | 2016 – 2020 | 2016–2020 | Universal, 5 qapı | Benzin | Tam | Avtomat (Robot) | 3996/550 | 1 |

### Taycan (id 4017)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2019 – 2024 | 2019–2024 | Sedan, Universal, 5 qapı | Elektro | Arxa | Avtomat (Reduktor) | -/408, -/476 | 2 |
| I Restaylinq | 44 | 2024 – i.z. | 2024–2026 | Sedan, Universal, 5 qapı | Elektro | Arxa | Avtomat (Reduktor) | -/408 | 2 |

## Tarixçə

Bax: [AGENT-LOG.md](AGENT-LOG.md).
