# Renault (make id 17) — bilik faylı

_Sahib: `catalog-make-others`. Yenilənib 2026-10-19. Mənbə: shard `vehicle-generations/17.json` (son import 2026-07-12), `vehicle-catalog.json`, DB (`vehicle_*`), localhost API. Mənbə saytına bu sessiya sorğu göndərilməyib._

## Xülasə

- Mənbədə elan sayı (adCount): **259**; bizim elanlar: **0**
- Kataloq modelləri: **81**; nəsil datası olan: **82** (örtük 100%, səviyyə ok)
- Nəsil: 194, modifikasiya: 275
- Uyğunluq (mərkəzi yoxlayıcı): yoxlanmayıb (mərkəzi yoxlayıcı növbəsində)

## Xüsusiyyətlər, məlum problemlər, qərarlar

- Kurasiya populyar: Megane(238) → Scenic(450) → Logan(1204).
- Dokker (2160) kataloqa yenicə əlavə olundu; shard-da 1 nəsil (Furqon/Kompakt-Van), DB-də yoxdur. Trafic (1269): JSON-da 7 nəsil, DB-də yoxdur → saytda Trafic seçiləndə il yoxdur (B2).

## Picker: kurasiya olunmuş populyar sıra və qruplar

1. **Megane** (model id 238)
2. **Scenic** (model id 450)
3. **Logan** (model id 1204)

## Son importun (işçi ağac vs HEAD) dəyişiklikləri

- kataloqa əlavə: 'Dokker'

## Sayt (DB) ilə JSON fərqi — B2 (sayt DB-dən oxuyur, backfill yalnız insert edir)

- Təsirlənən modellər (2): Dokker, Trafic
- Yalnız JSON-da olan modellər (saytda nəsil yoxdur): Dokker (2160), Trafic (1269)
- Yalnız JSON-da olan nəsillər: —
- Yalnız DB-də olan nəsillər: —
- İl fərqi: —
- Modifikasiya: JSON-da olub saytda olmayan 0, saytda olub JSON-da olmayan 0

## B6 — heç bir nəslin örtmədiyi illər (model daxilində)

Çoxu real istehsal fasiləsidir; qrup (seriya) modellərində qrup profili boşluğu örtə bilər. Mənbə ilə canlı yoxlanmalıdır.

- 12 (`17:6025`): 1981–1988 (8 il)
- 4 (`17:6032`): 1992–2023 (32 il)
- 5 (`17:3158`): 2003–2023 (21 il)
- Clio RS (`17:6041`): 2013 (1 il)
- Express (`17:4469`): 2001–2020 (20 il)
- Megane RS (`17:6055`): 2009–2010,2017 (3 il)
- Safrane (`17:590`): 2001–2007 (7 il)

## Modellər

| Model | ID | Qrup | Bizim elan | Nəsil | İllər | B1 təkrar id |
|---|---|---|---|---|---|---|
| 10 | 6024 |  |  | 1 | 1962–1973 |  |
| 11 | 747 |  |  | 1 | 1983–1989 |  |
| 12 | 6025 |  |  | 3 | 1969–2000 |  |
| 12 Toros | 860 |  |  | 1 | 1989–2000 |  |
| 14 | 6026 |  |  | 1 | 1976–1983 |  |
| 15 | 6027 |  |  | 1 | 1972–1980 |  |
| 16 | 6028 |  |  | 1 | 1965–1980 |  |
| 17 | 6029 |  |  | 1 | 1972–1980 |  |
| 18 | 2461 |  |  | 1 | 1978–1986 |  |
| 19 | 511 |  |  | 2 | 1988–2002 |  |
| 20 | 6030 |  |  | 1 | 1975–1983 |  |
| 21 | 1387 |  |  | 1 | 1986–1995 |  |
| 25 | 601 |  |  | 1 | 1983–1992 |  |
| 30 | 6031 |  |  | 1 | 1975–1986 |  |
| 4 | 6032 |  |  | 2 | 1962–2026 |  |
| 4CV | 6033 |  |  | 1 | 1947–1961 |  |
| 5 | 3158 |  |  | 3 | 1972–2026 |  |
| 6 | 6034 |  |  | 1 | 1970–1987 |  |
| 8 | 6035 |  |  | 1 | 1962–1973 |  |
| 9 | 397 |  |  | 3 | 1981–2000 |  |
| Alaskan | 6036 |  |  | 1 | 2017–2026 |  |
| Arkana | 3585 |  |  | 1 | 2019–2023 |  |
| Austral | 4615 |  |  | 1 | 2022–2026 |  |
| Avantime | 6037 |  |  | 1 | 2001–2003 |  |
| Captur | 6038 |  |  | 4 | 2012–2026 |  |
| Caravelle | 6039 |  |  | 1 | 1958–1968 |  |
| City K-ZE | 6040 |  |  | 1 | 2019–2026 |  |
| Clio | 236 |  |  | 14 | 1990–2026 |  |
| Clio RS | 6041 |  |  | 5 | 2000–2016 |  |
| Clio V6 | 6042 |  |  | 1 | 2001–2005 |  |
| Dauphine | 6043 |  |  | 1 | 1956–1967 |  |
| Dokker | 2160 |  |  | 1 | 2012–2021 |  |
| Duster | 1378 |  |  | 4 | 2010–2026 |  |
| Espace | 1100 |  |  | 8 | 1984–2023 |  |
| Estafette | 6044 |  |  | 3 | 1959–1980 |  |
| Express | 4469 |  |  | 4 | 1985–2026 |  |
| Floride | 6045 |  |  | 1 | 1958–1968 |  |
| Fluence | 1256 |  |  | 2 | 2009–2017 |  |
| Fluence Z.E | 6046 |  |  | 1 | 2009–2014 |  |
| Fregate | 6047 |  |  | 1 | 1951–1960 |  |
| Fuego | 6048 |  |  | 1 | 1980–1985 |  |
| Grand Koleos | 8297 |  |  | 1 | 2024–2026 |  |
| Grand Scenic | 3450 |  |  | 6 | 2004–2020 |  |
| Kadjar | 4448 |  |  | 2 | 2015–2022 |  |
| Kangoo | 749 |  |  | 5 | 1997–2026 |  |
| Kangoo Z.E. | 6050 |  |  | 1 | 2013–2020 |  |
| Kaptur | 3214 |  |  | 2 | 2016–2022 |  |
| Kiger | 6051 |  |  | 1 | 2021–2026 |  |
| Koleos | 2309 |  |  | 5 | 2008–2023 |  |
| KWID | 6049 |  |  | 1 | 2015–2019 |  |
| Laguna | 237 |  |  | 6 | 1994–2015 |  |
| Latitude | 6052 |  |  | 2 | 2010–2015 |  |
| Lodgy | 6053 |  |  | 1 | 2012–2022 |  |
| Logan | 1204 |  |  | 4 | 2004–2022 |  |
| Lutecia | 1177 |  |  | 1 | 2017–2020 |  |
| Megane | 238 |  |  | 9 | 1995–2024 |  |
| Megane E-Tech | 6054 |  |  | 1 | 2022–2026 |  |
| Megane RS | 6055 |  |  | 5 | 2004–2023 |  |
| Megane Scenic | 451 |  |  | 2 | 1996–2009 |  |
| Modus | 935 |  |  | 2 | 2004–2012 |  |
| Rafale | 5070 |  |  | 1 | 2023–2026 |  |
| Rodeo | 6056 |  |  | 2 | 1971–1987 |  |
| Safrane | 590 |  |  | 3 | 1992–2010 |  |
| Sandero | 1203 |  |  | 2 | 2009–2018 |  |
| Sandero RS | 6057 |  |  | 1 | 2015–2021 |  |
| Sandero Stepway | 6058 |  |  | 3 | 2010–2022 |  |
| Scenic | 450 |  |  | 9 | 1996–2026 |  |
| Sport Spider | 6059 |  |  | 1 | 1995–2000 |  |
| Symbioz | 8094 |  |  | 1 | 2024–2026 |  |
| Symbol | 723 |  |  | 1 | 2008–2012 |  |
| Taliant | 6060 |  |  | 1 | 2021–2026 |  |
| Talisman | 3493 |  |  | 2 | 2015–2022 |  |
| Thalia | 2336 |  |  | 4 | 1999–2016 |  |
| Tondar | 2892 |  |  | 1 | 2007–2021 |  |
| Triber | 6061 |  |  | 1 | 2019–2026 |  |
| Twingo | 649 |  |  | 5 | 1993–2024 |  |
| Twizy | 3360 |  |  | 1 | 2011–2023 |  |
| Vel Satis | 508 |  |  | 2 | 2002–2009 |  |
| Vivastella | 6062 |  |  | 1 | 1929–1939 |  |
| Wind | 6063 |  |  | 1 | 2010–2013 |  |
| ZOE | 6064 |  |  | 2 | 2012–2024 |  |

## Model × nəsil detalları

### 10 (id 6024)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1962 – 1973 | 1962–1973 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1100/43, 1300/48 | 2 |

### 11 (id 747)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1983 – 1989 | 1983–1989 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1108/48, 1108/49 | 2 |

### 12 (id 6025)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1969 – 1980 | 1969–1980 | Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1298/50 | 2 |
| I Restaylinq | 44 | 1975 – 1980 | 1975–1980 | Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1289/62, 1397/62 | 2 |
| Toros | 4624 | 1989 – 2000 | 1989–2000 | Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1298/50 | 2 |

### 12 Toros (id 860)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1989 – 2000 | 1989–2000 | Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1200/60, 1397/60 | 2 |

### 14 (id 6026)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1976 – 1983 | 1976–1983 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1149/58 | 1 |

### 15 (id 6027)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1972 – 1980 | 1972–1980 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1298/60 | 1 |

### 16 (id 6028)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1965 – 1980 | 1965–1980 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1565/55 | 1 |

### 17 (id 6029)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1972 – 1980 | 1972–1980 | Hetçbek, 3 qapı | Benzin | Arxa | Mexaniki (MT) | 1600/90, 1700/109 | 2 |

### 18 (id 2461)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1978 – 1986 | 1978–1986 | Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1397/64 | 2 |

### 19 (id 511)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1988 – 1992 | 1988–1992 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kabriolet, Sedan | Benzin | Ön | Mexaniki (MT) | 1397/58, 1721/73, 1721/90 | 4 |
| II | 45 | 1992 – 2002 | 1992–2002 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kabriolet, Sedan | Benzin | Ön | Mexaniki (MT) | 1390/58, 1390/60, 1783/90 | 4 |

### 20 (id 6030)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1975 – 1983 | 1975–1983 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1590/90 | 1 |

### 21 (id 1387)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1986 – 1995 | 1986–1995 | Hetçbek, 5 qapı, Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1721/75, 1721/95 | 3 |

### 25 (id 601)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1983 – 1992 | 1983–1992 | Liftbek | Benzin | Ön | Mexaniki (MT) | 1995/103 | 1 |

### 30 (id 6031)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1975 – 1986 | 1975–1986 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 2664/125 | 1 |

### 4 (id 6032)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1962 – 1991 | 1962–1991 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 844/26 | 1 |
| E-Tech 2 | 10036 | 2024 – i.z. | 2024–2026 | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | -/122 | 1 |

### 4CV (id 6033)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1947 – 1961 | 1947–1961 | Sedan | Benzin | Arxa | Mexaniki (MT) | 760/18 | 1 |

### 5 (id 3158)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1972 – 1985 | 1972–1985 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 800/34 | 2 |
| II | 45 | 1984 – 2002 | 1984–2002 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 956/41 | 2 |
| III | 17 | 2024 – i.z. | 2024–2026 | Hetçbek, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | -/95 | 1 |

### 6 (id 6034)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1970 – 1987 | 1970–1987 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1108/45 | 1 |

### 8 (id 6035)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1962 – 1973 | 1962–1973 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1108/43 | 1 |

### 9 (id 397)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1981 – 1989 | 1981–1989 | Sedan | Benzin | Ön | Mexaniki (MT) | 1108/48 | 1 |
| I Restaylinq | 44 | 1986 – 1996 | 1986–1996 | Sedan | Benzin | Ön | Mexaniki (MT) | 1237/54 | 1 |
| Phase III | 1311 | 1997 – 2000 | 1997–2000 | Sedan | Benzin | Ön | Mexaniki (MT) | 1397/68 | 1 |

### Alaskan (id 6036)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2017 – i.z. | 2017–2026 | Pikap, ikiqat kabin | Dizel | Tam | Mexaniki (MT) | 2298/160 | 1 |

### Arkana (id 3585)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2019 – 2023 | 2019–2023 | SUV Kupe | Benzin | Ön | Avtomat (Robot) | 1332/140 | 1 |

### Austral (id 4615)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2022 – i.z. | 2022–2026 | Offroader / SUV, 5 qapı | Hibrid | Ön | Avtomat (Variator) | 1199/200 | 1 |

### Avantime (id 6037)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2001 – 2003 | 2001–2003 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1998/163 | 1 |

### Captur (id 6038)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2012 – 2017 | 2012–2017 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 898/90 | 1 |
| I Restaylinq | 44 | 2017 – 2019 | 2017–2019 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 898/90 | 1 |
| II | 45 | 2019 – 2024 | 2019–2024 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 999/100 | 1 |
| II Restaylinq | 46 | 2024 – i.z. | 2024–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 999/90 | 1 |

### Caravelle (id 6039)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1958 – 1968 | 1958–1968 | Kupe | Benzin | Arxa | Mexaniki (MT) | 845/37 | 1 |

### City K-ZE (id 6040)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2019 – 2026 | 2019–2026 | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | -/45 | 1 |

### Clio (id 236)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1990 – 1998 | 1990–1998 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1108/49 | 2 |
| I Restaylinq | 44 | 1996 – 1998 | 1996–1998 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1149/58 | 2 |
| II | 45 | 1998 – 2002 | 1998–2002 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 1149/58, 1390/75 | 3 |
| II Restaylinq | 46 | 2001 – 2003 | 2001–2003 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 1149/58, 1390/75 | 3 |
| II Restaylinq 2 | 449 | 2003 – 2013 | 2003–2013 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1149/58 | 2 |
| II Restaylinq 2 Campus | 743 | 2005 – 2009 | 2005–2009 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1149/58 | 2 |
| III | 17 | 2005 – 2009 | 2005–2009 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1149/59, 1149/75 | 3 |
| II Restaylinq 3 Campus | 744 | 2009 – 2012 | 2009–2012 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1149/58 | 2 |
| III Restaylinq | 281 | 2009 – 2014 | 2009–2014 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1149/65, 1149/75 | 3 |
| IV | 18 | 2012 – 2016 | 2012–2016 | Hetçbek, 5 qapı, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 898/90, 899/90 | 2 |
| IV Restaylinq | 232 | 2016 – 2020 | 2016–2020 | Hetçbek, 5 qapı, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 898/90 | 2 |
| V | 19 | 2019 – 2023 | 2019–2023 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 999/65 | 1 |
| V Restaylinq | 234 | 2023 – i.z. | 2023–2026 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1000/67 | 1 |
| VI | 20 | 2025 – i.z. | 2025–2026 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1200/115 | 1 |

### Clio RS (id 6041)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II | 45 | 2000 – 2001 | 2000–2001 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1998/169 | 1 |
| II Restaylinq | 46 | 2001 – 2005 | 2001–2005 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1998/169 | 1 |
| III | 17 | 2006 – 2009 | 2006–2009 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1998/200 | 1 |
| III Restaylinq | 281 | 2009 – 2012 | 2009–2012 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1998/200 | 1 |
| IV | 18 | 2014 – 2016 | 2014–2016 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1618/200 | 1 |

### Clio V6 (id 6042)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2001 – 2005 | 2001–2005 | Hetçbek, 3 qapı | Benzin | Arxa | Mexaniki (MT) | 2946/226 | 1 |

### Dauphine (id 6043)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1956 – 1967 | 1956–1967 | Sedan | Benzin | Arxa | Mexaniki (MT) | 845/27 | 1 |

### Dokker (id 2160)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2012 – 2021 | 2012–2021 | Furqon, Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1598/80, 1598/82 | 2 |

### Duster (id 1378)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2010 – 2015 | 2010–2015 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1598/102 | 1 |
| I Restaylinq | 44 | 2015 – 2021 | 2015–2021 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1598/114 | 1 |
| II | 45 | 2020 – 2024 | 2020–2024 | Offroader / SUV, 5 qapı | Benzin | Tam | Mexaniki (MT) | 1332/150 | 1 |
| III | 17 | 2024 – i.z. | 2024–2026 | Offroader / SUV, 5 qapı | Benzin | Tam | Mexaniki (MT) | 1199/130 | 1 |

### Espace (id 1100)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1984 – 1991 | 1984–1991 | Minivan | Benzin | Ön | Mexaniki (MT) | 1995/103 | 1 |
| II | 45 | 1991 – 1996 | 1991–1996 | Minivan | Benzin | Ön | Mexaniki (MT) | 1995/103 | 1 |
| III | 17 | 1996 – 2002 | 1996–2002 | Minivan | Benzin | Ön | Mexaniki (MT) | 1998/114 | 1 |
| IV | 18 | 2002 – 2006 | 2002–2006 | Minivan | Benzin | Ön | Mexaniki (MT) | 1998/136 | 1 |
| IV Restaylinq | 232 | 2006 – 2012 | 2006–2012 | Minivan | Benzin | Ön | Mexaniki (MT) | 1998/136 | 1 |
| IV Restaylinq 2 | 622 | 2012 – 2014 | 2012–2014 | Minivan | Dizel | Ön | Mexaniki (MT) | 1995/131 | 1 |
| V | 19 | 2015 – 2019 | 2015–2019 | Minivan | Benzin | Ön | Avtomat (Robot) | 1618/200 | 1 |
| V Restaylinq | 234 | 2019 – 2023 | 2019–2023 | Minivan | Benzin | Ön | Avtomat (Robot) | 1798/225 | 1 |

### Estafette (id 6044)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1959 – 1962 | 1959–1962 | Minivan | Benzin | Ön | Mexaniki (MT) | 845/36 | 1 |
| II | 45 | 1962 – 1968 | 1962–1968 | Minivan | Benzin | Ön | Mexaniki (MT) | 1108/45 | 1 |
| III | 17 | 1968 – 1980 | 1968–1980 | Minivan | Benzin | Ön | Mexaniki (MT) | 1289/54 | 1 |

### Express (id 4469)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1985 – 1991 | 1985–1991 | Universal, 3 qapı | Benzin | Ön | Mexaniki (MT) | 949/37 | 1 |
| I Restaylinq | 44 | 1991 – 1994 | 1991–1994 | Universal, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1108/49 | 1 |
| I Restaylinq 2 | 241 | 1994 – 2000 | 1994–2000 | Universal, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1239/55 | 1 |
| II | 45 | 2021 – i.z. | 2021–2026 | Furqon, Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1333/100, 1598/110 | 2 |

### Floride (id 6045)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1958 – 1968 | 1958–1968 | Kabriolet | Benzin | Arxa | Mexaniki (MT) | 845/37 | 1 |

### Fluence (id 1256)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2009 – 2013 | 2009–2013 | Sedan | Benzin | Ön | Mexaniki (MT) | 1598/106 | 1 |
| I Restaylinq | 44 | 2012 – 2017 | 2012–2017 | Sedan | Benzin | Ön | Mexaniki (MT) | 1598/106 | 1 |

### Fluence Z.E (id 6046)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2009 – 2014 | 2009–2014 | Sedan | Elektro | Ön | Avtomat (Reduktor) | -/95 | 1 |

### Fregate (id 6047)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1951 – 1960 | 1951–1960 | Kabriolet | Benzin | Arxa | Mexaniki (MT) | 2141/77 | 1 |

### Fuego (id 6048)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1980 – 1985 | 1980–1985 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1397/64 | 1 |

### Grand Koleos (id 8297)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2024 – i.z. | 2024–2026 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1969/211 | 1 |

### Grand Scenic (id 3450)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2004 – 2006 | 2004–2006 | Minivan | Benzin | Ön | Mexaniki (MT) | 1598/112 | 1 |
| I Restaylinq | 44 | 2006 – 2009 | 2006–2009 | Minivan | Benzin | Ön | Mexaniki (MT) | 1390/98 | 1 |
| II | 45 | 2009 – 2011 | 2009–2011 | Minivan | Benzin | Ön | Mexaniki (MT) | 1397/130 | 1 |
| II Restaylinq | 46 | 2012 – 2013 | 2012–2013 | Minivan | Benzin | Ön | Mexaniki (MT) | 1197/115 | 1 |
| II Restaylinq 2 | 449 | 2013 – 2016 | 2013–2016 | Minivan | Benzin | Ön | Mexaniki (MT) | 1197/115 | 1 |
| III | 17 | 2016 – 2020 | 2016–2020 | Minivan | Benzin | Ön | Mexaniki (MT) | 1197/115 | 1 |

### Kadjar (id 4448)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2015 – 2018 | 2015–2018 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1197/130 | 1 |
| I Restaylinq | 44 | 2018 – 2022 | 2018–2022 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1332/140 | 1 |

### Kangoo (id 749)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1997 – 2003 | 1997–2003 | Furqon, Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1149/58 | 2 |
| I Restaylinq | 44 | 2003 – 2009 | 2003–2009 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1149/58 | 1 |
| II | 45 | 2008 – 2013 | 2008–2013 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1149/75 | 1 |
| II Restaylinq | 46 | 2013 – 2021 | 2013–2021 | Furqon | Benzin | Ön | Mexaniki (MT) | 1197/114 | 1 |
| III | 17 | 2021 – i.z. | 2021–2026 | Furqon, Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1333/100 | 2 |

### Kangoo Z.E. (id 6050)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I Restaylinq | 44 | 2013 – 2020 | 2013–2020 | Minivan | Elektro | Ön | Avtomat (Reduktor) | -/60 | 1 |

### Kaptur (id 3214)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2016 – 2020 | 2016–2020 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1598/114 | 1 |
| I Restaylinq | 44 | 2020 – 2022 | 2020–2022 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1332/150 | 1 |

### Kiger (id 6051)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2021 – i.z. | 2021–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 997/72 | 1 |

### Koleos (id 2309)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2008 – 2011 | 2008–2011 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 2488/171 | 1 |
| I Restaylinq | 44 | 2011 – 2013 | 2011–2013 | Offroader / SUV, 5 qapı | Benzin | Tam | Mexaniki (MT) | 2488/171 | 1 |
| I Restaylinq 2 | 241 | 2013 – 2016 | 2013–2016 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1977/140 | 1 |
| II | 45 | 2016 – 2019 | 2016–2019 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (Variator) | 1997/144 | 1 |
| II Restaylinq | 46 | 2019 – 2023 | 2019–2023 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1300/158 | 1 |

### KWID (id 6049)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2015 – 2019 | 2015–2019 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 799/54 | 1 |

### Laguna (id 237)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1994 – 2001 | 1994–2001 | Liftbek, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1598/107 | 2 |
| I Restaylinq | 44 | 1998 – 2001 | 1998–2001 | Liftbek, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1598/107 | 2 |
| II | 45 | 2001 – 2005 | 2001–2005 | Liftbek, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1598/107 | 2 |
| II Restaylinq | 46 | 2005 – 2008 | 2005–2008 | Liftbek, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1598/112 | 2 |
| III | 17 | 2007 – 2012 | 2007–2012 | Kupe, Liftbek, Universal, 5 qapı | Benzin | Ön | Avtomat (AT), Mexaniki (MT) | 1598/110, 1598/115, 1998/170 | 3 |
| III Restaylinq | 281 | 2010 – 2015 | 2010–2015 | Kupe, Liftbek, Universal, 5 qapı | Benzin | Ön | Avtomat (AT), Mexaniki (MT) | 1598/115, 1997/140, 1998/170 | 3 |

### Latitude (id 6052)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2010 – 2013 | 2010–2013 | Sedan | Benzin | Ön | Avtomat (Variator) | 1997/139 | 1 |
| I Restaylinq | 44 | 2013 – 2015 | 2013–2015 | Sedan | Benzin | Ön | Avtomat (Variator) | 1948/139 | 1 |

### Lodgy (id 6053)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2012 – 2022 | 2012–2022 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1598/80 | 1 |

### Logan (id 1204)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2004 – 2009 | 2004–2009 | Sedan | Benzin | Ön | Mexaniki (MT) | 1390/75 | 1 |
| I Restaylinq | 44 | 2009 – 2015 | 2009–2015 | Pikap, tək kabin, Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1390/75, 1598/85, 1598/87 | 3 |
| II | 45 | 2012 – 2018 | 2012–2018 | Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1149/72, 1149/73 | 2 |
| II Restaylinq | 46 | 2018 – 2022 | 2018–2022 | Sedan | Benzin | Ön | Mexaniki (MT) | 1598/82 | 1 |

### Lutecia (id 1177)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| IV Restaylinq | 232 | 2017 – 2020 | 2017–2020 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 897/90 | 1 |

### Megane (id 238)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1995 – 1999 | 1995–1999 | Hetçbek, 5 qapı, Kabriolet, Kupe, Sedan | Benzin | Ön | Mexaniki (MT) | 1390/70, 1390/75, 1598/107, 1598/90 | 4 |
| I Restaylinq | 44 | 1999 – 2003 | 1999–2003 | Hetçbek, 5 qapı, Kabriolet, Kupe, Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1390/75, 1390/95 | 5 |
| II | 45 | 2002 – 2006 | 2002–2006 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kabriolet, Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1390/80, 1390/98, 1598/110 | 5 |
| II Restaylinq | 46 | 2006 – 2009 | 2006–2009 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kabriolet, Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1390/80, 1390/98, 1598/110 | 5 |
| III | 17 | 2008 – 2014 | 2008–2014 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kabriolet, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1197/116, 1397/130 | 4 |
| III Restaylinq | 281 | 2012 – 2014 | 2012–2014 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1197/116, 1390/130 | 3 |
| III Restaylinq 2 | 296 | 2014 – 2016 | 2014–2016 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kabriolet, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1197/116, 1197/130 | 4 |
| IV | 18 | 2016 – 2020 | 2016–2020 | Hetçbek, 5 qapı, Sedan, Universal, 5 qapı | Benzin | Ön | Avtomat (Robot), Mexaniki (MT) | 1198/100, 1198/130 | 3 |
| IV Restaylinq | 232 | 2020 – 2024 | 2020–2024 | Hetçbek, 5 qapı, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1333/100 | 2 |

### Megane E-Tech (id 6054)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2022 – i.z. | 2022–2026 | Hetçbek, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | -/130 | 1 |

### Megane RS (id 6055)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II | 45 | 2004 – 2006 | 2004–2006 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1998/224 | 2 |
| II Restaylinq | 46 | 2006 – 2008 | 2006–2008 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1998/224 | 2 |
| III | 17 | 2011 – 2013 | 2011–2013 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1998/250 | 1 |
| III Restaylinq | 281 | 2013 – 2016 | 2013–2016 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1998/250 | 1 |
| IV | 18 | 2018 – 2023 | 2018–2023 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1798/280 | 1 |

### Megane Scenic (id 451)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1996 – 2003 | 1996–2003 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1400/75 | 1 |
| II | 45 | 2003 – 2009 | 2003–2009 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1390/98 | 1 |

### Modus (id 935)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2004 – 2008 | 2004–2008 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1149/75 | 1 |
| I Restaylinq | 44 | 2007 – 2012 | 2007–2012 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1149/75 | 1 |

### Rafale (id 5070)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2023 – i.z. | 2023–2026 | SUV Kupe | Hibrid | Ön | Avtomat (Variator) | 1199/200 | 1 |

### Rodeo (id 6056)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1971 – 1981 | 1971–1981 | Offroader / SUV, açıq | Benzin | Ön | Mexaniki (MT) | 800/34 | 1 |
| II | 45 | 1981 – 1987 | 1981–1987 | Offroader / SUV, açıq | Benzin | Ön | Mexaniki (MT) | 800/34 | 1 |

### Safrane (id 590)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1992 – 1996 | 1992–1996 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1995/106 | 1 |
| I Restaylinq | 44 | 1996 – 2000 | 1996–2000 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1948/135 | 1 |
| II | 45 | 2008 – 2010 | 2008–2010 | Sedan | Benzin | Ön | Avtomat (AT) | 1997/143 | 1 |

### Sandero (id 1203)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2009 – 2014 | 2009–2014 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1390/75 | 1 |
| II | 45 | 2013 – 2018 | 2013–2018 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 898/90 | 1 |

### Sandero RS (id 6057)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2015 – 2021 | 2015–2021 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1998/145 | 1 |

### Sandero Stepway (id 6058)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2010 – 2014 | 2010–2014 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1598/84 | 1 |
| II | 45 | 2014 – 2018 | 2014–2018 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1598/82 | 1 |
| II Restaylinq | 46 | 2018 – 2022 | 2018–2022 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1598/82 | 1 |

### Scenic (id 450)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1996 – 1999 | 1996–1999 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1390/75 | 1 |
| I Restaylinq | 44 | 1999 – 2003 | 1999–2003 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1390/95 | 1 |
| II | 45 | 2003 – 2006 | 2003–2006 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1390/98 | 1 |
| II Restaylinq | 46 | 2006 – 2009 | 2006–2009 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1390/98 | 1 |
| III | 17 | 2009 – 2012 | 2009–2012 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1397/130 | 1 |
| III Restaylinq | 281 | 2012 – 2013 | 2012–2013 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1197/115 | 1 |
| III Restaylinq 2 | 296 | 2013 – 2016 | 2013–2016 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1197/115 | 1 |
| IV | 18 | 2016 – 2022 | 2016–2022 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1198/115 | 1 |
| V | 19 | 2023 – i.z. | 2023–2026 | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | -/170 | 1 |

### Sport Spider (id 6059)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1995 – 2000 | 1995–2000 | Rodster | Benzin | Arxa | Mexaniki (MT) | 1998/150 | 1 |

### Symbioz (id 8094)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2024 – 2026 | 2024–2026 | Offroader / SUV, 5 qapı | Hibrid | Ön | Avtomat (AT) | 1600/145 | 1 |

### Symbol (id 723)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II | 45 | 2008 – 2012 | 2008–2012 | Sedan | Benzin | Ön | Mexaniki (MT) | 1149/75 | 1 |

### Taliant (id 6060)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2021 – i.z. | 2021–2026 | Sedan | Benzin | Ön | Mexaniki (MT) | 999/65 | 1 |

### Talisman (id 3493)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2015 – 2020 | 2015–2020 | Sedan, Universal, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1330/160 | 2 |
| I Restaylinq | 44 | 2020 – 2022 | 2020–2022 | Sedan, Universal, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1332/160 | 2 |

### Thalia (id 2336)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1999 – 2002 | 1999–2002 | Sedan | Benzin | Ön | Mexaniki (MT) | 1149/60 | 1 |
| I Restaylinq | 44 | 2002 – 2006 | 2002–2006 | Sedan | Benzin | Ön | Mexaniki (MT) | 1149/75 | 1 |
| I Restaylinq 2 | 241 | 2006 – 2008 | 2006–2008 | Sedan | Benzin | Ön | Mexaniki (MT) | 1149/75 | 1 |
| II | 45 | 2008 – 2016 | 2008–2016 | Sedan | Benzin | Ön | Mexaniki (MT) | 1149/75 | 1 |

### Tondar (id 2892)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2007 – 2021 | 2007–2021 | Sedan | Benzin | Ön | Mexaniki (MT) | 1390/75 | 1 |

### Trafic (id 1269)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1980 – 1989 | 1980–1989 | Furqon | Benzin | Ön | Mexaniki (MT) | 1397/48 | 1 |
| I Restaylinq | 44 | 1989 – 1997 | 1989–1997 | Furqon | Benzin | Ön | Mexaniki (MT) | 1397/48 | 1 |
| I Restaylinq 2 | 241 | 1997 – 2001 | 1997–2001 | Furqon | Benzin | Ön | Mexaniki (MT) | 2165/101 | 1 |
| II | 45 | 2001 – 2006 | 2001–2006 | Furqon, Minivan | Benzin | Ön | Mexaniki (MT) | 1998/120 | 2 |
| II Restaylinq | 46 | 2006 – 2014 | 2006–2014 | Furqon, Minivan | Benzin | Ön | Mexaniki (MT) | 1998/116, 1998/117 | 2 |
| III | 17 | 2014 – 2021 | 2014–2021 | Furqon, Minivan | Dizel | Ön | Mexaniki (MT) | 1598/115, 1598/90 | 2 |
| III Restaylinq | 281 | 2021 – i.z. | 2021–2026 | Minivan | Dizel | Ön | Mexaniki (MT) | 1997/110 | 1 |

### Triber (id 6061)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2019 – i.z. | 2019–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 999/72 | 1 |

### Twingo (id 649)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1993 – 2007 | 1993–2007 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1239/55 | 1 |
| II | 45 | 2007 – 2011 | 2007–2011 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1149/58 | 1 |
| II Restaylinq | 46 | 2011 – 2014 | 2011–2014 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1149/58 | 1 |
| III | 17 | 2014 – 2019 | 2014–2019 | Hetçbek, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 898/90 | 1 |
| III Restaylinq | 281 | 2019 – 2024 | 2019–2024 | Hetçbek, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 898/93 | 1 |

### Twizy (id 3360)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2011 – 2023 | 2011–2023 | Kupe | Elektro | Arxa | Avtomat (Reduktor) | -/5 | 1 |

### Vel Satis (id 508)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2002 – 2005 | 2002–2005 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1998/163 | 1 |
| I Restaylinq | 44 | 2005 – 2009 | 2005–2009 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1998/170 | 1 |

### Vivastella (id 6062)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1929 – 1939 | 1929–1939 | Sedan | Benzin | Arxa | Mexaniki (MT) | 3180/52 | 1 |

### Wind (id 6063)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2010 – 2013 | 2010–2013 | Rodster | Benzin | Ön | Mexaniki (MT) | 1149/100 | 1 |

### ZOE (id 6064)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2012 – 2019 | 2012–2019 | Hetçbek, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | -/88 | 1 |
| I Restaylinq | 44 | 2019 – 2024 | 2019–2024 | Hetçbek, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | -/75 | 1 |

## Tarixçə

Bax: [AGENT-LOG.md](AGENT-LOG.md).
