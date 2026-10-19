# Audi (make id 9) — bilik faylı

_Sahib: `catalog-make-others`. Yenilənib 2026-10-19. Mənbə: shard `vehicle-generations/9.json` (son import 2026-07-16), `vehicle-catalog.json`, DB (`vehicle_*`), localhost API. Mənbə saytına bu sessiya sorğu göndərilməyib._

## Xülasə

- Mənbədə elan sayı (adCount): **257**; bizim elanlar: **2**
- Kataloq modelləri: **96**; nəsil datası olan: **95** (örtük 99%, səviyyə ok)
- Nəsil: 234, modifikasiya: 710
- Uyğunluq (mərkəzi yoxlayıcı): yoxlanmayıb (mərkəzi yoxlayıcı növbəsində)

## Xüsusiyyətlər, məlum problemlər, qərarlar

- Kurasiya populyar: A6 qrupu(344: A6, A6 allroad, A6 e-tron) → A4 qrupu(346: A4, A4 allroad) → Q7(460) → Q5 qrupu(353: Q5, Q5 e-tron, Q5 Sportback). Import bunu saxlayıb.
- Import 9 modelə ilk dəfə nəsil datası verdi (A4 allroad, Q5 e-tron, e-tron Sportback, SQ6/SQ8…); heç biri DB-də yoxdur → A4/Q5 qruplarının profili saytda A4 allroad / Q5 e-tron nəsillərini göstərmir (B2).
- B1: 80 gen id 32 — `I (F103)` 1966–1969 və `I (B1)` 1972–1978; DB yalnız F103-ü saxlayıb, B1-in modifikasiyaları F103-ə qarışır və 1972 il siyahısında yoxdur (Repro: `/api/vehicle/makes/9/models/11/profile?year=1972`).
- B7: 12 nəsil yearFrom/yearTo boş idi, JSON-da dolduruldu.

## Picker: kurasiya olunmuş populyar sıra və qruplar

1. **A6** (qrup id 344: A6, A6 allroad, A6 e-tron)
2. **A4** (qrup id 346: A4, A4 allroad)
3. **Q7** (model id 460)
4. **Q5** (qrup id 353: Q5, Q5 e-tron, Q5 Sportback)

Adlı qruplar (seriya): `A5` (1); `A7` (1); `Q2` (2); `Q3` (2); `Q4` (2); `Q6` (2); `Q8` (3); `R8` (2); `S6` (2); `SQ5` (2); `SQ6` (2); `SQ8` (3); `TT` (3); `e-tron` (5)

## Son importun (işçi ağac vs HEAD) dəyişiklikləri

- shard-a əlavə: 'SQ8 e-tron', 'SQ8 Sportback e-tron', 'e-tron Sportback', 'e-tron S Sportback', 'SQ6 e-tron', 'Q8 Sportback e-tron', 'SQ6 Sportback e-tron', 'Q5 e-tron', 'A4 allroad'

## Sayt (DB) ilə JSON fərqi — B2 (sayt DB-dən oxuyur, backfill yalnız insert edir)

- Təsirlənən modellər (10): 80, A4 allroad, Q5 e-tron, Q8 Sportback e-tron, SQ6 Sportback e-tron, SQ6 e-tron, SQ8 Sportback e-tron, SQ8 e-tron, e-tron S Sportback, e-tron Sportback
- Yalnız JSON-da olan modellər (saytda nəsil yoxdur): A4 allroad (4414), Q5 e-tron (5033), Q8 Sportback e-tron (4821), SQ6 e-tron (8730), SQ6 Sportback e-tron (8731), SQ8 e-tron (4822), SQ8 Sportback e-tron (4823), e-tron S Sportback (4132), e-tron Sportback (4131)
- Yalnız JSON-da olan nəsillər: 80 / I (B1) 1972 – 1978
- Yalnız DB-də olan nəsillər: —
- İl fərqi: —
- Modifikasiya: JSON-da olub saytda olmayan 0, saytda olub JSON-da olmayan 2

## B7 — illəri boş olan nəsillər (bu sessiya JSON-da dolduruldu; DB-də hələ boşdur → saytda hər ildə görünür)

- A4 allroad (4414) / V Restaylinq (B9) (gen 234): `2019 – 2026` → yearFrom/yearTo (2019,2026)
- A4 allroad (4414) / V (B9) (gen 19): `2015 – 2020` → yearFrom/yearTo (2015,2020)
- A4 allroad (4414) / IV Restaylinq (B8) (gen 232): `2011 – 2015` → yearFrom/yearTo (2011,2015)
- A4 allroad (4414) / IV (B8) (gen 18): `2007 – 2011` → yearFrom/yearTo (2007,2011)
- Q5 e-tron (5033) / I (gen 32): `2021 – 2026` → yearFrom/yearTo (2021,2026)
- Q8 Sportback e-tron (4821) / I (gen 32): `2022 – 2026` → yearFrom/yearTo (2022,2026)
- SQ6 e-tron (8730) / I (gen 32): `2024 – 2026` → yearFrom/yearTo (2024,2026)
- SQ6 Sportback e-tron (8731) / I (gen 32): `2024 – 2026` → yearFrom/yearTo (2024,2026)
- SQ8 e-tron (4822) / I (gen 32): `2022 – 2026` → yearFrom/yearTo (2022,2026)
- SQ8 Sportback e-tron (4823) / I (gen 32): `2022 – 2026` → yearFrom/yearTo (2022,2026)
- e-tron S Sportback (4132) / I (gen 32): `2020 – 2026` → yearFrom/yearTo (2020,2026)
- e-tron Sportback (4131) / I (gen 32): `2019 – 2026` → yearFrom/yearTo (2019,2026)

## B6 — heç bir nəslin örtmədiyi illər (model daxilində)

Çoxu real istehsal fasiləsidir; qrup (seriya) modellərində qrup profili boşluğu örtə bilər. Mənbə ilə canlı yoxlanmalıdır.

- 4000 (`9:5821`): 1985 (1 il)
- 80 (`9:11`): 1970–1971 (2 il)
- RS3 (`9:3409`): 2013–2014 (2 il)
- RS4 (`9:22`): 2002–2004,2010–2011,2016 (6 il)
- RS5 (`9:5838`): 2016 (1 il)
- RS6 (`9:1212`): 2013 (1 il)
- S3 (`9:5841`): 2004–2005,2017–2019 (5 il)
- S4 (`9:19`): 2012–2015 (4 il)
- S6 (`9:20`): 2005,2015–2018 (5 il)
- S7 (`9:2452`): 2015–2018 (4 il)
- S8 (`9:21`): 2000–2005,2018 (7 il)
- TT RS (`9:2946`): 2015 (1 il)

## Modellər

| Model | ID | Qrup | Bizim elan | Nəsil | İllər | B1 təkrar id |
|---|---|---|---|---|---|---|
| 100 | 10 |  |  | 6 | 1968–1995 |  |
| 200 | 3852 |  |  | 3 | 1979–1991 |  |
| 4000 | 5821 |  |  | 2 | 1980–1987 |  |
| 50 | 5822 |  |  | 1 | 1974–1978 |  |
| 5000 | 5823 |  |  | 3 | 1978–1988 |  |
| 60 | 5824 |  |  | 1 | 1969–1973 |  |
| 75 | 5825 |  |  | 1 | 1969–1972 |  |
| 80 | 11 |  |  | 5 | 1966–1996 | 32 |
| 90 | 3459 |  |  | 3 | 1984–1995 |  |
| 920 | 5826 |  |  | 1 | 1938–1940 |  |
| A1 | 1812 |  |  | 3 | 2010–2026 |  |
| A2 | 12 |  |  | 1 | 2000–2007 |  |
| A3 | 13 |  |  | 9 | 1996–2026 |  |
| A4 | 14 | A4 |  | 9 | 1994–2026 |  |
| A4 allroad | 4414 | A4 |  | 4 | 2007–2026 |  |
| A5 | 987 | A5 |  | 5 | 2007–2026 |  |
| A6 | 15 | A6 |  | 10 | 1994–2026 |  |
| A6 allroad | 18 | A6 |  | 7 | 2000–2025 |  |
| A6 e-tron | 5828 | A6 |  | 1 | 2023–2026 |  |
| A7 | 1081 | A7 |  | 3 | 2010–2025 |  |
| A8 | 16 |  | 1 | 9 | 1994–2026 |  |
| Cabriolet | 5829 |  |  | 1 | 1991–2000 |  |
| Coupe | 5830 |  |  | 4 | 1980–1996 |  |
| e-tron | 4128 | e-tron |  | 1 | 2018–2023 |  |
| e-tron GT | 4129 | e-tron |  | 2 | 2020–2026 |  |
| e-tron S | 4130 | e-tron |  | 1 | 2020–2026 |  |
| e-tron S Sportback | 4132 | e-tron |  | 1 | 2020–2026 |  |
| e-tron Sportback | 4131 | e-tron |  | 1 | 2019–2026 |  |
| E5 | 8729 |  |  | 1 | 2025–2026 |  |
| Fox | 5831 |  |  | 1 | 1974–1979 |  |
| Front | 5832 |  |  | 2 | 1933–1938 |  |
| NSU RO 80 | 5833 |  |  | 1 | 1967–1977 |  |
| Q2 | 3212 | Q2 |  | 2 | 2016–2026 |  |
| Q2 e-tron | 4244 | Q2 |  | 1 | 2019–2026 |  |
| Q3 | 1385 | Q3 |  | 4 | 2011–2026 |  |
| Q3 Sportback | 4136 | Q3 |  | 2 | 2019–2026 |  |
| Q4 e-tron | 4133 | Q4 |  | 1 | 2021–2026 |  |
| Q4 Sportback e-tron | 5834 | Q4 |  | 1 | 2021–2026 |  |
| Q5 | 846 | Q5 |  | 5 | 2008–2026 |  |
| Q5 e-tron | 5033 | Q5 |  | 1 | 2021–2026 |  |
| Q5 Sportback | 4135 | Q5 |  | 2 | 2020–2026 |  |
| Q6 | 4644 | Q6 |  | 2 | 2022–2026 |  |
| Q6 e-tron | 7978 | Q6 |  | 1 | 2024–2026 |  |
| Q7 | 460 |  | 1 | 5 | 2005–2026 |  |
| Q8 | 3454 | Q8 |  | 2 | 2018–2026 |  |
| Q8 e-tron | 4819 | Q8 |  | DATA YOXDUR |  |  |
| Q8 Sportback e-tron | 4821 | Q8 |  | 1 | 2022–2026 |  |
| Quattro | 5835 |  |  | 2 | 1980–1991 |  |
| R8 | 992 | R8 |  | 4 | 2007–2023 |  |
| R8 LMP | 7954 | R8 |  | 1 | 2000–2005 |  |
| RS e-tron GT | 4134 |  |  | 1 | 2020–2026 |  |
| RS Q3 | 2944 |  |  | 3 | 2013–2026 |  |
| RS Q3 Sportback | 4138 |  |  | 1 | 2019–2026 |  |
| RS Q8 | 5836 |  |  | 2 | 2019–2026 |  |
| RS Q8 Performance | 9026 |  |  | 1 | 2024–2026 |  |
| RS2 | 5837 |  |  | 1 | 1993–1995 |  |
| RS3 | 3409 |  |  | 5 | 2011–2026 |  |
| RS4 | 22 |  |  | 5 | 1999–2026 |  |
| RS5 | 5838 |  |  | 4 | 2010–2026 |  |
| RS6 | 1212 |  |  | 4 | 2002–2026 |  |
| RS7 | 2429 |  |  | 1 | 2013–2014 |  |
| S e-tron GT | 8118 |  |  | 1 | 2024–2026 |  |
| S1 | 5839 |  |  | 1 | 2014–2018 |  |
| S2 | 5840 |  |  | 1 | 1990–1995 |  |
| S3 | 5841 |  |  | 5 | 1999–2025 |  |
| S4 | 19 |  |  | 5 | 1997–2019 |  |
| S5 | 1075 |  |  | 2 | 2011–2019 |  |
| S6 | 20 | S6 |  | 5 | 1999–2026 |  |
| S6 e-tron | 8265 | S6 |  | 1 | 2024–2026 |  |
| S7 | 2452 |  |  | 2 | 2012–2026 |  |
| S8 | 21 |  |  | 6 | 1996–2021 |  |
| Sport Quattro | 5845 |  |  | 1 | 1984–1986 |  |
| SQ2 | 5842 |  |  | 1 | 2018–2020 |  |
| SQ5 | 2945 | SQ5 |  | 2 | 2013–2020 |  |
| SQ5 Sportback | 4137 | SQ5 |  | 1 | 2024–2026 |  |
| SQ6 e-tron | 8730 | SQ6 |  | 1 | 2024–2026 |  |
| SQ6 Sportback e-tron | 8731 | SQ6 |  | 1 | 2024–2026 |  |
| SQ7 | 5843 |  |  | 3 | 2016–2026 |  |
| SQ8 | 5844 | SQ8 |  | 2 | 2019–2026 |  |
| SQ8 e-tron | 4822 | SQ8 |  | 1 | 2022–2026 |  |
| SQ8 Sportback e-tron | 4823 | SQ8 |  | 1 | 2022–2026 |  |
| Super 90 | 5846 |  |  | 2 | 1966–1972 |  |
| TT | 17 | TT |  | 6 | 1998–2026 |  |
| TT RS | 2946 | TT |  | 3 | 2009–2023 |  |
| TTS | 2376 | TT |  | 1 | 2007–2010 |  |
| Type A | 5847 |  |  | 1 | 1910–1912 |  |
| Type B | 5848 |  |  | 1 | 1910–1914 |  |
| Type C | 5849 |  |  | 1 | 1912–1921 |  |
| Type E | 5850 |  |  | 1 | 1913–1924 |  |
| Type K | 5851 |  |  | 1 | 1921–1926 |  |
| Type M | 5852 |  |  | 1 | 1925–1928 |  |
| Type P | 5853 |  |  | 1 | 1931–1932 |  |
| Type R | 5854 |  |  | 1 | 1927–1929 |  |
| Type SS | 5855 |  |  | 1 | 1929–1932 |  |
| Type T | 5856 |  |  | 1 | 1931–1932 |  |
| V8 | 3471 |  |  | 1 | 1988–1994 |  |

## Model × nəsil detalları

### 100 (id 10)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (C1) | 32 | 1968 – 1976 | 1968–1976 | Kupe, Sedan | Benzin | Ön | Mexaniki (MT) | 1595/85, 1921/112 | 2 |
| II (C2) | 45 | 1976 – 1983 | 1976–1983 | Hetçbek, 5 qapı, Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1595/85, 2000/70 | 5 |
| II Restaylinq (C2) | 46 | 1979 – 1982 | 1979–1982 | Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1595/85, 2000/70 | 3 |
| III (C3) | 17 | 1982 – 1988 | 1982–1988 | Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1781/75, 1986/69, 1986/70 | 4 |
| III Restaylinq (C3) | 281 | 1988 – 1991 | 1988–1991 | Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 1781/88, 1986/100 | 4 |
| IV (C4) | 18 | 1990 – 1995 | 1990–1995 | Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1984/101, 2370/82, 2460/115 | 6 |

### 200 (id 3852)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (C2) | 32 | 1979 – 1982 | 1979–1982 | Sedan | Benzin | Ön | Mexaniki (MT) | 2144/136 | 1 |
| II (C3) | 45 | 1983 – 1988 | 1983–1988 | Sedan, Universal, 5 qapı | Benzin | Tam, Ön | Mexaniki (MT) | 2144/136, 2144/182 | 2 |
| II Restaylinq (C3) | 46 | 1988 – 1991 | 1988–1991 | Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 2226/165 | 2 |

### 4000 (id 5821)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| B2 | 976 | 1980 – 1984 | 1980–1984 | Kupe, Sedan | Benzin | Tam, Ön | Mexaniki (MT) | 2144/100, 2226/115 | 2 |
| B2 Restaylinq | 10725 | 1986 – 1987 | 1986–1987 | Sedan | Benzin | Tam | Mexaniki (MT) | 2226/121 | 1 |

### 50 (id 5822)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (Typ 86) | 32 | 1974 – 1978 | 1974–1978 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1093/50 | 1 |

### 5000 (id 5823)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (C1) | 32 | 1978 – 1983 | 1978–1983 | Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1986/67, 2144/130 | 2 |
| II (C2) | 45 | 1984 – 1987 | 1984–1987 | Sedan | Benzin | Ön | Avtomat (AT) | 2144/140 | 1 |
| II Restaylinq (C2) | 46 | 1986 – 1988 | 1986–1988 | Sedan, Universal, 5 qapı | Benzin | Tam | Mexaniki (MT) | 2309/130 | 2 |

### 60 (id 5824)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1969 – 1973 | 1969–1973 | Sedan, Universal, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1496/54 | 2 |

### 75 (id 5825)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1969 – 1972 | 1969–1972 | Sedan, Universal, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1695/74 | 2 |

### 80 (id 11)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (F103) | 32 | 1966 – 1969 | 1966–1969 | Universal, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1695/79 | 1 |
| I (B1) | 32 | 1972 – 1978 | 1972–1978 | Kupe, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1296/55 | 2 |
| II (B2) | 45 | 1978 – 1986 | 1978–1986 | Kupe, Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1272/55, 1588/54, 1588/70 | 5 |
| III (B3) | 17 | 1986 – 1991 | 1986–1991 | Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1588/54, 1595/70 | 3 |
| IV (B4) | 18 | 1991 – 1996 | 1991–1996 | Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1595/101, 1896/74, 1896/75, 1896/90, 1984/90 | 5 |

### 90 (id 3459)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (B2) | 32 | 1984 – 1987 | 1984–1987 | Sedan | Benzin | Ön | Mexaniki (MT) | 1984/113 | 1 |
| II (B3) | 45 | 1987 – 1991 | 1987–1991 | Sedan | Benzin, Dizel | Ön | Mexaniki (MT) | 1588/80, 1994/115 | 2 |
| III (B4) | 17 | 1992 – 1995 | 1992–1995 | Sedan | Benzin | Ön | Mexaniki (MT) | 2771/174 | 1 |

### 920 (id 5826)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1938 – 1940 | 1938–1940 | Sedan | Benzin | Arxa | Mexaniki (MT) | 3281/75 | 1 |

### A1 (id 1812)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (8X/8T) | 32 | 2010 – 2015 | 2010–2015 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1197/86, 1598/90 | 6 |
| I Restaylinq (8X/8U/4G) | 44 | 2014 – 2018 | 2014–2018 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1422/90, 999/82 | 6 |
| II (GB/F3) | 45 | 2018 – i.z. | 2018–2026 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 999/94 | 1 |

### A2 (id 12)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (8Z) | 32 | 2000 – 2007 | 2000–2007 | Hetçbek, 5 qapı | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1191/61, 1390/75 | 3 |

### A3 (id 13)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (8L) | 32 | 1996 – 2000 | 1996–2000 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1595/101, 1896/90 | 6 |
| I Restaylinq (8L) | 44 | 2000 – 2003 | 2000–2003 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1595/101, 1896/90 | 6 |
| II (8P) | 45 | 2003 – 2005 | 2003–2005 | Hetçbek, 3 qapı | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1595/102, 1896/105 | 3 |
| II Restaylinq (8P) | 46 | 2004 – 2008 | 2004–2008 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1390/125, 1896/105 | 6 |
| II Restaylinq 2 (8P) | 449 | 2008 – 2013 | 2008–2013 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kabriolet | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1197/105, 1598/105, 1598/90, 1968/140 | 9 |
| III (8V) | 17 | 2012 – 2016 | 2012–2016 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kabriolet, Sedan | Benzin, Dizel, Plug-in Hibrid, Qaz | Ön | Avtomat (Robot), Mexaniki (MT) | 1197/105, 1390/122, 1395/110, 1395/125, 1395/204, 1598/105, 1598/110, 1968/150 | 15 |
| III Restaylinq (8V) | 281 | 2016 – 2020 | 2016–2020 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kabriolet, Sedan | Benzin, Dizel, Plug-in Hibrid, Qaz | Ön | Avtomat (Robot), Mexaniki (MT) | 1395/110, 1395/115, 1395/148, 1598/110, 1968/150, 999/115 | 15 |
| IV (8Y) | 18 | 2020 – i.z. | 2020–2026 | Hetçbek, 5 qapı, Sedan | Benzin, Dizel, Plug-in Hibrid, Qaz | Ön | Avtomat (Robot), Mexaniki (MT) | 1395/110, 1498/129, 1968/116, 1968/150, 999/110 | 8 |
| IV Restaylinq (8Y) | 232 | 2024 – i.z. | 2024–2026 | Hetçbek, 5 qapı, Sedan | Benzin, Dizel, Hibrid, Plug-in Hibrid | Ön | Avtomat (Robot), Mexaniki (MT) | 1498/116, 1498/204, 1498/272, 1968/116, 1968/150 | 8 |

### A4 (id 14)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (B5) | 32 | 1994 – 1996 | 1994–1996 | Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1595/101, 1896/75 | 6 |
| I Restaylinq (B5) | 44 | 1996 – 1998 | 1996–1998 | Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 1595/101, 1896/90 | 4 |
| I Restaylinq 2 (B5) | 241 | 1999 – 2000 | 1999–2000 | Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1595/101, 1896/75 | 6 |
| II (B6) | 45 | 2000 – 2006 | 2000–2006 | Kabriolet, Sedan, Universal, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (AT), Avtomat (Variator), Mexaniki (MT) | 1595/102, 1781/163, 1896/100, 1896/115, 1896/130, 2496/163, 2496/180 | 11 |
| III (B7) | 17 | 2004 – 2009 | 2004–2009 | Kabriolet, Sedan, Universal, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (AT), Avtomat (Variator), Mexaniki (MT) | 1595/102, 1781/163, 1896/115, 1968/140, 2698/180, 2967/204, 2967/233 | 12 |
| IV (B8) | 18 | 2007 – 2011 | 2007–2011 | Sedan, Universal, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (AT), Avtomat (Variator), Mexaniki (MT) | 1798/120, 1968/120, 1968/143, 1968/170, 2967/239 | 8 |
| IV Restaylinq (B8) | 232 | 2011 – 2015 | 2011–2015 | Sedan, Universal, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (Robot), Avtomat (Variator), Mexaniki (MT) | 1798/120, 1968/120, 1968/143, 1968/177 | 7 |
| V (B9) | 19 | 2015 – 2020 | 2015–2020 | Sedan, Universal, 5 qapı | Benzin, Dizel, Qaz | Tam, Ön | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 1395/150, 1968/122, 1984/170, 2967/231, 2967/272 | 10 |
| V Restaylinq (B9) | 234 | 2019 – i.z. | 2019–2026 | Sedan, Universal, 5 qapı | Benzin, Dizel, Qaz | Tam, Ön | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 1395/150, 1968/122, 1984/150, 1984/170, 2967/231 | 6 |

### A4 allroad (id 4414)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| V Restaylinq (B9) | 234 | 2019 – 2026 | 2019–2026 | Universal, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Avtomat (Robot) | 2000/190, 2000/204, 2000/245, 2000/265, 3000/231, 3000/286 | 6 |
| V (B9) | 19 | 2015 – 2020 | 2015–2020 | Universal, 5 qapı | Benzin, Dizel | Tam | Avtomat (Robot) | 2000/190, 2000/249, 2000/252, 3000/218 | 5 |
| IV Restaylinq (B8) | 232 | 2011 – 2015 | 2011–2015 | Universal, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 2000/150, 2000/177, 2000/190, 2000/211, 2000/225, 3000/245 | 12 |
| IV (B8) | 18 | 2007 – 2011 | 2007–2011 | Universal, 5 qapı | Benzin, Dizel | Tam | Avtomat (Robot), Mexaniki (MT) | 2000/170, 2000/211, 3000/239 | 4 |

### A5 (id 987)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (8T) | 32 | 2007 – 2011 | 2007–2011 | Kabriolet, Kupe, Liftbek | Benzin, Dizel | Tam, Ön | Avtomat (AT), Avtomat (Robot), Avtomat (Variator), Mexaniki (MT) | 1798/160, 1968/143, 1968/170, 1984/180, 2698/190, 2967/239, 2967/240 | 15 |
| I Restaylinq (8T) | 44 | 2011 – 2016 | 2011–2016 | Kabriolet, Kupe, Liftbek | Benzin, Dizel | Tam, Ön | Avtomat (Robot), Avtomat (Variator), Mexaniki (MT) | 1798/144, 1798/170, 1968/136, 1968/150, 1968/163, 1968/177, 2967/218 | 12 |
| II (F5/FY) | 45 | 2016 – 2020 | 2016–2020 | Kabriolet, Kupe, Liftbek | Benzin, Dizel | Tam, Ön | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 1968/150, 1984/190, 2967/272 | 9 |
| II Restaylinq (F5) | 46 | 2019 – 2025 | 2019–2025 | Kabriolet, Kupe, Liftbek | Benzin, Dizel, Qaz | Tam, Ön | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 1968/163, 1984/150, 1984/170, 1984/190, 2967/231, 2967/286 | 10 |
| III (B10) | 17 | 2024 – i.z. | 2024–2026 | Liftbek, Universal, 5 qapı | Benzin, Dizel, Plug-in Hibrid | Tam, Ön | Avtomat (Robot) | 1968/150, 1968/204, 1984/150, 1984/299 | 5 |

### A6 (id 15)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (C4) | 32 | 1994 – 1997 | 1994–1997 | Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1781/125, 1896/90 | 6 |
| II (C5) | 45 | 1997 – 2001 | 1997–2001 | Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Avtomat (Variator), Mexaniki (MT) | 1781/125, 1896/110, 2496/150 | 8 |
| II Restaylinq (C5) | 46 | 2001 – 2004 | 2001–2004 | Sedan, Universal, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (AT), Avtomat (Variator), Mexaniki (MT) | 1781/150, 1896/130, 2496/163, 2496/180 | 8 |
| III (C6/B7) | 17 | 2004 – 2008 | 2004–2008 | Sedan, Universal, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (AT), Avtomat (Variator), Mexaniki (MT) | 1968/140, 1984/170, 2496/180, 2698/163 | 8 |
| III Restaylinq (C6) | 281 | 2008 – 2010 | 2008–2010 | Sedan, Universal, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (AT), Avtomat (Variator), Mexaniki (MT) | 1968/136, 1984/170, 2698/190, 2700/190 | 8 |
| IV (C7) | 18 | 2010 – 2014 | 2010–2014 | Sedan, Universal, 5 qapı | Benzin, Dizel, Hibrid | Tam, Ön | Avtomat (AT), Avtomat (Robot), Avtomat (Variator), Mexaniki (MT) | 1968/136, 1968/190, 1984/180, 1984/208, 2967/313 | 11 |
| IV Restaylinq (C7) | 232 | 2014 – 2018 | 2014–2018 | Sedan, Universal, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 1798/190, 1968/150, 2967/320 | 8 |
| V (C8) | 19 | 2018 – 2023 | 2018–2023 | Sedan, Universal, 5 qapı | Benzin, Dizel, Plug-in Hibrid | Tam, Ön | Avtomat (AT), Avtomat (Robot) | 1968/163, 1984/190, 1984/245, 1984/299, 2967/231 | 8 |
| V Restaylinq (C8) | 234 | 2022 – i.z. | 2022–2026 | Sedan, Universal, 5 qapı | Benzin, Dizel, Plug-in Hibrid | Tam, Ön | Avtomat (AT), Avtomat (Robot) | 1968/163, 1984/190, 1984/265, 1984/299, 2967/286 | 7 |
| VI (C9) | 20 | 2025 – i.z. | 2025–2026 | Sedan, Universal, 5 qapı | Benzin, Dizel, Plug-in Hibrid | Tam, Ön | Avtomat (Robot) | 1968/204, 1984/195, 1984/204, 1984/299 | 5 |

### A6 allroad (id 18)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (C5) | 32 | 2000 – 2001 | 2000–2001 | Universal, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 2496/163, 2671/250 | 3 |
| I Restaylinq (C5) | 44 | 2001 – 2005 | 2001–2005 | Universal, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 2496/180, 2671/250 | 3 |
| II (C6/8P) | 45 | 2006 – 2008 | 2006–2008 | Universal, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT) | 2698/180, 2995/290 | 2 |
| II Restaylinq (C6) | 46 | 2008 – 2011 | 2008–2011 | Universal, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT) | 2698/190, 2995/290 | 2 |
| III (C7) | 17 | 2012 – 2014 | 2012–2014 | Universal, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Avtomat (Robot) | 2967/204, 2967/313, 2995/310 | 3 |
| III Restaylinq (C7) | 281 | 2014 – 2019 | 2014–2019 | Universal, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Avtomat (Robot) | 2967/218, 2967/320, 2995/333 | 3 |
| IV (C8) | 18 | 2019 – 2025 | 2019–2025 | Universal, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Avtomat (Robot) | 1968/204, 2967/231, 2995/340 | 3 |

### A6 e-tron (id 5828)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2023 – i.z. | 2023–2026 | Liftbek, Universal, 5 qapı | Elektro | Arxa | Avtomat (Reduktor) | -/286 | 2 |

### A7 (id 1081)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (4G) | 32 | 2010 – 2014 | 2010–2014 | Liftbek | Benzin, Dizel | Tam, Ön | Avtomat (AT), Avtomat (Robot), Avtomat (Variator) | 2773/204, 2967/204, 2967/245 | 4 |
| I Restaylinq (8X/8U/4G) | 44 | 2014 – 2018 | 2014–2018 | Liftbek | Benzin, Dizel | Tam, Ön | Avtomat (AT), Avtomat (Robot) | 1984/249, 2967/190, 2967/243 | 3 |
| II (4K) | 45 | 2018 – 2025 | 2018–2025 | Liftbek, Sedan | Benzin, Dizel, Plug-in Hibrid | Tam, Ön | Avtomat (AT), Avtomat (Robot) | 1968/204, 1984/190, 1984/204, 1984/367, 2967/231 | 5 |

### A8 (id 16)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (D2) | 32 | 1994 – 1999 | 1994–1999 | Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 2496/150, 2771/163 | 3 |
| I Restaylinq (D2) | 44 | 1999 – 2002 | 1999–2002 | Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 2496/150, 2771/163 | 3 |
| II (D3) | 45 | 2002 – 2005 | 2002–2005 | Sedan | Benzin, Dizel | Tam, Ön | Avtomat (AT), Avtomat (Variator) | 2967/233, 2976/220 | 2 |
| II Restaylinq (D3) | 46 | 2005 – 2007 | 2005–2007 | Sedan | Benzin, Dizel | Tam, Ön | Avtomat (AT), Avtomat (Variator) | 2967/233, 2976/220 | 2 |
| II Restaylinq 2 (D3) | 449 | 2007 – 2010 | 2007–2010 | Sedan | Benzin, Dizel | Tam, Ön | Avtomat (AT), Avtomat (Variator) | 2773/210, 2967/233 | 2 |
| III (D4) | 17 | 2009 – 2014 | 2009–2014 | Sedan | Benzin, Dizel, Hibrid | Tam, Ön | Avtomat (AT) | 1984/245, 2967/204, 2995/290 | 3 |
| III Restaylinq (D4) | 281 | 2013 – 2018 | 2013–2018 | Sedan | Benzin, Dizel, Hibrid | Tam, Ön | Avtomat (AT) | 1984/245, 2967/250, 2995/310 | 3 |
| IV (D5) | 18 | 2017 – 2021 | 2017–2021 | Sedan | Benzin, Dizel, Plug-in Hibrid | Tam | Avtomat (AT) | 2967/249, 2995/335, 2995/340 | 3 |
| IV Restaylinq (D5) | 232 | 2021 – i.z. | 2021–2026 | Sedan | Benzin, Dizel | Tam | Avtomat (AT) | 1984/265, 2967/286 | 2 |

### Cabriolet (id 5829)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| III (B4) | 17 | 1991 – 2000 | 1991–2000 | Kabriolet | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1781/125, 1896/90 | 3 |

### Coupe (id 5830)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (B2) | 32 | 1980 – 1984 | 1980–1984 | Kupe | Benzin | Ön | Mexaniki (MT) | 1595/75 | 1 |
| I Restaylinq (B2) | 44 | 1984 – 1988 | 1984–1988 | Kupe | Benzin | Ön | Mexaniki (MT) | 1781/88 | 1 |
| II (B3) | 45 | 1988 – 1991 | 1988–1991 | Kupe | Benzin | Ön | Mexaniki (MT) | 1781/112 | 1 |
| II Restaylinq (B3) | 46 | 1991 – 1996 | 1991–1996 | Kupe | Benzin | Ön | Mexaniki (MT) | 1984/115 | 1 |

### e-tron (id 4128)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (4M) | 32 | 2018 – 2023 | 2018–2023 | Offroader / SUV, 5 qapı | Elektro | Tam | Avtomat (Reduktor) | -/313 | 1 |

### e-tron GT (id 4129)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2020 – i.z. | 2020–2026 | Liftbek | Elektro | Tam | Avtomat (Reduktor) | -/634 | 1 |
| I Restaylinq | 44 | 2025 – i.z. | 2025–2026 | Sedan | Elektro | Tam | Avtomat (Reduktor) | -/585 | 1 |

### e-tron S (id 4130)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2020 – i.z. | 2020–2026 | Offroader / SUV, 5 qapı | Elektro | Tam | Avtomat (Reduktor) | -/496 | 1 |

### e-tron S Sportback (id 4132)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2020 – 2026 | 2020–2026 | SUV Kupe | Elektro | Tam | Avtomat (Reduktor) | -/496 | 1 |

### e-tron Sportback (id 4131)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2019 – 2026 | 2019–2026 | SUV Kupe | Elektro | Tam | Avtomat (Reduktor) | -/313, -/402 | 2 |

### E5 (id 8729)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2025 – i.z. | 2025–2026 | Universal, 5 qapı | Elektro | Arxa | Avtomat (Reduktor) | -/229 | 1 |

### Fox (id 5831)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1974 – 1979 | 1974–1979 | Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1588/79 | 2 |

### Front (id 5832)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (UW 220) | 32 | 1933 – 1934 | 1933–1934 | Kabriolet, Limuzin | Benzin | Ön | Mexaniki (MT) | 1950/39 | 2 |
| II (UW 225) | 45 | 1935 – 1938 | 1935–1938 | Kabriolet, Rodster | Benzin | Ön | Mexaniki (MT) | 1950/49 | 2 |

### NSU RO 80 (id 5833)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1967 – 1977 | 1967–1977 | Sedan | Benzin | Ön | Mexaniki (MT) | 999/115 | 1 |

### Q2 (id 3212)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2016 – 2020 | 2016–2020 | Offroader / SUV, 5 qapı | Benzin, Dizel, Elektro | Ön | Avtomat (Reduktor), Avtomat (Robot), Mexaniki (MT) | -/134, 1598/116, 999/116 | 4 |
| I Restaylinq | 44 | 2020 – i.z. | 2020–2026 | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1598/116, 999/110 | 3 |

### Q2 e-tron (id 4244)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (F3) | 32 | 2019 – i.z. | 2019–2026 | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | -/134 | 1 |

### Q3 (id 1385)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (8U) | 32 | 2011 – 2014 | 2011–2014 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (Robot), Mexaniki (MT) | 1395/150, 1968/140, 1968/177 | 3 |
| I Restaylinq (8X/8U/4G) | 44 | 2014 – 2018 | 2014–2018 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (Robot), Mexaniki (MT) | 1395/150, 1968/120, 1968/150 | 3 |
| II (GB/F3) | 45 | 2018 – i.z. | 2018–2026 | Offroader / SUV, 5 qapı | Benzin, Dizel, Plug-in Hibrid | Tam, Ön | Avtomat (Robot), Mexaniki (MT) | 1395/245, 1498/150, 1968/150 | 4 |
| III (FJ) | 17 | 2025 – i.z. | 2025–2026 | Offroader / SUV, 5 qapı | Benzin, Dizel, Plug-in Hibrid | Ön | Avtomat (Robot) | 1498/150, 1498/272, 1968/150 | 3 |

### Q3 Sportback (id 4136)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (F3) | 32 | 2019 – i.z. | 2019–2026 | SUV Kupe | Benzin, Dizel, Plug-in Hibrid | Tam, Ön | Avtomat (Robot), Mexaniki (MT) | 1498/150, 1498/245, 1968/150 | 4 |
| II (FJ) | 45 | 2025 – i.z. | 2025–2026 | Offroader / SUV, 3 qapı | Benzin, Dizel | Ön | Avtomat (Robot) | 1498/150, 1968/150 | 2 |

### Q4 e-tron (id 4133)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2021 – i.z. | 2021–2026 | Offroader / SUV, 5 qapı | Elektro | Arxa | Avtomat (Reduktor) | -/170 | 1 |

### Q4 Sportback e-tron (id 5834)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2021 – i.z. | 2021–2026 | SUV Kupe | Elektro | Arxa | Avtomat (Reduktor) | -/170 | 1 |

### Q5 (id 846)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (8R) | 32 | 2008 – 2012 | 2008–2012 | Offroader / SUV, 5 qapı | Benzin, Dizel, Hibrid | Tam, Ön | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 1968/143, 1984/180, 1984/211, 2967/239 | 4 |
| I Restaylinq (8R) | 44 | 2012 – 2017 | 2012–2017 | Offroader / SUV, 5 qapı | Benzin, Dizel, Hibrid | Tam, Ön | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 1968/150, 1968/163, 1984/180, 1984/245 | 4 |
| II (F5/FY) | 45 | 2016 – 2020 | 2016–2020 | Offroader / SUV, 5 qapı | Benzin, Dizel, Hibrid, Plug-in Hibrid | Tam, Ön | Avtomat (AT), Avtomat (Robot) | 1968/150, 1984/245, 1984/249, 1984/299, 2967/231 | 5 |
| II Restaylinq (FY) | 46 | 2020 – i.z. | 2020–2026 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (AT), Avtomat (Robot) | 1968/163, 1984/265, 2967/286 | 3 |
| III (B10) | 17 | 2024 – i.z. | 2024–2026 | Offroader / SUV, 5 qapı | Benzin, Dizel, Plug-in Hibrid | Tam, Ön | Avtomat (Robot) | 1984/204, 1984/299, 1986/204 | 3 |

### Q5 e-tron (id 5033)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2021 – 2026 | 2021–2026 | Offroader / SUV, 5 qapı | Elektro | Arxa, Tam | Avtomat (Reduktor) | -/204, -/306 | 2 |

### Q5 Sportback (id 4135)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2020 – i.z. | 2020–2026 | SUV Kupe | Benzin, Dizel, Plug-in Hibrid | Tam | Avtomat (AT), Avtomat (Robot) | 1968/163, 1984/204, 1984/299, 2967/286 | 4 |
| II | 45 | 2024 – i.z. | 2024–2026 | SUV Kupe | Benzin, Dizel | Tam | Avtomat (Robot) | 1968/204, 1984/204 | 2 |

### Q6 (id 4644)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2022 – i.z. | 2022–2026 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (Robot) | 1984/231 | 1 |
| I Restaylinq | 44 | 2026 – i.z. | 2026–2026 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (Robot) | 2492/299 | 1 |

### Q6 e-tron (id 7978)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2024 – i.z. | 2024–2026 | Offroader / SUV, 5 qapı | Elektro | Arxa | Avtomat (Reduktor) | -/252 | 1 |

### Q7 (id 460)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (4L) | 32 | 2005 – 2009 | 2005–2009 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 2967/211, 3597/280 | 2 |
| I Restaylinq (4L) | 44 | 2009 – 2015 | 2009–2015 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT) | 2967/204, 2967/333 | 2 |
| II (4M) | 45 | 2015 – 2019 | 2015–2019 | Offroader / SUV, 5 qapı | Benzin, Dizel, Dizel-Hibrid | Tam | Avtomat (AT) | 1984/252, 2967/249, 2967/374 | 3 |
| II Restaylinq (4M) | 46 | 2019 – 2024 | 2019–2024 | Offroader / SUV, 5 qapı | Benzin, Dizel, Hibrid, Plug-in Hibrid | Tam | Avtomat (AT) | 1984/252, 2967/231, 2995/335, 2995/381 | 4 |
| II Restaylinq 2 (4M) | 449 | 2024 – i.z. | 2024–2026 | Offroader / SUV, 5 qapı | Benzin, Dizel, Plug-in Hibrid | Tam | Avtomat (AT) | 1984/245, 2967/231, 2995/394 | 3 |

### Q8 (id 3454)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (4M) | 32 | 2018 – 2023 | 2018–2023 | SUV Kupe | Benzin, Dizel, Plug-in Hibrid | Tam | Avtomat (AT) | 1984/245, 2967/231, 2995/335 | 3 |
| I Restaylinq (4M) | 44 | 2023 – i.z. | 2023–2026 | SUV Kupe | Benzin, Dizel, Plug-in Hibrid | Tam | Avtomat (AT) | 2967/231, 2995/340, 2995/394 | 3 |

### Q8 Sportback e-tron (id 4821)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2022 – 2026 | 2022–2026 | Offroader / SUV, 5 qapı | Elektro | Tam | Avtomat (Reduktor) | -/340, -/408 | 2 |

### Quattro (id 5835)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1980 – 1985 | 1980–1985 | Kupe | Benzin | Tam | Mexaniki (MT) | 2144/200 | 1 |
| I Restaylinq | 44 | 1985 – 1991 | 1985–1991 | Kupe | Benzin | Tam | Mexaniki (MT) | 2144/200 | 1 |

### R8 (id 992)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2007 – 2012 | 2007–2012 | Kupe, Rodster | Benzin | Tam | Mexaniki (MT) | 4163/420, 4163/430 | 2 |
| I Restaylinq | 44 | 2012 – 2015 | 2012–2015 | Kupe, Rodster | Benzin | Tam | Mexaniki (MT) | 4163/430 | 2 |
| II (4S) | 45 | 2015 – 2018 | 2015–2018 | Kupe, Rodster | Benzin | Arxa | Avtomat (Robot) | 5204/540 | 2 |
| II Restaylinq (4S) | 46 | 2019 – 2023 | 2019–2023 | Kupe, Rodster | Benzin | Arxa | Avtomat (Robot) | 5204/539 | 2 |

### R8 LMP (id 7954)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2000 – 2005 | 2000–2005 | Rodster | Benzin | Arxa | Avtomat (Robot) | 3600/520 | 1 |

### RS e-tron GT (id 4134)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2020 – 2026 | 2020–2026 | Liftbek | Elektro | Tam | Avtomat (Reduktor) | -/637, -/857, -/925 | 3 |

### RS Q3 (id 2944)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (8U) | 32 | 2013 – 2015 | 2013–2015 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (Robot) | 2480/310 | 1 |
| I Restaylinq (8U) | 44 | 2015 – 2018 | 2015–2018 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (Robot) | 2480/340 | 1 |
| II (F3/4K) | 45 | 2019 – i.z. | 2019–2026 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (Robot) | 2480/400 | 1 |

### RS Q3 Sportback (id 4138)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (F3) | 32 | 2019 – 2026 | 2019–2026 | SUV Kupe | Benzin | Tam | Avtomat (Robot) | 2500/400 | 1 |

### RS Q8 (id 5836)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2019 – 2024 | 2019–2024 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 3996/600 | 1 |
| I Restaylinq | 44 | 2024 – i.z. | 2024–2026 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 3996/600 | 1 |

### RS Q8 Performance (id 9026)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I Restaylinq | 44 | 2024 – 2026 | 2024–2026 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 4000/640 | 1 |

### RS2 (id 5837)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1993 – 1995 | 1993–1995 | Universal, 5 qapı | Benzin | Tam | Mexaniki (MT) | 2226/315 | 1 |

### RS3 (id 3409)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (8P) | 32 | 2011 – 2012 | 2011–2012 | Hetçbek, 5 qapı | Benzin | Tam | Avtomat (Robot) | 2480/340 | 1 |
| II (8V) | 45 | 2015 – 2016 | 2015–2016 | Hetçbek, 5 qapı | Benzin | Tam | Avtomat (Robot) | 2480/367 | 1 |
| II Restaylinq (8V) | 46 | 2017 – 2021 | 2017–2021 | Hetçbek, 5 qapı, Sedan | Benzin | Tam | Avtomat (Robot) | 2480/400 | 2 |
| III | 17 | 2021 – 2024 | 2021–2024 | Hetçbek, 5 qapı, Sedan | Benzin | Tam | Avtomat (Robot) | 2480/400 | 2 |
| III Restaylinq (8Y) | 281 | 2024 – i.z. | 2024–2026 | Sedan | Benzin | Tam | Avtomat (Robot) | 2480/400 | 1 |

### RS4 (id 22)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (B5) | 32 | 1999 – 2001 | 1999–2001 | Universal, 5 qapı | Benzin | Tam | Mexaniki (MT) | 2671/380 | 1 |
| II (B7) | 45 | 2005 – 2009 | 2005–2009 | Kabriolet, Sedan, Universal, 5 qapı | Benzin | Tam | Mexaniki (MT) | 4163/420, 4165/420 | 3 |
| III (B8) | 17 | 2012 – 2015 | 2012–2015 | Universal, 5 qapı | Benzin | Tam | Avtomat (Robot) | 4163/450 | 1 |
| IV (B9) | 18 | 2017 – 2019 | 2017–2019 | Universal, 5 qapı | Benzin | Tam | Avtomat (AT) | 2894/450 | 1 |
| IV Restaylinq (B9) | 232 | 2019 – i.z. | 2019–2026 | Universal, 5 qapı | Benzin | Tam | Avtomat (AT) | 2894/450 | 1 |

### RS5 (id 5838)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (8X/8T) | 32 | 2010 – 2015 | 2010–2015 | Kabriolet, Kupe | Benzin | Tam | Avtomat (Robot) | 4163/450 | 2 |
| I Restaylinq (8T) | 44 | 2011 – 2015 | 2011–2015 | Kabriolet, Kupe | Benzin | Tam | Avtomat (Robot) | 4163/450 | 2 |
| II (F5) | 45 | 2017 – 2019 | 2017–2019 | Kupe, Liftbek | Benzin | Tam | Avtomat (AT) | 2894/450 | 2 |
| II Restaylinq (F5) | 46 | 2019 – i.z. | 2019–2026 | Kupe, Liftbek | Benzin | Tam | Avtomat (AT) | 2894/450 | 2 |

### RS6 (id 1212)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (C5) | 32 | 2002 – 2006 | 2002–2006 | Sedan, Universal, 5 qapı | Benzin | Tam | Avtomat (AT) | 4172/450 | 2 |
| II (C6) | 45 | 2007 – 2012 | 2007–2012 | Sedan, Universal, 5 qapı | Benzin | Tam | Avtomat (AT) | 4991/580 | 2 |
| III Restaylinq (C7) | 281 | 2014 – 2018 | 2014–2018 | Universal, 5 qapı | Benzin | Tam | Avtomat (AT) | 3993/560 | 1 |
| IV (C8) | 18 | 2019 – i.z. | 2019–2026 | Universal, 5 qapı | Benzin | Tam | Avtomat (AT) | 3996/600 | 1 |

### RS7 (id 2429)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2013 – 2014 | 2013–2014 | Liftbek | Benzin | Tam | Avtomat (AT) | 3993/560 | 1 |

### S e-tron GT (id 8118)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2024 – i.z. | 2024–2026 | Sedan | Elektro | Tam | Avtomat (Reduktor) | -/680 | 1 |

### S1 (id 5839)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2014 – 2018 | 2014–2018 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Tam | Mexaniki (MT) | 1984/231 | 2 |

### S2 (id 5840)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1990 – 1995 | 1990–1995 | Hetçbek, 3 qapı, Sedan, Universal, 5 qapı | Benzin | Tam | Mexaniki (MT) | 2226/220, 2226/230 | 3 |

### S3 (id 5841)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (8L) | 32 | 1999 – 2003 | 1999–2003 | Hetçbek, 3 qapı | Benzin | Tam | Mexaniki (MT) | 1781/210 | 1 |
| II (C6/8P) | 45 | 2006 – 2008 | 2006–2008 | Hetçbek, 3 qapı | Benzin | Tam | Mexaniki (MT) | 1984/265 | 1 |
| II Restaylinq (8P) | 46 | 2008 – 2012 | 2008–2012 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Tam | Mexaniki (MT) | 1984/256 | 2 |
| III (8V) | 17 | 2013 – 2016 | 2013–2016 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kabriolet, Sedan | Benzin | Tam | Avtomat (Robot), Mexaniki (MT) | 1984/300 | 4 |
| IV (8Y) | 18 | 2020 – 2025 | 2020–2025 | Hetçbek, 5 qapı, Sedan | Benzin | Tam | Avtomat (Robot) | 1984/290 | 2 |

### S4 (id 19)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (B5) | 32 | 1997 – 2001 | 1997–2001 | Sedan, Universal, 5 qapı | Benzin | Tam | Mexaniki (MT) | 2671/265 | 2 |
| II (B6) | 45 | 2002 – 2004 | 2002–2004 | Kabriolet, Sedan, Universal, 5 qapı | Benzin | Tam | Mexaniki (MT) | 4163/344 | 3 |
| III (C6/B7) | 17 | 2004 – 2008 | 2004–2008 | Kabriolet | Benzin | Tam | Mexaniki (MT) | 4163/344 | 1 |
| IV (B8) | 18 | 2008 – 2011 | 2008–2011 | Sedan, Universal, 5 qapı | Benzin | Tam | Mexaniki (MT) | 2995/333 | 2 |
| V (B9) | 19 | 2016 – 2019 | 2016–2019 | Sedan, Universal, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT) | 2967/347, 2995/354 | 4 |

### S5 (id 1075)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I Restaylinq (8T) | 44 | 2011 – 2017 | 2011–2017 | Kabriolet, Kupe, Liftbek | Benzin | Tam | Avtomat (Robot) | 2995/333 | 3 |
| II (B9) | 45 | 2016 – 2019 | 2016–2019 | Kabriolet, Kupe, Liftbek | Benzin, Dizel | Tam | Avtomat (AT) | 2967/347, 2995/354 | 5 |

### S6 (id 20)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II (C5) | 45 | 1999 – 2004 | 1999–2004 | Sedan, Universal, 5 qapı | Benzin | Tam | Mexaniki (MT) | 4172/340 | 2 |
| III (C6) | 17 | 2006 – 2008 | 2006–2008 | Sedan, Universal, 5 qapı | Benzin | Tam | Avtomat (AT) | 5204/435 | 2 |
| III Restaylinq (C6) | 281 | 2008 – 2011 | 2008–2011 | Sedan, Universal, 5 qapı | Benzin | Tam | Avtomat (AT) | 5204/435 | 2 |
| IV (C7) | 18 | 2012 – 2014 | 2012–2014 | Sedan, Universal, 5 qapı | Benzin | Tam | Avtomat (Robot) | 3993/420 | 2 |
| V (C8) | 19 | 2019 – i.z. | 2019–2026 | Sedan, Universal, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT) | 2967/349, 2984/450 | 3 |

### S6 e-tron (id 8265)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2024 – i.z. | 2024–2026 | Liftbek | Elektro | Tam | Avtomat (Reduktor) | -/503 | 1 |

### S7 (id 2452)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (4G) | 32 | 2012 – 2014 | 2012–2014 | Liftbek | Benzin | Tam | Avtomat (Robot) | 3993/420 | 1 |
| II (F3/4K) | 45 | 2019 – i.z. | 2019–2026 | Liftbek | Benzin, Dizel | Tam | Avtomat (AT) | 2967/349, 2984/450 | 2 |

### S8 (id 21)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (D2) | 32 | 1996 – 1999 | 1996–1999 | Sedan | Benzin | Tam | Mexaniki (MT) | 4172/340 | 1 |
| II (D3) | 45 | 2006 – 2007 | 2006–2007 | Sedan | Benzin | Tam | Avtomat (AT) | 5204/450 | 1 |
| II Restaylinq (D3) | 46 | 2007 – 2011 | 2007–2011 | Sedan | Benzin | Tam | Avtomat (AT) | 5204/450 | 1 |
| III (D4) | 17 | 2012 – 2013 | 2012–2013 | Sedan | Benzin | Tam | Avtomat (AT) | 3993/520 | 1 |
| III Restaylinq (D4) | 281 | 2013 – 2017 | 2013–2017 | Sedan | Benzin | Tam | Avtomat (AT) | 3993/520 | 1 |
| IV (D5) | 18 | 2019 – 2021 | 2019–2021 | Sedan | Benzin | Tam | Avtomat (AT) | 3996/571 | 1 |

### Sport Quattro (id 5845)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1984 – 1986 | 1984–1986 | Hetçbek, 3 qapı | Benzin | Tam | Mexaniki (MT) | 2133/306 | 1 |

### SQ2 (id 5842)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2018 – 2020 | 2018–2020 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (Robot) | 1984/300 | 1 |

### SQ5 (id 2945)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (8R) | 32 | 2013 – 2017 | 2013–2017 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT) | 2967/313, 2995/354 | 2 |
| II (FY) | 45 | 2017 – 2020 | 2017–2020 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT) | 2967/347, 2995/354 | 2 |

### SQ5 Sportback (id 4137)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II | 45 | 2024 – i.z. | 2024–2026 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (Robot) | 2995/367 | 1 |

### SQ6 e-tron (id 8730)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2024 – 2026 | 2024–2026 | Offroader / SUV, 5 qapı | Elektro | Tam | Avtomat (Reduktor) | -/490 | 1 |

### SQ6 Sportback e-tron (id 8731)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2024 – 2026 | 2024–2026 | Offroader / SUV, 5 qapı | Elektro | Tam | Avtomat (Reduktor) | -/489 | 1 |

### SQ7 (id 5843)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (4M) | 32 | 2016 – 2018 | 2016–2018 | Offroader / SUV, 5 qapı | Dizel | Tam | Avtomat (AT) | 3956/435 | 1 |
| I Restaylinq (4M) | 44 | 2019 – 2024 | 2019–2024 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT) | 3956/422, 3996/507 | 2 |
| I Restaylinq 2 (4M) | 241 | 2024 – i.z. | 2024–2026 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 3996/507 | 1 |

### SQ8 (id 5844)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (4M) | 32 | 2019 – 2023 | 2019–2023 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT) | 3956/422, 3996/507 | 2 |
| II | 45 | 2023 – i.z. | 2023–2026 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 3996/507 | 1 |

### SQ8 e-tron (id 4822)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2022 – 2026 | 2022–2026 | Offroader / SUV, 5 qapı | Elektro | Tam | Avtomat (Reduktor) | -/503 | 1 |

### SQ8 Sportback e-tron (id 4823)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2022 – 2026 | 2022–2026 | Offroader / SUV, 5 qapı | Elektro | Tam | Avtomat (Reduktor) | -/503 | 1 |

### Super 90 (id 5846)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (F103) | 32 | 1966 – 1971 | 1966–1971 | Sedan | Benzin | Ön | Mexaniki (MT) | 1761/89 | 1 |
| I Restaylinq (F103) | 44 | 1971 – 1972 | 1971–1972 | Sedan | Benzin | Ön | Mexaniki (MT) | 1761/89 | 1 |

### TT (id 17)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (8N) | 32 | 1998 – 2003 | 1998–2003 | Kabriolet, Kupe | Benzin | Ön | Mexaniki (MT) | 1781/150 | 2 |
| I Restaylinq (8N) | 44 | 2003 – 2006 | 2003–2006 | Kabriolet, Kupe | Benzin | Ön | Mexaniki (MT) | 1781/150 | 2 |
| II (8J) | 45 | 2006 – 2010 | 2006–2010 | Kupe, Rodster | Benzin, Dizel | Tam, Ön | Avtomat (Robot), Mexaniki (MT) | 1798/160, 1968/170 | 6 |
| II Restaylinq (8J) | 46 | 2010 – 2014 | 2010–2014 | Kupe, Rodster | Benzin, Dizel | Tam, Ön | Avtomat (Robot), Mexaniki (MT) | 1798/160, 1968/170 | 6 |
| III (8S) | 17 | 2014 – 2018 | 2014–2018 | Kupe, Rodster | Benzin, Dizel | Ön | Mexaniki (MT) | 1798/180, 1968/184 | 4 |
| III Restaylinq (8S) | 281 | 2018 – i.z. | 2018–2026 | Kupe, Rodster | Benzin | Ön | Avtomat (Robot) | 1984/197 | 2 |

### TT RS (id 2946)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II (8J) | 45 | 2009 – 2014 | 2009–2014 | Kupe, Rodster | Benzin | Tam | Mexaniki (MT) | 2480/340 | 2 |
| III (8S) | 17 | 2016 – 2018 | 2016–2018 | Kupe, Rodster | Benzin | Tam | Avtomat (Robot) | 2480/400 | 2 |
| III Restaylinq (8S) | 281 | 2019 – 2023 | 2019–2023 | Kupe, Rodster | Benzin | Tam | Avtomat (Robot) | 2480/400 | 2 |

### TTS (id 2376)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II (8J) | 45 | 2007 – 2010 | 2007–2010 | Kupe, Rodster | Benzin | Tam | Mexaniki (MT) | 1984/272 | 2 |

### Type A (id 5847)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (10/22 PS) | 32 | 1910 – 1912 | 1910–1912 | Kabriolet | Benzin | Arxa | Mexaniki (MT) | 2612/22 | 1 |

### Type B (id 5848)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (10/28 PS) | 32 | 1910 – 1914 | 1910–1914 | Kabriolet | Benzin | Arxa | Mexaniki (MT) | 2612/28 | 1 |

### Type C (id 5849)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (14/35 PS) | 32 | 1912 – 1921 | 1912–1921 | Kabriolet | Benzin | Arxa | Mexaniki (MT) | 3564/35 | 1 |

### Type E (id 5850)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (22/55 PS) | 32 | 1913 – 1924 | 1913–1924 | Limuzin | Benzin | Arxa | Mexaniki (MT) | 5720/54 | 1 |

### Type K (id 5851)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (14/50 PS) | 32 | 1921 – 1926 | 1921–1926 | Fayton | Benzin | Arxa | Mexaniki (MT) | 3563/49 | 1 |

### Type M (id 5852)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (18/70 PS) | 32 | 1925 – 1928 | 1925–1928 | Limuzin | Benzin | Arxa | Mexaniki (MT) | 4655/69 | 1 |

### Type P (id 5853)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (5/30 PS) | 32 | 1931 – 1932 | 1931–1932 | Limuzin | Benzin | Arxa | Mexaniki (MT) | 1122/30 | 1 |

### Type R (id 5854)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1927 – 1929 | 1927–1929 | Kabriolet, Universal, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 4872/100 | 2 |

### Type SS (id 5855)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (Zwickau) | 32 | 1929 – 1932 | 1929–1932 | Kabriolet, Limuzin | Benzin | Arxa | Mexaniki (MT) | 5130/99 | 2 |

### Type T (id 5856)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (15/75 PS) | 32 | 1931 – 1932 | 1931–1932 | Limuzin | Benzin | Arxa | Mexaniki (MT) | 3800/74 | 1 |

### V8 (id 3471)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1988 – 1994 | 1988–1994 | Sedan | Benzin | Tam | Mexaniki (MT) | 3597/245 | 1 |

## Tarixçə

Bax: [AGENT-LOG.md](AGENT-LOG.md).
