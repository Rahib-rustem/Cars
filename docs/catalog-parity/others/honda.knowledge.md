# Honda (make id 12) — bilik faylı

_Sahib: `catalog-make-others`. Yenilənib 2026-10-19. Mənbə: shard `vehicle-generations/12.json` (son import 2026-07-12), `vehicle-catalog.json`, DB (`vehicle_*`), localhost API. Mənbə saytına bu sessiya sorğu göndərilməyib._

## Xülasə

- Mənbədə elan sayı (adCount): **300**; bizim elanlar: **1**
- Kataloq modelləri: **106**; nəsil datası olan: **105** (örtük 98%, səviyyə ok)
- Nəsil: 379, modifikasiya: 484
- Uyğunluq (mərkəzi yoxlayıcı): yoxlanmayıb (mərkəzi yoxlayıcı növbəsində)

## Xüsusiyyətlər, məlum problemlər, qərarlar

- Son import Honda shard-ına toxunmayıb.
- B1: Elysion gen id 32 (`I` 2004–2006 və `I (China Market)` 2012–2015), HR-V gen id 17 (`III` 2021– və `III (China)` 2022–). DB ikinci nəsilləri atıb; saytda `Elysion I` 2012–2015 illərini vermir, modifikasiyalar qarışır (Repro: `/api/vehicle/makes/12/models/5901/profile?year=2004&generationId=32` → 2 modifikasiya, JSON-da 1).
- Acty (5883): JSON-da 7 nəsil (Mikrovan/Furqon) var, DB-də heç biri yoxdur → saytda Acty üçün il yoxdur.
- Bizim elan #131 Prologue 2024 Elektro — uyğundur.

## Picker: kurasiya olunmuş populyar sıra və qruplar

1. **Accord** (model id 92)
2. **Insight** (model id 2987)
3. **Civic** (model id 93)
4. **CR-V** (model id 95)

## Son importun (işçi ağac vs HEAD) dəyişiklikləri

- şəkil URL-ləri media miqrasiyası ilə yerli açarlara keçirildi (2 nəsil)

## Sayt (DB) ilə JSON fərqi — B2 (sayt DB-dən oxuyur, backfill yalnız insert edir)

- Təsirlənən modellər (3): Acty, Elysion, HR-V
- Yalnız JSON-da olan modellər (saytda nəsil yoxdur): Acty (5883)
- Yalnız JSON-da olan nəsillər: Elysion / I (China Market) 2012 – 2015; HR-V / III (China) 2022 – i.z.
- Yalnız DB-də olan nəsillər: —
- İl fərqi: —
- Modifikasiya: JSON-da olub saytda olmayan 0, saytda olub JSON-da olmayan 2

## B7 — illəri boş olan nəsillər (bu sessiya JSON-da dolduruldu; DB-də hələ boşdur → saytda hər ildə görünür)

- Clarity (4370) / II (gen 45): `2016 – 2021` → yearFrom/yearTo (2016,2021)
- e:NS2 (8235) / I (gen 32): `2024 – 2026` → yearFrom/yearTo (2024,2026)

## B6 — heç bir nəslin örtmədiyi illər (model daxilində)

Çoxu real istehsal fasiləsidir; qrup (seriya) modellərində qrup profili boşluğu örtə bilər. Mənbə ilə canlı yoxlanmalıdır.

- Avancier (`12:5887`): 2004–2015 (12 il)
- City (`12:662`): 1995,2018 (2 il)
- Civic Type R (`12:5896`): 2013–2014 (2 il)
- Crossroad (`12:5898`): 1999–2006 (8 il)
- FCX Clarity (`12:5903`): 2015 (1 il)
- HR-V (`12:347`): 2007–2014 (8 il)
- Insight (`12:2987`): 2007–2008,2015–2017 (5 il)
- Inspire (`12:5910`): 1996–1997,2013–2017 (7 il)
- Integra (`12:5911`): 2007–2020 (14 il)
- Jazz (`12:94`): 1987–2000 (14 il)
- Legend (`12:96`): 2013–2014 (2 il)
- Life (`12:5915`): 2015–2019 (5 il)
- Mobilio (`12:5917`): 2009–2012 (4 il)
- NSX (`12:5925`): 2006–2016 (11 il)
- Odyssey (North America) (`12:5926`): 2002–2003 (2 il)
- Passport (`12:915`): 2003–2018 (16 il)
- Prelude (`12:98`): 2002–2024 (23 il)
- Ridgeline (`12:1430`): 2015 (1 il)
- Shuttle (`12:646`): 2001–2014 (14 il)

## Modellər

| Model | ID | Qrup | Bizim elan | Nəsil | İllər | B1 təkrar id |
|---|---|---|---|---|---|---|
| 1300 | 5881 |  |  | 1 | 1970–1972 |  |
| 145 | 5882 |  |  | 1 | 1972–1974 |  |
| Accord | 92 |  |  | 20 | 1976–2026 |  |
| Airwave | 5884 |  |  | 2 | 2005–2010 |  |
| Ascot | 5885 |  |  | 4 | 1989–1997 |  |
| Ascot Innova | 5886 |  |  | 1 | 1992–1996 |  |
| Avancier | 5887 |  |  | 4 | 1999–2026 |  |
| Ballade | 5888 |  |  | 3 | 1980–1987 |  |
| Beat | 5889 |  |  | 1 | 1991–1996 |  |
| Breeze | 5890 |  |  | 1 | 2019–2023 |  |
| Brio | 5891 |  |  | 1 | 2011–2018 |  |
| Capa | 5893 |  |  | 1 | 1998–2002 |  |
| City | 662 |  |  | 11 | 1981–2026 |  |
| Civic | 93 |  |  | 18 | 1972–2026 |  |
| Civic Ferio | 5894 |  |  | 5 | 1991–2006 |  |
| Civic Shuttle | 5895 |  |  | 2 | 1983–1997 |  |
| Civic Type R | 5896 |  |  | 13 | 1997–2026 |  |
| Clarity | 4370 |  |  | 1 | 2016–2021 |  |
| Concerto | 1481 |  |  | 2 | 1988–1992 |  |
| CR-V | 95 |  |  | 11 | 1995–2026 |  |
| CR-X | 5892 |  |  | 4 | 1983–1998 |  |
| CR-Z | 3742 |  |  | 3 | 2010–2017 |  |
| Crider | 5897 |  |  | 4 | 2013–2026 |  |
| Crossroad | 5898 |  |  | 3 | 1993–2010 |  |
| Crosstour | 1002 |  |  | 2 | 2009–2015 |  |
| Domani | 5899 |  |  | 3 | 1992–2000 |  |
| e | 4648 |  |  | 1 | 2020–2026 |  |
| e:NP1 | 4647 |  |  | 1 | 2022–2026 |  |
| e:NP2 | 8242 |  |  | 1 | 2024–2026 |  |
| e:NS1 | 4572 |  |  | 1 | 2021–2026 |  |
| e:NS2 | 8235 |  |  | 1 | 2024–2026 |  |
| Edix | 5900 |  |  | 2 | 2004–2009 |  |
| Element | 879 |  |  | 3 | 2002–2011 |  |
| Elevate | 8065 |  |  | 1 | 2023–2026 |  |
| Elysion | 5901 |  |  | 7 | 2004–2026 | 32 |
| Envix | 5902 |  |  | 2 | 2019–2026 |  |
| FCX Clarity | 5903 |  |  | 2 | 2008–2021 |  |
| Fit | 2128 |  |  | 11 | 2001–2026 |  |
| Fit Aria | 5905 |  |  | 2 | 2002–2009 |  |
| Fit Shuttle | 5906 |  |  | 2 | 2011–2015 |  |
| FR-V | 5904 |  |  | 1 | 2004–2009 |  |
| Freed | 5907 |  |  | 6 | 2008–2026 |  |
| Grace | 5908 |  |  | 2 | 2014–2020 |  |
| Horizon | 5909 |  |  | 1 | 1994–1999 |  |
| HR-V | 347 |  |  | 6 | 1998–2026 | 17 |
| Insight | 2987 |  |  | 4 | 1999–2022 |  |
| Inspire | 5910 |  |  | 11 | 1989–2026 |  |
| Integra | 5911 |  |  | 10 | 1985–2026 |  |
| Integra SJ | 5912 |  |  | 1 | 1996–2001 |  |
| Jade | 5913 |  |  | 2 | 2013–2020 |  |
| Jazz | 94 |  |  | 7 | 1983–2020 |  |
| Lagreat | 5914 |  |  | 1 | 1998–2005 |  |
| Legend | 96 |  |  | 9 | 1985–2021 |  |
| Life | 5915 |  |  | 8 | 1997–2026 |  |
| Logo | 1077 |  |  | 3 | 1996–2001 |  |
| M-NV | 4447 |  |  | 1 | 2021–2026 |  |
| MDX | 5916 |  |  | 1 | 2003–2006 |  |
| Mobilio | 5917 |  |  | 3 | 2001–2026 |  |
| Mobilio Spike | 5918 |  |  | 3 | 2002–2008 |  |
| MR-V | 589 |  |  | DATA YOXDUR |  |  |
| N-BOX | 5919 |  |  | 5 | 2011–2026 |  |
| N-BOX Slash | 5920 |  |  | 1 | 2014–2020 |  |
| N-BOX+ | 8280 |  |  | 2 | 2012–2018 |  |
| N-One | 5921 |  |  | 3 | 2012–2026 |  |
| N-VAN | 5922 |  |  | 1 | 2018–2026 |  |
| N-WGN | 5923 |  |  | 4 | 2013–2026 |  |
| N360 | 5924 |  |  | 1 | 1969–1970 |  |
| NSX | 5925 |  |  | 4 | 1990–2022 |  |
| Odyssey | 775 |  |  | 11 | 1994–2026 |  |
| Odyssey (North America) | 5926 |  |  | 9 | 1994–2026 |  |
| Orthia | 5927 |  |  | 3 | 1996–2002 |  |
| Partner | 5928 |  |  | 2 | 1996–2010 |  |
| Passport | 915 |  |  | 4 | 1993–2026 |  |
| Pilot | 819 |  |  | 7 | 2002–2026 |  |
| Prelude | 98 |  |  | 8 | 1978–2026 |  |
| Prologue | 9156 |  | 1 | 1 | 2024–2026 |  |
| Quint | 5929 |  |  | 2 | 1980–1989 |  |
| Rafaga | 5930 |  |  | 1 | 1993–1997 |  |
| Ridgeline | 1430 |  |  | 4 | 2005–2026 |  |
| S-MX | 5931 |  |  | 1 | 1996–2002 |  |
| S2000 | 97 |  |  | 2 | 1999–2009 |  |
| S500 | 5932 |  |  | 1 | 1963–1964 |  |
| S600 | 5933 |  |  | 1 | 1964–1966 |  |
| S660 | 5934 |  |  | 2 | 2015–2022 |  |
| S7 | 4787 |  |  | 1 | 2024–2026 |  |
| Saber | 5935 |  |  | 3 | 1995–2003 |  |
| Shuttle | 646 |  |  | 3 | 1994–2022 |  |
| Stepwgn | 5936 |  |  | 10 | 1996–2026 |  |
| Stream | 829 |  |  | 4 | 2000–2014 |  |
| Street | 5937 |  |  | 2 | 1988–1998 |  |
| That'S | 5938 |  |  | 1 | 2002–2007 |  |
| Today | 2438 |  |  | 5 | 1985–1998 |  |
| Torneo | 5939 |  |  | 2 | 1997–2002 |  |
| UR-V | 5940 |  |  | 2 | 2020–2026 |  |
| Vamos | 5942 |  |  | 3 | 1999–2018 |  |
| VE-1 | 5941 |  |  | 1 | 2018–2026 |  |
| Vezel | 5943 |  |  | 4 | 2013–2026 |  |
| Vigor | 5944 |  |  | 1 | 1989–1998 |  |
| WR-V | 8168 |  |  | 4 | 2017–2026 |  |
| X-NV | 5945 |  |  | 1 | 2019–2022 |  |
| XR-V | 5946 |  |  | 2 | 2014–2022 |  |
| Ye P7 | 9158 |  |  | 1 | 2025–2026 |  |
| Ye S7 | 9159 |  |  | DATA YOXDUR |  |  |
| Z | 5947 |  |  | 1 | 1998–2002 |  |
| Zest | 5949 |  |  | 1 | 2006–2012 |  |
| ZR-V | 5948 |  |  | 1 | 2022–2026 |  |

## Model × nəsil detalları

### 1300 (id 5881)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1970 – 1972 | 1970–1972 | Kupe, Sedan | Benzin | Ön | Avtomat (AT), Mexaniki (MT) | 1298/100, 1298/80 | 2 |

### 145 (id 5882)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1972 – 1974 | 1972–1974 | Kupe, Sedan | Benzin | Ön | Mexaniki (MT) | 1433/80 | 2 |

### Accord (id 92)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1976 – 1981 | 1976–1981 | Hetçbek, 3 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 1599/80 | 2 |
| II | 45 | 1981 – 1983 | 1981–1983 | Hetçbek, 3 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 1600/80 | 2 |
| II Restaylinq | 46 | 1983 – 1985 | 1983–1985 | Hetçbek, 3 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 1598/94 | 2 |
| III | 17 | 1985 – 1989 | 1985–1989 | Hetçbek, 3 qapı, Kupe, Sedan | Benzin | Ön | Mexaniki (MT) | 1598/88, 1600/88, 1955/99 | 3 |
| IV | 18 | 1989 – 1994 | 1989–1994 | Kupe, Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1849/105, 1997/133, 1997/90 | 3 |
| IV Restaylinq | 232 | 1991 – 1994 | 1991–1994 | Kupe, Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1849/105, 2156/126 | 3 |
| V | 19 | 1993 – 1997 | 1993–1997 | Kupe, Sedan, Universal, 5 qapı | Benzin | Ön | Avtomat (AT), Mexaniki (MT) | 1849/125, 1997/136 | 3 |
| VI | 20 | 1997 – 2002 | 1997–2002 | Hetçbek, 5 qapı, Kupe, Sedan, Universal, 5 qapı | Benzin | Ön | Avtomat (AT), Mexaniki (MT) | 1590/115, 1590/116, 1997/147, 2254/137 | 4 |
| VI Restaylinq | 21 | 2000 – 2003 | 2000–2003 | Hetçbek, 5 qapı, Kupe, Sedan, Universal, 5 qapı | Benzin | Tam, Ön | Avtomat (AT), Mexaniki (MT) | 1590/116, 2253/158, 2254/150 | 4 |
| VII | 22 | 2002 – 2006 | 2002–2006 | Kupe, Sedan, Universal, 5 qapı | Benzin | Ön | Avtomat (AT), Mexaniki (MT) | 1998/150, 1998/155, 2354/160 | 3 |
| VII Restaylinq | 23 | 2005 – 2008 | 2005–2008 | Kupe, Sedan, Universal, 5 qapı | Benzin | Tam, Ön | Avtomat (AT), Mexaniki (MT) | 1998/152, 1998/155, 2354/166 | 3 |
| VIII | 24 | 2007 – 2011 | 2007–2011 | Kupe, Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1997/150, 1997/156, 2354/190 | 3 |
| VIII (US Market) | 10726 | 2007 – 2012 | 2007–2012 | Sedan | Benzin | Ön | Mexaniki (MT) | 2354/177 | 1 |
| VIII Restaylinq | 25 | 2011 – 2013 | 2011–2013 | Kupe, Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1997/150, 1997/156, 2354/190 | 3 |
| IX | 213 | 2012 – 2015 | 2012–2015 | Kupe, Sedan | Benzin | Ön | Avtomat (AT), Mexaniki (MT) | 1997/155, 2356/185 | 2 |
| IX Restaylinq (CIS) | 10727 | 2014 – 2015 | 2014–2015 | Sedan | Benzin | Ön | Avtomat (Variator) | 1997/150 | 1 |
| IX Restaylinq | 344 | 2015 – 2019 | 2015–2019 | Kupe, Sedan | Benzin | Ön | Mexaniki (MT) | 2356/185, 2356/188 | 2 |
| X | 218 | 2017 – 2020 | 2017–2020 | Sedan | Benzin | Ön | Mexaniki (MT) | 1498/192 | 1 |
| X Restaylinq | 337 | 2020 – 2023 | 2020–2023 | Sedan | Benzin | Ön | Avtomat (Variator) | 1498/192 | 1 |
| XI | 219 | 2022 – i.z. | 2022–2026 | Sedan | Benzin | Ön | Avtomat (Variator) | 1498/192 | 1 |

### Acty (id 5883)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1977 – 1980 | 1977–1980 | Mikrovan | Benzin | Arxa | Mexaniki (MT) | 545/28 | 1 |
| I Restaylinq | 44 | 1980 – 1985 | 1980–1985 | Mikrovan | Benzin | Tam | Mexaniki (MT) | 545/28 | 1 |
| I Restaylinq 2 | 241 | 1985 – 1988 | 1985–1988 | Mikrovan | Benzin | Arxa | Mexaniki (MT) | 545/28 | 1 |
| II | 45 | 1988 – 1990 | 1988–1990 | Mikrovan | Benzin | Arxa | Mexaniki (MT) | 550/34 | 1 |
| II Restaylinq | 46 | 1990 – 1993 | 1990–1993 | Mikrovan | Benzin | Arxa | Avtomat (AT) | 547/34 | 1 |
| II Restaylinq 2 | 449 | 1994 – 1999 | 1994–1999 | Mikrovan | Benzin | Arxa | Mexaniki (MT) | 656/38 | 1 |
| III | 17 | 1999 – 2018 | 1999–2018 | Furqon, Mikrovan | Benzin | Arxa | Mexaniki (MT) | 656/46 | 2 |

### Airwave (id 5884)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2005 – 2008 | 2005–2008 | Universal, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1496/110 | 1 |
| I Restaylinq | 44 | 2008 – 2010 | 2008–2010 | Universal, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1496/110 | 1 |

### Ascot (id 5885)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (CB) | 32 | 1989 – 1993 | 1989–1993 | Sedan | Benzin | Ön | Mexaniki (MT) | 1997/135 | 1 |
| I Restaylinq | 44 | 1991 – 1993 | 1991–1993 | Sedan | Benzin | Ön | Mexaniki (MT) | 1849/105 | 1 |
| II (CE) | 45 | 1993 – 1997 | 1993–1997 | Sedan | Benzin | Ön | Mexaniki (MT) | 1997/135 | 1 |
| II Restaylinq | 46 | 1995 – 1997 | 1995–1997 | Sedan | Benzin | Ön | Mexaniki (MT) | 1996/160 | 1 |

### Ascot Innova (id 5886)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1992 – 1996 | 1992–1996 | Sedan | Benzin | Ön | Mexaniki (MT) | 1997/135 | 1 |

### Avancier (id 5887)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1999 – 2001 | 1999–2001 | Universal, 5 qapı | Benzin | Ön | Avtomat (AT) | 2253/150 | 1 |
| I Restaylinq | 44 | 2001 – 2003 | 2001–2003 | Universal, 5 qapı | Benzin | Ön | Avtomat (AT) | 2253/150 | 1 |
| II | 45 | 2016 – 2020 | 2016–2020 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1497/193 | 1 |
| II Restaylinq | 46 | 2020 – i.z. | 2020–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1497/193 | 1 |

### Ballade (id 5888)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1980 – 1982 | 1980–1982 | Sedan | Benzin | Ön | Mexaniki (MT) | 1335/72 | 1 |
| I Restaylinq | 44 | 1982 – 1983 | 1982–1983 | Sedan | Benzin | Ön | Mexaniki (MT) | 1335/70 | 1 |
| II | 45 | 1983 – 1987 | 1983–1987 | Hetçbek, 3 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 1342/80 | 2 |

### Beat (id 5889)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1991 – 1996 | 1991–1996 | Rodster | Benzin | Arxa | Mexaniki (MT) | 656/64 | 1 |

### Breeze (id 5890)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2019 – 2023 | 2019–2023 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1498/193 | 1 |

### Brio (id 5891)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2011 – 2018 | 2011–2018 | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 1198/90 | 2 |

### Capa (id 5893)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1998 – 2002 | 1998–2002 | Mikrovan | Benzin | Ön | Avtomat (AT) | 1493/98 | 1 |

### City (id 662)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1981 – 1986 | 1981–1986 | Hetçbek, 3 qapı, Kabriolet | Benzin | Ön | Avtomat (AT), Mexaniki (MT) | 1231/44, 1231/63 | 2 |
| II | 45 | 1986 – 1994 | 1986–1994 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1238/76 | 1 |
| II Restaylinq | 46 | 1988 – 1994 | 1988–1994 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1237/76 | 1 |
| III | 17 | 1996 – 2002 | 1996–2002 | Sedan | Benzin | Ön | Mexaniki (MT) | 1343/94 | 1 |
| III Restaylinq | 281 | 1999 – 2002 | 1999–2002 | Sedan | Benzin | Ön | Mexaniki (MT) | 1343/94 | 1 |
| IV | 18 | 2002 – 2008 | 2002–2008 | Sedan | Benzin | Ön | Mexaniki (MT) | 1339/83 | 1 |
| IV Restaylinq | 232 | 2005 – 2008 | 2005–2008 | Sedan | Benzin | Ön | Mexaniki (MT) | 1497/108 | 1 |
| V | 19 | 2008 – 2014 | 2008–2014 | Sedan | Benzin | Ön | Mexaniki (MT) | 1343/94 | 1 |
| VI | 20 | 2013 – 2017 | 2013–2017 | Sedan | Benzin | Ön | Mexaniki (MT) | 1497/117 | 1 |
| VII | 22 | 2019 – i.z. | 2019–2026 | Sedan | Benzin | Ön | Avtomat (Variator) | 998/122 | 1 |
| VII Restaylinq | 23 | 2023 – i.z. | 2023–2026 | Sedan | Benzin | Ön | Avtomat (Variator) | 988/122 | 1 |

### Civic (id 93)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1972 – 1979 | 1972–1979 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Universal, 5 qapı | Benzin | Ön | Avtomat (AT), Mexaniki (MT) | 1170/50, 1170/60, 1488/75 | 3 |
| II | 45 | 1979 – 1983 | 1979–1983 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1200/54, 1300/45, 1300/60, 1335/61 | 4 |
| III | 17 | 1983 – 1987 | 1983–1987 | Hetçbek, 3 qapı, Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1187/54, 1200/54, 1342/80 | 3 |
| IV | 18 | 1987 – 1996 | 1987–1996 | Hetçbek, 3 qapı, Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1343/75, 1343/82 | 3 |
| IV Restaylinq | 232 | 1989 – 1991 | 1989–1991 | Hetçbek, 3 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 1343/82 | 2 |
| V | 19 | 1991 – 1995 | 1991–1995 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kupe, Sedan | Benzin | Ön | Mexaniki (MT) | 1343/75, 1343/85, 1396/90, 1493/102 | 4 |
| VI | 20 | 1995 – 2000 | 1995–2000 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kupe, Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1343/91, 1396/75, 1396/90, 1590/105 | 5 |
| VI Restaylinq | 21 | 1998 – 2000 | 1998–2000 | Hetçbek, 3 qapı, Kupe, Sedan | Benzin | Ön | Mexaniki (MT) | 1343/91, 1396/90, 1590/105 | 3 |
| VII | 22 | 2000 – 2005 | 2000–2005 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kupe, Sedan | Benzin | Ön | Mexaniki (MT) | 1396/90, 1668/115 | 4 |
| VII Restaylinq | 23 | 2003 – 2006 | 2003–2006 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kupe, Sedan | Benzin | Ön | Mexaniki (MT) | 1396/90, 1668/115 | 4 |
| VIII | 24 | 2005 – 2009 | 2005–2009 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kupe, Sedan | Benzin | Ön | Avtomat (AT), Mexaniki (MT) | 1339/83, 1339/99, 1589/125, 1798/140 | 4 |
| VIII Restaylinq | 25 | 2008 – 2011 | 2008–2011 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kupe, Sedan | Benzin | Ön | Mexaniki (MT) | 1339/83, 1339/99, 1799/140 | 4 |
| IX | 213 | 2011 – 2015 | 2011–2015 | Hetçbek, 5 qapı, Kupe, Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1339/100, 1799/140, 1799/142 | 4 |
| IX Restaylinq | 344 | 2013 – 2017 | 2013–2017 | Hetçbek, 5 qapı, Kupe, Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1339/100, 1799/142, 1799/143 | 4 |
| X | 218 | 2015 – 2021 | 2015–2021 | Hetçbek, 5 qapı, Kupe, Sedan | Benzin | Ön | Avtomat (Variator), Mexaniki (MT) | 1496/174, 988/126 | 3 |
| X Restaylinq | 337 | 2018 – 2021 | 2018–2021 | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Avtomat (Variator), Mexaniki (MT) | 1496/173, 1496/182 | 2 |
| XI | 219 | 2021 – i.z. | 2021–2026 | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Avtomat (Variator), Mexaniki (MT) | 1498/180 | 2 |
| XI Restaylinq | 9830 | 2024 – i.z. | 2024–2026 | Sedan | Benzin | Ön | Avtomat (Variator) | 1498/178 | 1 |

### Civic Ferio (id 5894)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1991 – 1995 | 1991–1995 | Sedan | Benzin | Ön | Mexaniki (MT) | 1343/85 | 1 |
| II | 45 | 1995 – 1998 | 1995–1998 | Sedan | Benzin | Ön | Mexaniki (MT) | 1343/91 | 1 |
| II Restaylinq | 46 | 1998 – 2000 | 1998–2000 | Sedan | Benzin | Ön | Avtomat (AT) | 1343/91 | 1 |
| III | 17 | 2000 – 2003 | 2000–2003 | Sedan | Benzin | Ön | Mexaniki (MT) | 1493/105 | 1 |
| III Restaylinq | 281 | 2003 – 2006 | 2003–2006 | Sedan | Benzin | Ön | Mexaniki (MT) | 1493/105 | 1 |

### Civic Shuttle (id 5895)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1983 – 1987 | 1983–1987 | Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1342/80 | 1 |
| II | 45 | 1987 – 1997 | 1987–1997 | Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1343/82 | 1 |

### Civic Type R (id 5896)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| VI | 20 | 1997 – 2000 | 1997–2000 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1595/185 | 1 |
| II (EP/EP3) | 45 | 2001 – 2003 | 2001–2003 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1998/215 | 1 |
| VII | 22 | 2001 – 2003 | 2001–2003 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1998/200 | 1 |
| II Restaylinq (EP/EP3) | 46 | 2003 – 2006 | 2003–2006 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1998/200 | 1 |
| VII Restaylinq | 23 | 2003 – 2005 | 2003–2005 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1998/200 | 1 |
| VIII | 24 | 2006 – 2008 | 2006–2008 | Hetçbek, 3 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 1998/201 | 2 |
| III (FN/FN2/FD2) | 17 | 2007 – 2012 | 2007–2012 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1998/225 | 1 |
| IV (FK/FK2) | 18 | 2015 – 2017 | 2015–2017 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1996/310 | 1 |
| IX | 213 | 2015 – 2016 | 2015–2016 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1996/310 | 1 |
| V (FK8) | 19 | 2017 – 2020 | 2017–2020 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1995/300 | 1 |
| X | 218 | 2017 – 2022 | 2017–2022 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1995/310 | 1 |
| V Restaylinq | 234 | 2021 – i.z. | 2021–2026 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1996/320 | 1 |
| XI | 219 | 2022 – i.z. | 2022–2026 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1996/319 | 1 |

### Clarity (id 4370)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II | 45 | 2016 – 2021 | 2016–2021 | Sedan | Elektro, Plug-in Hibrid | Ön | Avtomat (Reduktor), Avtomat (Variator) | -/161, 1500/212 | 2 |

### Concerto (id 1481)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1988 – 1991 | 1988–1991 | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 1493/90 | 2 |
| I Restaylinq | 44 | 1991 – 1992 | 1991–1992 | Liftbek, Sedan | Benzin | Ön | Mexaniki (MT) | 1493/91, 1590/105 | 2 |

### CR-V (id 95)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1995 – 1999 | 1995–1999 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1973/128 | 1 |
| I Restaylinq | 44 | 1999 – 2001 | 1999–2001 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1973/147 | 1 |
| II | 45 | 2001 – 2004 | 2001–2004 | Offroader / SUV, 5 qapı | Benzin | Tam | Mexaniki (MT) | 1998/150 | 1 |
| II Restaylinq | 46 | 2004 – 2006 | 2004–2006 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1997/150 | 1 |
| III | 17 | 2006 – 2010 | 2006–2010 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1997/150 | 1 |
| III Restaylinq | 281 | 2009 – 2012 | 2009–2012 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1997/150 | 1 |
| IV | 18 | 2011 – 2016 | 2011–2016 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1997/150 | 1 |
| IV Restaylinq | 232 | 2014 – 2018 | 2014–2018 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1997/150 | 1 |
| V | 19 | 2016 – 2020 | 2016–2020 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1498/173 | 1 |
| V Restaylinq | 234 | 2019 – i.z. | 2019–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1498/190 | 1 |
| VI | 20 | 2022 – i.z. | 2022–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1498/190 | 1 |

### CR-X (id 5892)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1983 – 1987 | 1983–1987 | Kupe | Benzin | Ön | Mexaniki (MT) | 1300/71 | 1 |
| II | 45 | 1987 – 1991 | 1987–1991 | Kupe | Benzin | Ön | Avtomat (AT) | 1493/100 | 1 |
| II Restaylinq | 46 | 1989 – 1992 | 1989–1992 | Kupe | Benzin | Ön | Avtomat (AT) | 1493/100 | 1 |
| III | 17 | 1992 – 1998 | 1992–1998 | Rodster | Benzin | Ön | Mexaniki (MT) | 1493/103 | 1 |

### CR-Z (id 3742)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2010 – 2012 | 2010–2012 | Hetçbek, 3 qapı | Hibrid | Ön | Mexaniki (MT) | 1496/112 | 1 |
| I Restaylinq | 44 | 2012 – 2015 | 2012–2015 | Hetçbek, 3 qapı | Benzin | Ön | Avtomat (Variator) | 1496/118 | 1 |
| I Restaylinq 2 | 241 | 2015 – 2017 | 2015–2017 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1496/112 | 1 |

### Crider (id 5897)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2013 – 2015 | 2013–2015 | Sedan | Benzin | Ön | Mexaniki (MT) | 1798/139 | 1 |
| I Restaylinq | 44 | 2015 – 2018 | 2015–2018 | Sedan | Benzin | Ön | Mexaniki (MT) | 1799/136 | 1 |
| II | 45 | 2018 – 2021 | 2018–2021 | Sedan | Benzin | Ön | Mexaniki (MT) | 988/122 | 1 |
| II Restaylinq | 46 | 2021 – i.z. | 2021–2026 | Sedan | Benzin | Ön | Avtomat (Variator) | 988/122 | 1 |

### Crossroad (id 5898)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (LJ) | 32 | 1993 – 1994 | 1993–1994 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 3947/180 | 2 |
| I Restaylinq (LJ) | 44 | 1994 – 1998 | 1994–1998 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 3947/180 | 1 |
| II (RT) | 45 | 2007 – 2010 | 2007–2010 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1799/140 | 1 |

### Crosstour (id 1002)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2009 – 2012 | 2009–2012 | SUV Kupe | Benzin | Tam | Avtomat (AT) | 3471/271 | 1 |
| I Restaylinq | 44 | 2012 – 2015 | 2012–2015 | SUV Kupe | Benzin | Ön | Avtomat (AT) | 2354/194 | 1 |

### Domani (id 5899)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1992 – 1997 | 1992–1997 | Sedan | Benzin | Ön | Avtomat (AT) | 1493/94 | 1 |
| I Restaylinq | 44 | 1995 – 1996 | 1995–1996 | Sedan | Benzin | Ön | Mexaniki (MT) | 1493/94 | 1 |
| II | 45 | 1997 – 2000 | 1997–2000 | Sedan | Benzin | Ön | Mexaniki (MT) | 1493/105 | 1 |

### e (id 4648)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2020 – i.z. | 2020–2026 | Hetçbek, 5 qapı | Elektro | Arxa | Avtomat (Reduktor) | -/134 | 1 |

### e:NP1 (id 4647)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2022 – 2026 | 2022–2026 | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | -/182, -/204 | 2 |

### e:NP2 (id 8242)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2024 – i.z. | 2024–2026 | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | -/204 | 1 |

### e:NS1 (id 4572)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2021 – 2026 | 2021–2026 | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | -/180, -/204 | 2 |

### e:NS2 (id 8235)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2024 – 2026 | 2024–2026 | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | -/204 | 1 |

### Edix (id 5900)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2004 – 2006 | 2004–2006 | Kompakt-Van | Benzin | Ön | Avtomat (AT) | 1668/130 | 1 |
| I Restaylinq | 44 | 2006 – 2009 | 2006–2009 | Kompakt-Van | Benzin | Ön | Avtomat (AT) | 1998/156 | 1 |

### Element (id 879)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2002 – 2006 | 2002–2006 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 2354/162 | 1 |
| I Restaylinq | 44 | 2006 – 2008 | 2006–2008 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 2354/166 | 1 |
| I Restaylinq 2 | 241 | 2008 – 2011 | 2008–2011 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 2354/166 | 1 |

### Elevate (id 8065)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2023 – i.z. | 2023–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1498/121 | 1 |

### Elysion (id 5901)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2004 – 2006 | 2004–2006 | Minivan | Benzin | Ön | Avtomat (AT) | 2354/160 | 1 |
| I Restaylinq | 44 | 2006 – 2013 | 2006–2013 | Minivan | Benzin | Ön | Avtomat (AT) | 2354/160 | 1 |
| I Restaylinq 2 | 241 | 2008 – 2013 | 2008–2013 | Minivan | Benzin | Ön | Avtomat (AT) | 2354/160 | 1 |
| I (China Market) | 32 | 2012 – 2015 | 2012–2015 | Minivan | Benzin | Ön | Avtomat (AT) | 2354/181 | 1 |
| II | 45 | 2016 – 2019 | 2016–2019 | Minivan | Benzin | Ön | Avtomat (Variator) | 2356/186 | 1 |
| II Restaylinq | 46 | 2019 – 2022 | 2019–2022 | Minivan | Hibrid | Ön | Avtomat (Variator) | 1993/215 | 1 |
| II Restaylinq 2 | 449 | 2022 – i.z. | 2022–2026 | Minivan | Hibrid | Ön | Avtomat (Variator) | 1993/215 | 1 |

### Envix (id 5902)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2019 – 2022 | 2019–2022 | Sedan | Benzin | Ön | Mexaniki (MT) | 988/122 | 1 |
| I Restaylinq | 44 | 2022 – i.z. | 2022–2026 | Sedan | Benzin | Ön | Avtomat (Variator) | 988/122 | 1 |

### FCX Clarity (id 5903)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2008 – 2014 | 2008–2014 | Sedan | Elektro | Ön | Avtomat (Reduktor) | -/136 | 1 |
| II | 45 | 2016 – 2021 | 2016–2021 | Sedan | Elektro | Ön | Avtomat (Reduktor) | -/161 | 1 |

### Fit (id 2128)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2001 – 2004 | 2001–2004 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1339/86 | 1 |
| I Restaylinq | 44 | 2004 – 2005 | 2004–2005 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1339/86 | 1 |
| I Restaylinq 2 | 241 | 2005 – 2007 | 2005–2007 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1339/86 | 1 |
| II (RT) | 45 | 2007 – 2010 | 2007–2010 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1339/99 | 1 |
| II Restaylinq | 46 | 2010 – 2012 | 2010–2012 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1339/99 | 1 |
| II Restaylinq 2 | 449 | 2012 – 2013 | 2012–2013 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1339/99 | 1 |
| III | 17 | 2013 – 2015 | 2013–2015 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1339/100 | 1 |
| III Restaylinq | 281 | 2015 – 2017 | 2015–2017 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1317/100 | 1 |
| III Restaylinq 2 | 296 | 2017 – 2020 | 2017–2020 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1317/100 | 1 |
| IV | 18 | 2020 – i.z. | 2020–2026 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1317/98 | 1 |
| IV Restaylinq | 232 | 2022 – i.z. | 2022–2026 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1496/118 | 1 |

### Fit Aria (id 5905)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2002 – 2005 | 2002–2005 | Sedan | Benzin | Ön | Avtomat (Variator) | 1339/86 | 1 |
| I Restaylinq | 44 | 2005 – 2009 | 2005–2009 | Sedan | Benzin | Ön | Avtomat (Variator) | 1496/90 | 1 |

### Fit Shuttle (id 5906)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2011 – 2013 | 2011–2013 | Universal, 5 qapı | Benzin | Tam | Avtomat (AT) | 1496/120 | 1 |
| I Restaylinq | 44 | 2013 – 2015 | 2013–2015 | Universal, 5 qapı | Benzin | Tam | Avtomat (AT) | 1496/120 | 1 |

### FR-V (id 5904)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2004 – 2009 | 2004–2009 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1668/125 | 1 |

### Freed (id 5907)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2008 – 2016 | 2008–2016 | Kompakt-Van | Benzin | Tam | Avtomat (AT) | 1496/118 | 1 |
| I Restaylinq | 44 | 2011 – 2014 | 2011–2014 | Minivan | Benzin | Ön | Avtomat (AT) | 1496/118 | 1 |
| I Restaylinq 2 | 241 | 2014 – 2016 | 2014–2016 | Minivan | Benzin | Tam | Avtomat (AT) | 1496/118 | 1 |
| II | 45 | 2016 – 2019 | 2016–2019 | Kompakt-Van | Benzin | Ön | Avtomat (Variator) | 1496/131 | 1 |
| II Restaylinq | 46 | 2019 – 2024 | 2019–2024 | Minivan | Benzin | Tam | Avtomat (AT) | 1496/118 | 1 |
| III | 17 | 2024 – i.z. | 2024–2026 | Kompakt-Van | Benzin | Ön | Avtomat (Variator) | 1496/118 | 1 |

### Grace (id 5908)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2014 – 2017 | 2014–2017 | Sedan | Benzin | Ön | Avtomat (Variator) | 1497/132 | 1 |
| I Restaylinq | 44 | 2017 – 2020 | 2017–2020 | Sedan | Benzin | Ön | Mexaniki (MT) | 1497/132 | 1 |

### Horizon (id 5909)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1994 – 1999 | 1994–1999 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 3165/200 | 1 |

### HR-V (id 347)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1998 – 2001 | 1998–2001 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1590/105 | 2 |
| I Restaylinq | 44 | 2001 – 2006 | 2001–2006 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1590/105 | 2 |
| II | 45 | 2015 – 2018 | 2015–2018 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1498/130 | 1 |
| II Restaylinq | 46 | 2018 – 2022 | 2018–2022 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1498/130 | 1 |
| III | 17 | 2021 – i.z. | 2021–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1799/141 | 1 |
| III (China) | 17 | 2022 – i.z. | 2022–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1498/182 | 1 |

### Insight (id 2987)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (ZE1) | 32 | 1999 – 2006 | 1999–2006 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 995/68 | 1 |
| II (ZE2) | 45 | 2009 – 2011 | 2009–2011 | Liftbek | Hibrid | Ön | Avtomat (Variator) | 1339/88 | 1 |
| II Restaylinq (ZE2, ZE3) | 46 | 2011 – 2014 | 2011–2014 | Liftbek | Hibrid | Ön | Avtomat (Variator) | 1339/98 | 1 |
| III (ZE4) | 17 | 2018 – 2022 | 2018–2022 | Sedan | Hibrid | Ön | Avtomat (Variator) | 1496/109 | 1 |

### Inspire (id 5910)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1989 – 1992 | 1989–1992 | Sedan | Benzin | Ön | Mexaniki (MT) | 1996/160 | 1 |
| I Restaylinq | 44 | 1992 – 1995 | 1992–1995 | Sedan | Benzin | Ön | Mexaniki (MT) | 1996/165 | 1 |
| III | 17 | 1998 – 2001 | 1998–2001 | Sedan | Benzin | Ön | Avtomat (AT) | 2495/200 | 1 |
| III Restaylinq | 281 | 2001 – 2003 | 2001–2003 | Sedan | Benzin | Ön | Avtomat (AT) | 2495/200 | 1 |
| IV | 18 | 2003 – 2005 | 2003–2005 | Sedan | Benzin | Ön | Avtomat (AT) | 2997/250 | 1 |
| IV Restaylinq | 232 | 2005 – 2007 | 2005–2007 | Sedan | Benzin | Ön | Avtomat (AT) | 2997/250 | 1 |
| V | 19 | 2007 – 2010 | 2007–2010 | Sedan | Benzin | Ön | Avtomat (AT) | 3471/280 | 1 |
| V Restaylinq | 234 | 2010 – 2012 | 2010–2012 | Sedan | Benzin | Ön | Avtomat (AT) | 3471/280 | 1 |
| VI | 20 | 2018 – 2021 | 2018–2021 | Sedan | Benzin | Ön | Avtomat (Variator) | 1498/194 | 1 |
| VI Restaylinq | 21 | 2021 – 2023 | 2021–2023 | Sedan | Benzin | Ön | Avtomat (Variator) | 1498/194 | 1 |
| VII | 22 | 2023 – i.z. | 2023–2026 | Sedan | Benzin | Ön | Avtomat (Variator) | 1498/192 | 1 |

### Integra (id 5911)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1985 – 1989 | 1985–1989 | Kupe, Liftbek, Sedan | Benzin | Ön | Mexaniki (MT) | 1488/76, 1590/100 | 3 |
| II | 45 | 1989 – 1993 | 1989–1993 | Kupe, Sedan | Benzin | Ön | Mexaniki (MT) | 1590/105 | 2 |
| II Restaylinq | 46 | 1991 – 1993 | 1991–1993 | Kupe, Sedan | Benzin | Ön | Mexaniki (MT) | 1590/105 | 2 |
| III | 17 | 1993 – 1995 | 1993–1995 | Kupe, Sedan | Benzin | Ön | Mexaniki (MT) | 1590/105 | 2 |
| III Restaylinq | 281 | 1995 – 1997 | 1995–1997 | Kupe, Sedan | Benzin | Ön | Mexaniki (MT) | 1590/120 | 2 |
| III Restaylinq 2 | 296 | 1998 – 2000 | 1998–2000 | Kupe, Sedan | Benzin | Ön | Mexaniki (MT) | 1590/120 | 2 |
| IV | 18 | 2001 – 2004 | 2001–2004 | Kupe | Benzin | Ön | Mexaniki (MT) | 1998/160 | 1 |
| IV Restaylinq | 232 | 2004 – 2006 | 2004–2006 | Kupe | Benzin | Ön | Mexaniki (MT) | 1998/160 | 1 |
| V | 19 | 2021 – i.z. | 2021–2026 | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 1498/182 | 2 |
| V Restaylinq | 234 | 2025 – i.z. | 2025–2026 | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 1497/182 | 2 |

### Integra SJ (id 5912)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1996 – 2001 | 1996–2001 | Sedan | Benzin | Ön | Mexaniki (MT) | 1493/105 | 1 |

### Jade (id 5913)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2013 – 2020 | 2013–2020 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1496/150 | 1 |
| I Restaylinq | 44 | 2018 – 2020 | 2018–2020 | Kompakt-Van | Benzin | Ön | Avtomat (Variator) | 1496/150 | 1 |

### Jazz (id 94)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| AA | 355 | 1983 – 1986 | 1983–1986 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1231/45 | 1 |
| I | 32 | 2001 – 2005 | 2001–2005 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1243/78 | 1 |
| I Restaylinq | 44 | 2005 – 2008 | 2005–2008 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1243/78 | 1 |
| II | 45 | 2008 – 2010 | 2008–2010 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1198/90 | 1 |
| II Restaylinq (ZE2, ZE3) | 46 | 2011 – 2014 | 2011–2014 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1198/90 | 1 |
| III | 17 | 2015 – 2017 | 2015–2017 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1318/102 | 1 |
| III Restaylinq | 281 | 2017 – 2020 | 2017–2020 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1318/102 | 1 |

### Lagreat (id 5914)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1998 – 2005 | 1998–2005 | Minivan | Benzin | Ön | Avtomat (AT) | 3471/205 | 1 |

### Legend (id 96)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1985 – 1990 | 1985–1990 | Kupe, Sedan | Benzin | Ön | Mexaniki (MT) | 1996/145, 2675/176 | 2 |
| II | 45 | 1990 – 1992 | 1990–1992 | Kupe, Sedan | Benzin | Ön | Mexaniki (MT) | 3206/205 | 2 |
| II Restaylinq | 46 | 1992 – 1996 | 1992–1996 | Kupe, Sedan | Benzin | Ön | Avtomat (AT) | 3206/215 | 2 |
| III | 17 | 1996 – 1998 | 1996–1998 | Sedan | Benzin | Ön | Avtomat (AT) | 3474/205 | 1 |
| III Restaylinq | 281 | 1998 – 2004 | 1998–2004 | Sedan | Benzin | Ön | Avtomat (AT) | 3474/208 | 1 |
| IV | 18 | 2004 – 2008 | 2004–2008 | Sedan | Benzin | Tam | Avtomat (AT) | 3471/295 | 1 |
| IV Restaylinq | 232 | 2008 – 2012 | 2008–2012 | Sedan | Benzin | Tam | Avtomat (AT) | 3664/295 | 1 |
| V | 19 | 2015 – 2018 | 2015–2018 | Sedan | Hibrid | Tam | Avtomat (Robot) | 3471/314 | 1 |
| V Restaylinq | 234 | 2017 – 2021 | 2017–2021 | Sedan | Hibrid | Tam | Avtomat (Robot) | 3471/314 | 1 |

### Life (id 5915)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II | 45 | 1997 – 1998 | 1997–1998 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 656/48 | 1 |
| III | 17 | 1998 – 2001 | 1998–2001 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 657/50 | 1 |
| III Restaylinq | 281 | 2001 – 2003 | 2001–2003 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 656/52 | 1 |
| IV | 18 | 2003 – 2008 | 2003–2008 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (AT) | 657/50 | 1 |
| IV Restaylinq | 232 | 2006 – 2008 | 2006–2008 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (AT) | 658/52 | 1 |
| V | 19 | 2008 – 2010 | 2008–2010 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (AT) | 657/50 | 1 |
| V Restaylinq | 234 | 2010 – 2014 | 2010–2014 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (AT) | 657/50 | 1 |
| VI | 20 | 2020 – i.z. | 2020–2026 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1498/124 | 1 |

### Logo (id 1077)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1996 – 2001 | 1996–2001 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1343/65 | 2 |
| I Restaylinq | 44 | 1998 – 2000 | 1998–2000 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1343/66 | 2 |
| I Restaylinq 2 | 241 | 2000 – 2001 | 2000–2001 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1343/66 | 2 |

### M-NV (id 4447)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2021 – i.z. | 2021–2026 | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | -/163 | 1 |

### MDX (id 5916)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2003 – 2006 | 2003–2006 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 3471/260 | 1 |

### Mobilio (id 5917)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2001 – 2004 | 2001–2004 | Kompakt-Van | Benzin | Ön | Avtomat (Variator) | 1496/90 | 1 |
| I Restaylinq | 44 | 2004 – 2008 | 2004–2008 | Kompakt-Van | Benzin | Ön | Avtomat (Variator) | 1496/90 | 1 |
| II | 45 | 2013 – i.z. | 2013–2026 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1497/120 | 1 |

### Mobilio Spike (id 5918)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2002 – 2005 | 2002–2005 | Kompakt-Van | Benzin | Ön | Avtomat (Variator) | 1496/110 | 1 |
| I Restaylinq | 44 | 2004 – 2005 | 2004–2005 | Kompakt-Van | Benzin | Ön | Avtomat (Variator) | 1496/110 | 1 |
| I Restaylinq 2 | 241 | 2005 – 2008 | 2005–2008 | Kompakt-Van | Benzin | Ön | Avtomat (Variator) | 1496/110 | 1 |

### N-BOX (id 5919)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2011 – 2015 | 2011–2015 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 656/58 | 1 |
| I Restaylinq | 44 | 2015 – 2017 | 2015–2017 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 658/58 | 1 |
| II | 45 | 2017 – 2020 | 2017–2020 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 658/58 | 1 |
| II Restaylinq | 46 | 2020 – 2023 | 2020–2023 | Mikrovan | Benzin | Ön | Avtomat (Variator) | 658/58 | 1 |
| III | 17 | 2023 – i.z. | 2023–2026 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 658/58 | 1 |

### N-BOX Slash (id 5920)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2014 – 2020 | 2014–2020 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 658/58 | 1 |

### N-BOX+ (id 8280)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (China Market) | 32 | 2012 – 2015 | 2012–2015 | Mikrovan | Benzin | Ön | Avtomat (Variator) | 658/58 | 1 |
| I Restaylinq | 44 | 2015 – 2018 | 2015–2018 | Minivan | Benzin | Ön | Avtomat (Variator) | 658/58 | 1 |

### N-One (id 5921)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2012 – 2020 | 2012–2020 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 658/58 | 1 |
| I Restaylinq | 44 | 2017 – 2020 | 2017–2020 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 658/58 | 1 |
| II | 45 | 2020 – i.z. | 2020–2026 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 658/58 | 1 |

### N-VAN (id 5922)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2018 – i.z. | 2018–2026 | Minivan | Benzin | Ön | Mexaniki (MT) | 658/53 | 1 |

### N-WGN (id 5923)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2013 – 2016 | 2013–2016 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 658/58 | 1 |
| I Restaylinq | 44 | 2016 – 2019 | 2016–2019 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 658/58 | 1 |
| II | 45 | 2019 – 2022 | 2019–2022 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 658/58 | 1 |
| II Restaylinq | 46 | 2022 – i.z. | 2022–2026 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 658/58 | 1 |

### N360 (id 5924)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1969 – 1970 | 1969–1970 | Sedan | Benzin | Ön | Mexaniki (MT) | 354/27 | 1 |

### NSX (id 5925)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1990 – 2001 | 1990–2001 | Kupe | Benzin | Arxa | Avtomat (AT) | 2977/265 | 1 |
| I Restaylinq | 44 | 2001 – 2005 | 2001–2005 | Kupe | Benzin | Arxa | Avtomat (AT) | 2977/265 | 1 |
| II | 45 | 2017 – 2021 | 2017–2021 | Kupe | Hibrid | Tam | Avtomat (Robot) | 3492/573 | 1 |
| II Restaylinq | 46 | 2021 – 2022 | 2021–2022 | Kupe | Hibrid | Tam | Avtomat (Robot) | 3492/507 | 1 |

### Odyssey (id 775)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1994 – 1999 | 1994–1999 | Minivan | Benzin | Ön | Avtomat (AT) | 2156/145 | 1 |
| I Restaylinq | 44 | 1997 – 1999 | 1997–1999 | Minivan | Benzin | Ön | Avtomat (AT) | 2253/150 | 1 |
| II | 45 | 1999 – 2003 | 1999–2003 | Minivan | Benzin | Ön | Avtomat (AT) | 2253/150 | 1 |
| II Restaylinq | 46 | 2001 – 2004 | 2001–2004 | Minivan | Benzin | Ön | Avtomat (AT) | 2253/150 | 1 |
| III | 17 | 2003 – 2008 | 2003–2008 | Minivan | Benzin | Tam | Avtomat (AT) | 2354/160 | 1 |
| III Restaylinq | 281 | 2006 – 2008 | 2006–2008 | Minivan | Benzin | Ön | Avtomat (AT) | 2354/160 | 1 |
| IV | 18 | 2008 – 2013 | 2008–2013 | Minivan | Benzin | Tam | Avtomat (AT) | 2354/173 | 1 |
| IV Restaylinq | 232 | 2011 – 2013 | 2011–2013 | Minivan | Benzin | Tam | Avtomat (AT) | 2354/173 | 1 |
| V | 19 | 2013 – 2017 | 2013–2017 | Minivan | Benzin | Ön | Avtomat (Variator) | 2356/175 | 1 |
| V Restaylinq | 234 | 2017 – 2020 | 2017–2020 | Minivan | Benzin | Ön | Avtomat (Variator) | 2356/175 | 1 |
| V Restaylinq 2 | 264 | 2020 – i.z. | 2020–2026 | Minivan | Benzin | Ön | Avtomat (Variator) | 2356/175 | 1 |

### Odyssey (North America) (id 5926)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1994 – 1998 | 1994–1998 | Minivan | Benzin | Ön | Avtomat (AT) | 2155/150 | 1 |
| II | 45 | 1998 – 2001 | 1998–2001 | Minivan | Benzin | Ön | Avtomat (AT) | 3471/210 | 1 |
| III | 17 | 2004 – 2007 | 2004–2007 | Minivan | Benzin | Ön | Avtomat (AT) | 3471/244 | 1 |
| III Restaylinq | 281 | 2007 – 2010 | 2007–2010 | Minivan | Benzin | Ön | Avtomat (AT) | 3471/241 | 1 |
| IV | 18 | 2010 – 2017 | 2010–2017 | Minivan | Benzin | Ön | Avtomat (AT) | 3471/248 | 1 |
| IV Restaylinq | 232 | 2013 – 2017 | 2013–2017 | Minivan | Benzin | Ön | Avtomat (AT) | 3471/248 | 1 |
| V (FK8) | 19 | 2017 – 2020 | 2017–2020 | Minivan | Benzin | Ön | Avtomat (AT) | 3471/280 | 1 |
| V Restaylinq | 234 | 2020 – i.z. | 2020–2026 | Minivan | Benzin | Ön | Avtomat (AT) | 3471/280 | 1 |
| V Restaylinq 2 | 264 | 2024 – i.z. | 2024–2026 | Minivan | Benzin | Ön | Avtomat (AT) | 3471/280 | 1 |

### Orthia (id 5927)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1996 – 1997 | 1996–1997 | Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1834/140 | 1 |
| I Restaylinq | 44 | 1997 – 1999 | 1997–1999 | Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1834/140 | 1 |
| I Restaylinq 2 | 241 | 1999 – 2002 | 1999–2002 | Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1972/150 | 1 |

### Partner (id 5928)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1996 – 2006 | 1996–2006 | Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1343/91 | 1 |
| II | 45 | 2006 – 2010 | 2006–2010 | Universal, 5 qapı | Benzin | Ön | Avtomat (AT) | 1496/90 | 1 |

### Passport (id 915)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1993 – 1997 | 1993–1997 | Offroader / SUV, 5 qapı | Benzin | Arxa | Avtomat (AT) | 2559/120 | 1 |
| II | 45 | 1997 – 2002 | 1997–2002 | Offroader / SUV, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 3165/205 | 1 |
| III | 17 | 2019 – 2021 | 2019–2021 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 3471/280 | 1 |
| III Restaylinq | 281 | 2021 – i.z. | 2021–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 3471/280 | 1 |

### Pilot (id 819)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2002 – 2005 | 2002–2005 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 3471/240 | 1 |
| I Restaylinq | 44 | 2005 – 2008 | 2005–2008 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 3471/244 | 1 |
| II | 45 | 2008 – 2011 | 2008–2011 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 3471/249 | 1 |
| II Restaylinq | 46 | 2011 – 2015 | 2011–2015 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 3471/249 | 1 |
| III | 17 | 2015 – 2018 | 2015–2018 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 2997/249 | 1 |
| III Restaylinq | 281 | 2018 – 2022 | 2018–2022 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 2997/249 | 1 |
| IV | 18 | 2022 – i.z. | 2022–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 3471/285 | 1 |

### Prelude (id 98)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1978 – 1982 | 1978–1982 | Kupe | Benzin | Ön | Mexaniki (MT) | 1600/80 | 1 |
| II | 45 | 1983 – 1987 | 1983–1987 | Kupe | Benzin | Ön | Mexaniki (MT) | 1800/101 | 1 |
| III | 17 | 1986 – 1989 | 1986–1989 | Kupe | Benzin | Ön | Mexaniki (MT) | 2000/109 | 1 |
| III Restaylinq | 281 | 1989 – 1992 | 1989–1992 | Kupe | Benzin | Ön | Mexaniki (MT) | 2000/109 | 1 |
| IV | 18 | 1991 – 1996 | 1991–1996 | Kupe | Benzin | Ön | Mexaniki (MT) | 1996/133 | 1 |
| IV Restaylinq | 232 | 1993 – 1996 | 1993–1996 | Kupe | Benzin | Ön | Mexaniki (MT) | 2156/160 | 1 |
| V | 19 | 1996 – 2001 | 1996–2001 | Kupe | Benzin | Ön | Mexaniki (MT) | 1997/133 | 1 |
| VI | 20 | 2025 – i.z. | 2025–2026 | Kupe | Plug-in Hibrid | Ön | Avtomat (Variator) | 1993/200 | 1 |

### Prologue (id 9156)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2024 – 2026 | 2024–2026 | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | -/212, -/220, -/288, -/300 | 4 |

### Quint (id 5929)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1980 – 1984 | 1980–1984 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1600/80 | 1 |
| II | 45 | 1985 – 1989 | 1985–1989 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 1488/76, 1590/100 | 3 |

### Rafaga (id 5930)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1993 – 1997 | 1993–1997 | Sedan | Benzin | Ön | Mexaniki (MT) | 1996/160 | 1 |

### Ridgeline (id 1430)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2005 – 2009 | 2005–2009 | Pikap, ikiqat kabin | Benzin | Tam | Avtomat (AT) | 3471/247 | 1 |
| I Restaylinq | 44 | 2009 – 2014 | 2009–2014 | Pikap, ikiqat kabin | Benzin | Tam | Avtomat (AT) | 3471/250 | 1 |
| II | 45 | 2016 – 2021 | 2016–2021 | Pikap, ikiqat kabin | Benzin | Ön | Avtomat (AT) | 3471/280 | 1 |
| II Restaylinq | 46 | 2021 – i.z. | 2021–2026 | Pikap, ikiqat kabin | Benzin | Tam | Avtomat (AT) | 3471/280 | 1 |

### S-MX (id 5931)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1996 – 2002 | 1996–2002 | Kompakt-Van | Benzin | Ön | Avtomat (AT) | 1973/131 | 1 |

### S2000 (id 97)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (AP1) | 32 | 1999 – 2003 | 1999–2003 | Kabriolet | Benzin | Arxa | Mexaniki (MT) | 1997/240 | 1 |
| I Restaylinq (AP2) | 44 | 2003 – 2009 | 2003–2009 | Rodster | Benzin | Arxa | Mexaniki (MT) | 1997/240 | 1 |

### S500 (id 5932)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1963 – 1964 | 1963–1964 | Kabriolet | Benzin | Arxa | Mexaniki (MT) | 531/45 | 1 |

### S600 (id 5933)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1964 – 1966 | 1964–1966 | Kabriolet | Benzin | Arxa | Mexaniki (MT) | 606/57 | 1 |

### S660 (id 5934)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2015 – 2019 | 2015–2019 | Rodster | Benzin | Arxa | Mexaniki (MT) | 660/64 | 1 |
| I Restaylinq | 44 | 2020 – 2022 | 2020–2022 | Rodster | Benzin | Arxa | Mexaniki (MT) | 658/64 | 1 |

### S7 (id 4787)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2024 – 2026 | 2024–2026 | Offroader / SUV, 5 qapı | Elektro | Tam | Avtomat (Reduktor) | -/476 | 1 |

### Saber (id 5935)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1995 – 1998 | 1995–1998 | Sedan | Benzin | Ön | Avtomat (AT) | 1996/160 | 1 |
| II | 45 | 1998 – 2001 | 1998–2001 | Sedan | Benzin | Ön | Avtomat (AT) | 2495/200 | 1 |
| II Restaylinq | 46 | 2001 – 2003 | 2001–2003 | Sedan | Benzin | Ön | Avtomat (AT) | 2495/200 | 1 |

### Shuttle (id 646)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1994 – 2000 | 1994–2000 | Kompakt-Van | Benzin | Ön | Avtomat (AT) | 2155/150 | 1 |
| II | 45 | 2015 – 2019 | 2015–2019 | Universal, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1496/132 | 1 |
| II Restaylinq | 46 | 2019 – 2022 | 2019–2022 | Universal, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1496/129 | 1 |

### Stepwgn (id 5936)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1996 – 1999 | 1996–1999 | Minivan | Benzin | Ön | Avtomat (AT) | 1972/125 | 1 |
| I Restaylinq | 44 | 1999 – 2001 | 1999–2001 | Minivan | Benzin | Ön | Avtomat (AT) | 1973/128 | 1 |
| II (EP/EP3) | 45 | 2001 – 2003 | 2001–2003 | Minivan | Benzin | Ön | Avtomat (AT) | 1998/160 | 1 |
| II Restaylinq | 46 | 2003 – 2005 | 2003–2005 | Minivan | Benzin | Ön | Avtomat (AT) | 1998/160 | 1 |
| III | 17 | 2005 – 2009 | 2005–2009 | Minivan | Benzin | Ön | Avtomat (AT) | 1998/155 | 1 |
| IV | 18 | 2009 – 2012 | 2009–2012 | Minivan | Benzin | Tam | Avtomat (AT) | 1997/150 | 1 |
| IV Restaylinq | 232 | 2012 – 2015 | 2012–2015 | Minivan | Benzin | Ön | Avtomat (Variator) | 1997/150 | 1 |
| V | 19 | 2015 – 2017 | 2015–2017 | Minivan | Benzin | Tam | Avtomat (AT) | 1496/150 | 1 |
| V Restaylinq | 234 | 2017 – 2022 | 2017–2022 | Minivan | Benzin | Ön | Avtomat (Variator) | 1496/150 | 1 |
| VI | 20 | 2022 – i.z. | 2022–2026 | Minivan | Benzin | Ön | Avtomat (Variator) | 1496/150 | 1 |

### Stream (id 829)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2000 – 2003 | 2000–2003 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1668/125 | 1 |
| I Restaylinq | 44 | 2003 – 2006 | 2003–2006 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1668/125 | 1 |
| II | 45 | 2006 – 2009 | 2006–2009 | Kompakt-Van | Benzin | Ön | Avtomat (AT) | 1799/140 | 1 |
| II Restaylinq | 46 | 2009 – 2014 | 2009–2014 | Kompakt-Van | Benzin | Ön | Avtomat (AT) | 1799/140 | 1 |

### Street (id 5937)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II | 45 | 1988 – 1993 | 1988–1993 | Mikrovan | Benzin | Arxa | Mexaniki (MT) | 547/34 | 1 |
| II Restaylinq | 46 | 1993 – 1998 | 1993–1998 | Mikrovan | Benzin | Arxa | Mexaniki (MT) | 656/38 | 1 |

### That'S (id 5938)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2002 – 2007 | 2002–2007 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (AT) | 656/52 | 1 |

### Today (id 2438)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1985 – 1988 | 1985–1988 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 545/31 | 1 |
| I Restaylinq | 44 | 1988 – 1990 | 1988–1990 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 547/36 | 1 |
| I Restaylinq 2 | 241 | 1990 – 1992 | 1990–1992 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 656/42 | 1 |
| II | 45 | 1993 – 1998 | 1993–1998 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 656/42, 656/48 | 2 |
| II Restaylinq | 46 | 1996 – 1998 | 1996–1998 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 656/48 | 2 |

### Torneo (id 5939)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1997 – 2000 | 1997–2000 | Sedan | Benzin | Ön | Mexaniki (MT) | 1849/140 | 1 |
| I Restaylinq | 44 | 2000 – 2002 | 2000–2002 | Sedan | Benzin | Ön | Mexaniki (MT) | 1849/140 | 1 |

### UR-V (id 5940)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I Restaylinq | 44 | 2020 – 2023 | 2020–2023 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1498/193 | 1 |
| I Restaylinq 2 | 241 | 2023 – i.z. | 2023–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1498/188 | 1 |

### Vamos (id 5942)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II | 45 | 1999 – 2001 | 1999–2001 | Minivan | Benzin | Arxa | Mexaniki (MT) | 656/46 | 1 |
| II Restaylinq | 46 | 2001 – 2007 | 2001–2007 | Minivan | Benzin | Arxa | Mexaniki (MT) | 656/46 | 1 |
| II Restaylinq 2 | 449 | 2007 – 2018 | 2007–2018 | Minivan | Benzin | Arxa | Mexaniki (MT) | 656/45 | 1 |

### VE-1 (id 5941)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2018 – i.z. | 2018–2026 | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | -/163 | 1 |

### Vezel (id 5943)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2013 – 2021 | 2013–2021 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1496/130 | 1 |
| I Restaylinq | 44 | 2018 – 2022 | 2018–2022 | Offroader / SUV, 5 qapı | Hibrid | Ön | Avtomat (Variator) | 1497/131 | 1 |
| II | 45 | 2021 – i.z. | 2021–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1496/118 | 1 |
| II Restaylinq | 46 | 2024 – i.z. | 2024–2026 | Offroader / SUV, 5 qapı | Hibrid | Ön | Avtomat (Variator) | 1497/106 | 1 |

### Vigor (id 5944)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| III | 17 | 1989 – 1998 | 1989–1998 | Sedan | Benzin | Ön | Mexaniki (MT) | 1996/160 | 1 |

### WR-V (id 8168)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2017 – 2020 | 2017–2020 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1198/90 | 1 |
| I Restaylinq | 44 | 2020 – 2022 | 2020–2022 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1198/90 | 1 |
| II | 45 | 2022 – i.z. | 2022–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1498/121 | 1 |
| III | 17 | 2023 – i.z. | 2023–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1496/118 | 1 |

### X-NV (id 5945)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2019 – 2022 | 2019–2022 | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | -/163 | 1 |

### XR-V (id 5946)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2014 – 2019 | 2014–2019 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1496/131 | 1 |
| I Restaylinq | 44 | 2019 – 2022 | 2019–2022 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1496/131 | 1 |

### Ye P7 (id 9158)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2025 – i.z. | 2025–2026 | Offroader / SUV, 5 qapı | Elektro | Arxa | Avtomat (Reduktor) | -/272 | 1 |

### Z (id 5947)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1998 – 2002 | 1998–2002 | Hetçbek, 3 qapı | Benzin | Tam | Avtomat (AT) | 656/52 | 1 |

### Zest (id 5949)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2006 – 2012 | 2006–2012 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (AT) | 658/52 | 1 |

### ZR-V (id 5948)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2022 – i.z. | 2022–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1496/178 | 1 |

## Tarixçə

Bax: [AGENT-LOG.md](AGENT-LOG.md).
