# Mitsubishi (make id 6) — bilik faylı

_Sahib: `catalog-make-others`. Yenilənib 2026-10-19. Mənbə: shard `vehicle-generations/6.json` (son import 2026-07-12), `vehicle-catalog.json`, DB (`vehicle_*`), localhost API. Mənbə saytına bu sessiya sorğu göndərilməyib._

## Xülasə

- Mənbədə elan sayı (adCount): **518**; bizim elanlar: **1**
- Kataloq modelləri: **93**; nəsil datası olan: **94** (örtük 100%, səviyyə ok)
- Nəsil: 298, modifikasiya: 396
- Uyğunluq (mərkəzi yoxlayıcı): yoxlanmayıb (mərkəzi yoxlayıcı növbəsində)

## Xüsusiyyətlər, məlum problemlər, qərarlar

- Son import Mitsubishi-yə toxunmayıb (shard HEAD ilə eyni, yalnız media).
- B1: Colt gen id 20 (`VI (Z20)` 2002–2009 və `VI (Z30)` 2002–2004) və gen id 21 (`VI Restaylinq (Z20)` 2004–2008 və `VI Restaylinq (Z30)` 2008–2011). DB yalnız Z20-ləri saxlayıb; Z30-ların modifikasiyaları Z20-yə qarışıb. Repro: `GET /api/vehicle/makes/6/models/341/profile?year=2004&generationId=21` → sayt `Avtomat (Variator)+Mexaniki (MT)`, `Tam+Ön`, 3 və 5 qapı hetçbek verir; JSON-da bu nəsil yalnız Variator/Tam/5 qapı.
- L400 (5690): JSON-da 1 nəsil (Furqon/Minivan) var, DB-də yoxdur → saytda il siyahısı boşdur.
- B5 (canlı yoxlama lazımdır): bizim elan #121 Pajero Sport 2021 Dizel 2.4/181 a.g.; kataloq Pajero Sport III (2015–2021) yalnız `Benzin 3.0/209` verir — dizel modifikasiyası yoxdur. Ehtimal: importer hər ban×yanacaq×qutu üçün 1 modifikasiya götürüb və ya kəşf natamamdır.

## Picker: kurasiya olunmuş populyar sıra və qruplar

1. **Pajero** (model id 212)
2. **L200** (model id 214)
3. **Outlander** (model id 213)
4. **Pajero io** (model id 506)

## Son importun (işçi ağac vs HEAD) dəyişiklikləri


## Sayt (DB) ilə JSON fərqi — B2 (sayt DB-dən oxuyur, backfill yalnız insert edir)

- Təsirlənən modellər (2): Colt, L400
- Yalnız JSON-da olan modellər (saytda nəsil yoxdur): L400 (5690)
- Yalnız JSON-da olan nəsillər: Colt / VI Restaylinq (Z30) 2008 – 2011; Colt / VI (Z30) 2002 – 2004
- Yalnız DB-də olan nəsillər: —
- İl fərqi: —
- Modifikasiya: JSON-da olub saytda olmayan 0, saytda olub JSON-da olmayan 3

## B6 — heç bir nəslin örtmədiyi illər (model daxilində)

Çoxu real istehsal fasiləsidir; qrup (seriya) modellərində qrup profili boşluğu örtə bilər. Mənbə ilə canlı yoxlanmalıdır.

- Airtrek (`6:951`): 2009–2020 (12 il)
- Challenger (`6:1053`): 2009–2012 (4 il)
- Colt (`6:341`): 2013–2022 (10 il)
- Delica (`6:984`): 2008–2010 (3 il)
- Dignity (`6:5681`): 2002–2011 (10 il)
- Lancer (`6:211`): 1977–1978 (2 il)
- Magna (`6:1063`): 1999–2002 (4 il)
- Mirage (`6:2162`): 2004–2011 (8 il)
- Montero Sport (`6:5697`): 2009–2014 (6 il)
- Outlander Sport (`6:3410`): 2020–2022 (3 il)
- Proudia (`6:5700`): 2002–2011 (10 il)
- RVR (`6:814`): 2003–2009 (7 il)
- Sapporo (`6:5702`): 1985–1986 (2 il)
- Space Star (`6:2379`): 2006–2011 (6 il)
- Toppo (`6:5708`): 2005–2007 (3 il)
- Town Box (`6:5711`): 2012–2013 (2 il)

## Modellər

| Model | ID | Qrup | Bizim elan | Nəsil | İllər | B1 təkrar id |
|---|---|---|---|---|---|---|
| 3000 GT | 5667 |  |  | 3 | 1990–2001 |  |
| 500 | 5668 |  |  | 1 | 1960–1962 |  |
| Airtrek | 951 |  |  | 3 | 2001–2023 |  |
| Aspire | 5669 |  |  | 1 | 1998–2003 |  |
| ASX | 1047 |  |  | 6 | 2010–2026 |  |
| Attrage | 2163 |  |  | 2 | 2013–2026 |  |
| Bravo | 5670 |  |  | 2 | 1989–1999 |  |
| Carisma | 610 |  |  | 2 | 1995–2004 |  |
| Celeste | 5671 |  |  | 1 | 1975–1981 |  |
| Challenger | 1053 |  |  | 3 | 1996–2015 |  |
| Chariot | 1013 |  |  | 4 | 1983–2003 |  |
| Chariot Grandis | 5672 |  |  | 2 | 1997–2003 |  |
| Colt | 341 |  |  | 11 | 1978–2026 | 20, 21 |
| Colt Plus | 5673 |  |  | 2 | 2004–2012 |  |
| Cordia | 5674 |  |  | 1 | 1982–1990 |  |
| Debonair | 5675 |  |  | 2 | 1986–1999 |  |
| Delica | 984 |  |  | 7 | 1979–2019 |  |
| Delica D:2 | 5676 |  |  | 5 | 2011–2026 |  |
| Delica D:3 | 5677 |  |  | 1 | 2011–2019 |  |
| Delica D:5 | 5678 |  |  | 2 | 2007–2026 |  |
| Delica Mini | 5679 |  |  | 1 | 2022–2026 |  |
| Destinator | 9309 |  |  | 1 | 2026–2026 |  |
| Diamante | 5680 |  |  | 4 | 1990–2005 |  |
| Dignity | 5681 |  |  | 2 | 1999–2016 |  |
| Dingo | 5682 |  |  | 2 | 1998–2003 |  |
| Dion | 5683 |  |  | 2 | 2000–2005 |  |
| Eclipse | 509 |  |  | 7 | 1989–2011 |  |
| Eclipse Cross | 3424 |  |  | 2 | 2017–2026 |  |
| eK Active | 5715 |  |  | 1 | 2004–2006 |  |
| eK Classic | 5716 |  |  | 1 | 2003–2005 |  |
| eK Custom | 5717 |  |  | 2 | 2013–2019 |  |
| eK Space | 5718 |  |  | 4 | 2014–2026 |  |
| eK Sport | 5719 |  |  | 2 | 2002–2013 |  |
| eK Wagon | 5720 |  |  | 7 | 2001–2026 |  |
| eK X EV | 5721 |  |  | 1 | 2022–2026 |  |
| Emeraude | 5684 |  |  | 1 | 1992–1996 |  |
| Endeavor | 1060 |  |  | 2 | 2003–2011 |  |
| Eterna | 615 |  |  | 4 | 1983–1996 |  |
| Expo | 5685 |  |  | 1 | 1992–1995 |  |
| Freeca | 5686 |  |  | 1 | 1997–2009 |  |
| FTO | 1280 |  |  | 2 | 1994–2001 |  |
| Galant | 3 |  |  | 12 | 1976–2012 |  |
| Galant Fortis | 5688 |  |  | 1 | 2007–2015 |  |
| Grandis | 547 |  |  | 2 | 2003–2011 |  |
| GTO | 5687 |  |  | 3 | 1990–2005 |  |
| i | 5722 |  |  | 1 | 2006–2013 |  |
| i-MiEV | 5723 |  |  | 2 | 2009–2021 |  |
| Jeep J | 5689 |  |  | 1 | 1953–1998 |  |
| L200 | 214 |  |  | 10 | 1979–2026 |  |
| L300 | 215 |  |  | 2 | 1979–1999 |  |
| Lancer | 211 |  |  | 14 | 1973–2017 |  |
| Lancer Cargo | 4420 |  |  | 3 | 2003–2019 |  |
| Lancer Cedia | 5691 |  |  | 1 | 2000–2003 |  |
| Lancer Evolution | 4419 |  |  | 10 | 1992–2016 |  |
| Lancer Ralliart | 5692 |  |  | 3 | 2003–2011 |  |
| Legnum | 5693 |  |  | 2 | 1996–2002 |  |
| Libero | 5694 |  |  | 2 | 1992–2003 |  |
| Magna | 1063 |  |  | 2 | 1996–2005 |  |
| Minica | 5695 |  |  | 4 | 1984–2011 |  |
| Minicab | 5696 |  |  | 8 | 1966–2026 |  |
| Mirage | 2162 |  |  | 10 | 1978–2026 |  |
| Montero | 654 |  |  | 4 | 1991–2022 |  |
| Montero Sport | 5697 |  |  | 3 | 1996–2026 |  |
| Nativa | 546 |  |  | 1 | 2008–2015 |  |
| Outlander | 213 |  |  | 9 | 2002–2026 |  |
| Outlander Sport | 3410 |  |  | 4 | 2010–2026 |  |
| Pajero | 212 |  |  | 8 | 1982–2022 |  |
| Pajero io | 506 |  |  | 2 | 1998–2007 |  |
| Pajero Junior | 5698 |  |  | 1 | 1995–1998 |  |
| Pajero Mini | 494 |  |  | 3 | 1994–2012 |  |
| Pajero Pinin | 216 |  |  | 1 | 1998–2006 |  |
| Pajero Sport | 3420 |  | 1 | 5 | 1998–2021 |  |
| Pistachio | 5699 |  |  | 1 | 1999–2000 |  |
| Proudia | 5700 |  |  | 2 | 1999–2016 |  |
| Raider | 5701 |  |  | 1 | 2006–2009 |  |
| RVR | 814 |  |  | 8 | 1991–2024 |  |
| Sapporo | 5702 |  |  | 2 | 1978–1990 |  |
| Savrin | 5703 |  |  | 2 | 2001–2014 |  |
| Sigma | 5704 |  |  | 1 | 1990–1996 |  |
| Space Gear | 5705 |  |  | 2 | 1994–2007 |  |
| Space Runner | 794 |  |  | 1 | 1999–2002 |  |
| Space Star | 2379 |  |  | 4 | 1998–2020 |  |
| Space Wagon | 586 |  |  | 3 | 1983–2004 |  |
| Starion | 5706 |  |  | 2 | 1985–1990 |  |
| Strada | 5707 |  |  | 4 | 1991–1999 |  |
| Toppo | 5708 |  |  | 3 | 1990–2013 |  |
| Toppo BJ | 5709 |  |  | 2 | 1998–2003 |  |
| Toppo BJ Wide | 5710 |  |  | 1 | 1999–2001 |  |
| Town Box | 5711 |  |  | 5 | 1999–2026 |  |
| Tredia | 5712 |  |  | 1 | 1982–1987 |  |
| Triton | 5713 |  |  | 4 | 2006–2026 |  |
| Xpander | 3960 |  |  | 1 | 2017–2022 |  |
| Xpander Cross | 5714 |  |  | 2 | 2019–2026 |  |

## Model × nəsil detalları

### 3000 GT (id 5667)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1990 – 1994 | 1990–1994 | Kupe | Benzin | Ön | Mexaniki (MT) | 2972/225 | 1 |
| II | 45 | 1994 – 1998 | 1994–1998 | Kabriolet, Kupe | Benzin | Ön | Mexaniki (MT) | 2972/162, 2972/320 | 2 |
| II Restaylinq | 46 | 1998 – 2001 | 1998–2001 | Kupe | Benzin | Tam | Mexaniki (MT) | 2972/286 | 1 |

### 500 (id 5668)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1960 – 1962 | 1960–1962 | Sedan | Benzin | Arxa | Mexaniki (MT) | 493/21 | 1 |

### Airtrek (id 951)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2001 – 2008 | 2001–2008 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1997/126 | 1 |
| I Restaylinq | 44 | 2002 – 2005 | 2002–2005 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1997/126 | 1 |
| II | 45 | 2021 – 2023 | 2021–2023 | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | -/185 | 1 |

### Aspire (id 5669)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1998 – 2003 | 1998–2003 | Sedan | Benzin | Ön | Avtomat (AT) | 1834/135 | 1 |

### ASX (id 1047)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2010 – 2013 | 2010–2013 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1590/117 | 1 |
| I Restaylinq | 44 | 2012 – 2016 | 2012–2016 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1590/117 | 1 |
| I Restaylinq 2 | 241 | 2016 – 2020 | 2016–2020 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1590/117 | 1 |
| I Restaylinq 3 | 292 | 2019 – i.z. | 2019–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1590/117 | 1 |
| II | 45 | 2023 – 2024 | 2023–2024 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 999/91 | 1 |
| II Restaylinq | 46 | 2024 – i.z. | 2024–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 999/91 | 1 |

### Attrage (id 2163)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2013 – 2019 | 2013–2019 | Sedan | Benzin | Ön | Mexaniki (MT) | 1193/80 | 1 |
| I Restaylinq | 44 | 2019 – i.z. | 2019–2026 | Sedan | Benzin | Ön | Mexaniki (MT) | 1193/80 | 1 |

### Bravo (id 5670)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1989 – 1990 | 1989–1990 | Minivan | Benzin | Arxa | Mexaniki (MT) | 548/30 | 1 |
| II | 45 | 1991 – 1999 | 1991–1999 | Minivan | Benzin | Arxa | Mexaniki (MT) | 657/42 | 1 |

### Carisma (id 610)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1995 – 1999 | 1995–1999 | Liftbek, Sedan | Benzin | Ön | Mexaniki (MT) | 1597/90 | 2 |
| I Restaylinq | 44 | 1999 – 2004 | 1999–2004 | Liftbek, Sedan | Benzin | Ön | Mexaniki (MT) | 1299/82, 1597/90 | 2 |

### Celeste (id 5671)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1975 – 1981 | 1975–1981 | Hetçbek, 3 qapı | Benzin | Arxa | Mexaniki (MT) | 1597/73 | 1 |

### Challenger (id 1053)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1996 – 2000 | 1996–2000 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 2972/185 | 1 |
| I Restaylinq | 44 | 1999 – 2008 | 1999–2008 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 3496/245 | 1 |
| II Restaylinq | 46 | 2013 – 2015 | 2013–2015 | Offroader / SUV, 5 qapı | Dizel | Tam | Mexaniki (MT) | 2477/178 | 1 |

### Chariot (id 1013)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1983 – 1991 | 1983–1991 | Minivan | Benzin | Ön | Mexaniki (MT) | 1755/85 | 1 |
| II | 45 | 1991 – 1997 | 1991–1997 | Minivan | Benzin | Ön | Mexaniki (MT) | 1997/105 | 1 |
| II Restaylinq | 46 | 1994 – 1997 | 1994–1997 | Minivan | Benzin | Ön | Mexaniki (MT) | 1997/135 | 1 |
| III | 17 | 1997 – 2003 | 1997–2003 | Minivan | Benzin | Ön | Mexaniki (MT) | 1997/135 | 1 |

### Chariot Grandis (id 5672)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1997 – 2000 | 1997–2000 | Minivan | Benzin | Ön | Avtomat (AT) | 2350/165 | 1 |
| I Restaylinq | 44 | 2000 – 2003 | 2000–2003 | Minivan | Benzin | Ön | Avtomat (AT) | 2350/165 | 1 |

### Colt (id 341)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (A150) | 32 | 1978 – 1984 | 1978–1984 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1200/55 | 2 |
| II (C10) | 45 | 1984 – 1988 | 1984–1988 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1198/60, 1200/55 | 2 |
| III (C50) | 17 | 1988 – 1992 | 1988–1992 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1299/60 | 1 |
| IV (CA0) | 18 | 1992 – 1996 | 1992–1996 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1299/75 | 1 |
| V (CJ) | 19 | 1995 – 2003 | 1995–2003 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1299/75 | 1 |
| VI (Z20) | 20 | 2002 – 2009 | 2002–2009 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kabriolet, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1124/75, 1332/92, 1499/109 | 4 |
| VI (Z30) | 20 | 2002 – 2004 | 2002–2004 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1343/90 | 1 |
| VI Restaylinq (Z20) | 21 | 2004 – 2008 | 2004–2008 | Hetçbek, 5 qapı | Benzin | Tam | Avtomat (Variator) | 1332/91 | 1 |
| VI Restaylinq (Z30) | 21 | 2008 – 2011 | 2008–2011 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1499/109 | 2 |
| VI Restaylinq 2 (Z20) | 2235 | 2008 – 2012 | 2008–2012 | Hetçbek, 5 qapı | Benzin | Tam | Avtomat (Variator) | 1332/91 | 1 |
| VII | 22 | 2023 – i.z. | 2023–2026 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 999/67 | 1 |

### Colt Plus (id 5673)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| VI | 20 | 2004 – 2006 | 2004–2006 | Universal, 5 qapı | Benzin | Tam | Avtomat (Variator) | 1499/102 | 1 |
| VI Restaylinq | 21 | 2006 – 2012 | 2006–2012 | Universal, 5 qapı | Benzin | Tam | Avtomat (Variator) | 1332/91 | 1 |

### Cordia (id 5674)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1982 – 1990 | 1982–1990 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1597/75 | 1 |

### Debonair (id 5675)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II | 45 | 1986 – 1992 | 1986–1992 | Sedan | Benzin | Ön | Avtomat (AT) | 1998/105 | 1 |
| III | 17 | 1992 – 1999 | 1992–1999 | Sedan | Benzin | Ön | Avtomat (AT) | 2972/150 | 1 |

### Delica (id 984)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II | 45 | 1979 – 1986 | 1979–1986 | Furqon, Minivan | Benzin | Arxa | Mexaniki (MT) | 1439/80 | 2 |
| III | 17 | 1986 – 1999 | 1986–1999 | Furqon, Minivan | Benzin | Arxa | Mexaniki (MT) | 1997/91 | 2 |
| III Restaylinq | 281 | 1990 – 1997 | 1990–1997 | Minivan | Benzin | Arxa | Mexaniki (MT) | 1997/91 | 1 |
| IV | 18 | 1994 – 2007 | 1994–2007 | Furqon, Minivan | Benzin | Arxa, Tam | Mexaniki (MT) | 1789/86, 1789/95 | 2 |
| III Restaylinq 2 | 296 | 1997 – 1999 | 1997–1999 | Minivan | Dizel | Tam | Mexaniki (MT) | 2476/85 | 1 |
| IV Restaylinq | 232 | 1997 – 2007 | 1997–2007 | Minivan | Benzin | Arxa | Mexaniki (MT) | 1998/100 | 1 |
| V | 19 | 2011 – 2019 | 2011–2019 | Minivan | Benzin | Ön | Mexaniki (MT) | 1598/109 | 1 |

### Delica D:2 (id 5676)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2011 – 2013 | 2011–2013 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1242/91 | 1 |
| I Restaylinq | 44 | 2013 – 2015 | 2013–2015 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1242/91 | 1 |
| II | 45 | 2015 – 2020 | 2015–2020 | Hetçbek, 5 qapı | Hibrid | Ön | Avtomat (Robot) | 1242/91 | 1 |
| II Restaylinq | 46 | 2018 – 2020 | 2018–2020 | Hetçbek, 5 qapı | Hibrid | Ön | Avtomat (Robot) | 1242/91 | 1 |
| III | 17 | 2020 – i.z. | 2020–2026 | Hetçbek, 5 qapı | Hibrid | Ön | Avtomat (Variator) | 1242/91 | 1 |

### Delica D:3 (id 5677)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2011 – 2019 | 2011–2019 | Minivan | Benzin | Ön | Avtomat (AT) | 1597/109 | 1 |

### Delica D:5 (id 5678)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2007 – 2019 | 2007–2019 | Minivan | Benzin | Ön | Avtomat (Variator) | 1998/150 | 1 |
| I Restaylinq | 44 | 2018 – i.z. | 2018–2026 | Minivan | Dizel | Tam | Avtomat (AT) | 2267/145 | 1 |

### Delica Mini (id 5679)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2022 – i.z. | 2022–2026 | Minivan | Hibrid | Ön | Avtomat (Variator) | 659/52 | 1 |

### Destinator (id 9309)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2026 – i.z. | 2026–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1499/163 | 1 |

### Diamante (id 5680)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1990 – 1997 | 1990–1997 | Sedan, Universal, 5 qapı | Benzin | Ön | Avtomat (AT), Mexaniki (MT) | 1998/125, 2972/165 | 2 |
| I Restaylinq | 44 | 1992 – 1994 | 1992–1994 | Sedan | Benzin | Ön | Mexaniki (MT) | 1998/145 | 1 |
| II | 45 | 1995 – 2005 | 1995–2005 | Sedan, Universal, 5 qapı | Benzin | Ön | Avtomat (AT) | 2498/170, 2972/200 | 2 |
| II Restaylinq | 46 | 1997 – 2005 | 1997–2005 | Sedan | Benzin | Ön | Avtomat (AT) | 2498/170 | 1 |

### Dignity (id 5681)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II | 45 | 2012 – 2016 | 2012–2016 | Sedan | Hibrid | Arxa | Avtomat (AT) | 3500/306 | 1 |
| I | 32 | 1999 – 2001 | 1999–2001 | Sedan | Benzin | Ön | Avtomat (AT) | 4500/280 | 1 |

### Dingo (id 5682)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1998 – 2003 | 1998–2003 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (AT) | 1298/80 | 1 |
| I Restaylinq | 44 | 2000 – 2003 | 2000–2003 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (AT) | 1298/80 | 1 |

### Dion (id 5683)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2000 – 2005 | 2000–2005 | Minivan | Benzin | Ön | Avtomat (AT) | 1834/165 | 1 |
| I Restaylinq | 44 | 2000 – 2005 | 2000–2005 | Minivan | Benzin | Ön | Avtomat (AT) | 1834/165 | 1 |

### Eclipse (id 509)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1989 – 1995 | 1989–1995 | Kupe | Benzin | Ön | Mexaniki (MT) | 1755/93 | 1 |
| II | 45 | 1994 – 1999 | 1994–1999 | Kabriolet, Kupe | Benzin | Ön | Avtomat (AT), Mexaniki (MT) | 1997/145, 1997/220 | 2 |
| II Restaylinq | 46 | 1997 – 1999 | 1997–1999 | Kabriolet, Kupe | Benzin | Ön | Avtomat (AT) | 1997/220 | 2 |
| III | 17 | 1999 – 2005 | 1999–2005 | Kabriolet, Kupe | Benzin | Ön | Mexaniki (MT) | 2351/149 | 2 |
| III Restaylinq | 281 | 2003 – 2006 | 2003–2006 | Kabriolet, Kupe | Benzin | Ön | Avtomat (AT) | 2350/144 | 2 |
| IV | 18 | 2005 – 2008 | 2005–2008 | Kabriolet, Kupe | Benzin | Ön | Mexaniki (MT) | 2378/162 | 2 |
| IV Restaylinq | 232 | 2008 – 2011 | 2008–2011 | Kabriolet, Kupe | Benzin | Ön | Mexaniki (MT) | 2378/162 | 2 |

### Eclipse Cross (id 3424)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2017 – 2020 | 2017–2020 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1499/150 | 1 |
| I Restaylinq | 44 | 2020 – i.z. | 2020–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1498/150 | 1 |

### eK Active (id 5715)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2004 – 2006 | 2004–2006 | Mikrovan | Benzin | Ön | Avtomat (AT) | 657/50 | 1 |

### eK Classic (id 5716)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2003 – 2005 | 2003–2005 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (AT) | 657/50 | 1 |

### eK Custom (id 5717)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2013 – 2015 | 2013–2015 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 658/49 | 1 |
| I Restaylinq | 44 | 2015 – 2019 | 2015–2019 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 658/49 | 1 |

### eK Space (id 5718)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2014 – 2016 | 2014–2016 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 658/49 | 1 |
| I Restaylinq | 44 | 2016 – 2020 | 2016–2020 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 658/49 | 1 |
| II | 45 | 2020 – 2024 | 2020–2024 | Hetçbek, 5 qapı | Hibrid | Ön | Avtomat (Variator) | 659/52 | 1 |
| II Restaylinq | 46 | 2023 – i.z. | 2023–2026 | Hetçbek, 5 qapı | Hibrid | Ön | Avtomat (Variator) | 659/52 | 1 |

### eK Sport (id 5719)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2002 – 2006 | 2002–2006 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (AT) | 657/50 | 1 |
| I Restaylinq | 44 | 2006 – 2013 | 2006–2013 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (AT) | 657/50 | 1 |

### eK Wagon (id 5720)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2001 – 2006 | 2001–2006 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 657/50 | 1 |
| I Restaylinq | 44 | 2004 – 2006 | 2004–2006 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 657/50 | 1 |
| II | 45 | 2006 – 2013 | 2006–2013 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 657/50 | 1 |
| II Restaylinq | 46 | 2008 – 2013 | 2008–2013 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 657/50 | 1 |
| III | 17 | 2013 – 2015 | 2013–2015 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 659/49 | 1 |
| III Restaylinq | 281 | 2014 – 2020 | 2014–2020 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 659/49 | 1 |
| IV | 18 | 2019 – i.z. | 2019–2026 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 659/52 | 1 |

### eK X EV (id 5721)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2022 – i.z. | 2022–2026 | Hetçbek, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | -/64 | 1 |

### Emeraude (id 5684)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1992 – 1996 | 1992–1996 | Sedan | Benzin | Ön | Mexaniki (MT) | 1834/110 | 1 |

### Endeavor (id 1060)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2003 – 2011 | 2003–2011 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 3828/218 | 1 |
| I Restaylinq | 44 | 2009 – 2011 | 2009–2011 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 3828/225 | 1 |

### Eterna (id 615)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| III | 17 | 1983 – 1990 | 1983–1990 | Sedan | Benzin | Ön | Mexaniki (MT) | 1597/75 | 1 |
| IV | 18 | 1988 – 1992 | 1988–1992 | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 1755/85, 1836/135 | 2 |
| V | 19 | 1992 – 1994 | 1992–1994 | Sedan | Benzin | Ön | Mexaniki (MT) | 1834/110 | 1 |
| V Restaylinq | 234 | 1994 – 1996 | 1994–1996 | Sedan | Benzin | Ön | Mexaniki (MT) | 1834/110 | 1 |

### Expo (id 5685)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1992 – 1995 | 1992–1995 | Minivan | Benzin | Ön | Mexaniki (MT) | 1834/115 | 1 |

### Freeca (id 5686)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1997 – 2009 | 1997–2009 | Minivan | Benzin | Arxa | Avtomat (AT) | 1584/98 | 1 |

### FTO (id 1280)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1994 – 1997 | 1994–1997 | Kupe | Benzin | Ön | Mexaniki (MT) | 1834/125 | 1 |
| I Restaylinq | 44 | 1997 – 2001 | 1997–2001 | Kupe | Benzin | Ön | Mexaniki (MT) | 1834/125 | 1 |

### Galant (id 3)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| III | 17 | 1976 – 1980 | 1976–1980 | Sedan, Universal, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 1597/75 | 2 |
| IV | 18 | 1980 – 1987 | 1980–1987 | Sedan, Universal, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 1597/75 | 2 |
| V | 19 | 1983 – 1990 | 1983–1990 | Sedan | Benzin | Ön | Mexaniki (MT) | 1597/75 | 1 |
| VI | 20 | 1987 – 1994 | 1987–1994 | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 1597/79, 1800/86 | 2 |
| VI Restaylinq | 21 | 1989 – 1992 | 1989–1992 | Sedan | Benzin | Ön | Mexaniki (MT) | 1597/79 | 1 |
| VII | 22 | 1992 – 1997 | 1992–1997 | Liftbek, Sedan | Benzin | Ön | Mexaniki (MT) | 1834/110, 1834/116 | 2 |
| VII Restaylinq | 23 | 1994 – 1996 | 1994–1996 | Sedan | Benzin | Ön | Mexaniki (MT) | 1834/110 | 1 |
| VIII | 24 | 1996 – 1999 | 1996–1999 | Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1834/150, 1997/136 | 2 |
| VIII Restaylinq | 25 | 1998 – 2006 | 1998–2006 | Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1834/135, 1997/137 | 2 |
| IX | 213 | 2003 – 2006 | 2003–2006 | Sedan | Benzin | Ön | Avtomat (AT) | 2378/158 | 1 |
| IX Restaylinq | 344 | 2006 – 2008 | 2006–2008 | Sedan | Benzin | Ön | Avtomat (AT) | 2378/158 | 1 |
| IX Restaylinq 2 | 9369 | 2008 – 2012 | 2008–2012 | Sedan | Benzin | Ön | Avtomat (AT) | 2378/160 | 1 |

### Galant Fortis (id 5688)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2007 – 2015 | 2007–2015 | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Avtomat (Variator) | 1798/139 | 2 |

### Grandis (id 547)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2003 – 2011 | 2003–2011 | Minivan | Benzin | Ön | Mexaniki (MT) | 2378/165 | 1 |
| I Restaylinq | 44 | 2005 – 2009 | 2005–2009 | Minivan | Benzin | Ön | Avtomat (AT) | 2378/165 | 1 |

### GTO (id 5687)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (Z16A) | 32 | 1990 – 1993 | 1990–1993 | Kupe | Benzin | Ön | Mexaniki (MT) | 2972/225 | 1 |
| II (Z15A) | 45 | 1993 – 1998 | 1993–1998 | Kupe | Benzin | Ön | Mexaniki (MT) | 2972/225 | 1 |
| II Restaylinq (Z15AM) | 46 | 1998 – 2005 | 1998–2005 | Kupe | Benzin | Ön | Mexaniki (MT) | 2972/225 | 1 |

### i (id 5722)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2006 – 2013 | 2006–2013 | Hetçbek, 5 qapı | Benzin | Arxa | Avtomat (AT) | 659/52 | 1 |

### i-MiEV (id 5723)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (HA) | 32 | 2009 – 2021 | 2009–2021 | Hetçbek, 5 qapı | Elektro | Arxa | Avtomat (Reduktor) | -/41 | 1 |
| I Restaylinq (HD) | 44 | 2018 – 2021 | 2018–2021 | Hetçbek, 5 qapı | Elektro | Arxa | Avtomat (Reduktor) | -/64 | 1 |

### Jeep J (id 5689)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1953 – 1998 | 1953–1998 | Offroader / SUV, 3 qapı | Benzin | Tam | Mexaniki (MT) | 1995/100 | 1 |

### L200 (id 214)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1979 – 1981 | 1979–1981 | Pikap, tək kabin | Benzin | Arxa | Mexaniki (MT) | 1597/73 | 1 |
| I Restaylinq | 44 | 1981 – 1986 | 1981–1986 | Pikap, tək kabin | Benzin | Arxa | Mexaniki (MT) | 1597/73 | 1 |
| II | 45 | 1986 – 1996 | 1986–1996 | Pikap, ikiqat kabin, Pikap, tək kabin | Benzin | Arxa | Mexaniki (MT) | 1996/92 | 2 |
| III | 17 | 1996 – 2006 | 1996–2006 | Pikap, bir yarım kabin, Pikap, ikiqat kabin, Pikap, tək kabin | Benzin, Dizel | Arxa, Tam | Mexaniki (MT) | 1997/95, 2351/132, 2477/75 | 3 |
| III Restaylinq | 281 | 2004 – 2006 | 2004–2006 | Pikap, bir yarım kabin, Pikap, ikiqat kabin | Benzin | Arxa, Tam | Mexaniki (MT) | 1997/95, 2351/132 | 2 |
| IV | 18 | 2006 – 2014 | 2006–2014 | Pikap, bir yarım kabin, Pikap, ikiqat kabin, Pikap, tək kabin | Benzin, Dizel | Arxa, Tam | Mexaniki (MT) | 2350/139, 2351/132, 2477/136 | 3 |
| IV Restaylinq | 232 | 2013 – 2015 | 2013–2015 | Pikap, ikiqat kabin | Dizel | Tam | Mexaniki (MT) | 2477/136 | 1 |
| V | 19 | 2015 – 2019 | 2015–2019 | Pikap, bir yarım kabin, Pikap, ikiqat kabin | Dizel | Tam | Mexaniki (MT) | 2442/154 | 2 |
| V Restaylinq | 234 | 2018 – 2023 | 2018–2023 | Pikap, bir yarım kabin, Pikap, ikiqat kabin | Dizel | Tam | Mexaniki (MT) | 2442/137 | 2 |
| VI | 20 | 2023 – i.z. | 2023–2026 | Pikap, ikiqat kabin, Pikap, tək kabin | Dizel | Arxa | Mexaniki (MT) | 2442/150 | 2 |

### L300 (id 215)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1979 – 1986 | 1979–1986 | Furqon, Minivan | Dizel | Arxa | Mexaniki (MT) | 2346/75 | 2 |
| II | 45 | 1986 – 1999 | 1986–1999 | Furqon, Minivan | Benzin | Arxa | Mexaniki (MT) | 1997/91 | 2 |

### L400 (id 5690)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1995 – 2006 | 1995–2006 | Furqon, Minivan | Benzin | Arxa | Mexaniki (MT) | 1997/113, 2351/122 | 2 |

### Lancer (id 211)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (A70) | 32 | 1973 – 1976 | 1973–1976 | Hetçbek, 3 qapı, Kupe, Sedan, Universal, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 1188/70, 1597/73 | 4 |
| II (EX) | 45 | 1979 – 1987 | 1979–1987 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1200/54 | 1 |
| III (Fiore I) | 17 | 1982 – 1983 | 1982–1983 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1200/55 | 1 |
| IV (Fiore II) | 18 | 1983 – 1988 | 1983–1988 | Sedan, Universal, 5 qapı | Benzin | Arxa, Ön | Mexaniki (MT) | 1200/55, 1298/73 | 2 |
| V (CA) | 19 | 1988 – 1991 | 1988–1991 | Hetçbek, 5 qapı, Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1298/67, 1299/60, 1468/70 | 3 |
| VI (CB, CD) | 20 | 1991 – 2000 | 1991–2000 | Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1299/75, 1597/113 | 2 |
| VII (CK, CM) | 22 | 1995 – 2003 | 1995–2003 | Sedan | Benzin | Ön | Mexaniki (MT) | 1299/75 | 1 |
| VIII (CK, CM) | 24 | 1997 – 2001 | 1997–2001 | Sedan | Benzin | Ön | Mexaniki (MT) | 1298/75 | 1 |
| IX (CS) | 213 | 2000 – 2007 | 2000–2007 | Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1299/75, 1584/98 | 2 |
| IX Restaylinq (CS) | 344 | 2003 – 2005 | 2003–2005 | Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1298/82, 1584/98 | 2 |
| IX Restaylinq 2 (CS) | 9369 | 2005 – 2010 | 2005–2010 | Sedan, Universal, 5 qapı | Benzin | Ön | Avtomat (Variator), Mexaniki (MT) | 1299/82, 1468/90 | 2 |
| X | 218 | 2007 – 2010 | 2007–2010 | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 1499/109 | 2 |
| X Restaylinq | 337 | 2011 – 2015 | 2011–2015 | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 1499/109 | 2 |
| X Restaylinq 2 | 614 | 2015 – 2017 | 2015–2017 | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 1590/117, 1998/148 | 2 |

### Lancer Cargo (id 4420)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| CS2V | 4479 | 2003 – 2008 | 2003–2008 | Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1468/90 | 1 |
| Y12 | 4480 | 2008 – 2017 | 2008–2017 | Universal, 5 qapı | Benzin | Ön | Avtomat (AT) | 1240/90 | 1 |
| Y12 Restaylinq | 9377 | 2017 – 2019 | 2017–2019 | Universal, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1498/111 | 1 |

### Lancer Cedia (id 5691)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| IX | 213 | 2000 – 2003 | 2000–2003 | Sedan, Universal, 5 qapı | Benzin | Ön | Avtomat (Variator), Mexaniki (MT) | 1468/90, 1834/130 | 2 |

### Lancer Evolution (id 4419)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1992 – 1994 | 1992–1994 | Sedan | Benzin | Tam | Mexaniki (MT) | 1997/250 | 1 |
| II | 45 | 1994 – 1995 | 1994–1995 | Sedan | Benzin | Tam | Mexaniki (MT) | 1997/260 | 1 |
| III | 17 | 1995 – 1996 | 1995–1996 | Sedan | Benzin | Tam | Mexaniki (MT) | 1997/270 | 1 |
| IV | 18 | 1996 – 1998 | 1996–1998 | Sedan | Benzin | Tam | Mexaniki (MT) | 1997/280 | 1 |
| V | 19 | 1998 – 1999 | 1998–1999 | Sedan | Benzin | Tam | Mexaniki (MT) | 1997/280 | 1 |
| VI | 20 | 1999 – 2001 | 1999–2001 | Sedan | Benzin | Tam | Mexaniki (MT) | 1997/280 | 1 |
| VII | 22 | 2001 – 2003 | 2001–2003 | Sedan | Benzin | Tam | Avtomat (AT) | 1997/268 | 1 |
| VIII | 24 | 2003 – 2005 | 2003–2005 | Sedan | Benzin | Tam | Mexaniki (MT) | 1997/265 | 1 |
| IX | 213 | 2005 – 2007 | 2005–2007 | Sedan, Universal, 5 qapı | Benzin | Tam | Avtomat (AT), Mexaniki (MT) | 1997/272, 1997/280 | 2 |
| X | 218 | 2007 – 2016 | 2007–2016 | Sedan | Benzin | Tam | Mexaniki (MT) | 1998/280 | 1 |

### Lancer Ralliart (id 5692)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| IX | 213 | 2003 – 2005 | 2003–2005 | Sedan, Universal, 5 qapı | Benzin | Ön | Avtomat (AT), Mexaniki (MT) | 2378/164 | 2 |
| IX Restaylinq | 344 | 2005 – 2007 | 2005–2007 | Sedan | Benzin | Ön | Mexaniki (MT) | 2378/164 | 1 |
| X | 218 | 2008 – 2011 | 2008–2011 | Hetçbek, 5 qapı, Sedan | Benzin | Tam | Avtomat (Robot) | 1998/241 | 2 |

### Legnum (id 5693)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1996 – 1998 | 1996–1998 | Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1834/140 | 1 |
| I Restaylinq | 44 | 1998 – 2002 | 1998–2002 | Universal, 5 qapı | Benzin | Ön | Avtomat (AT) | 1834/135 | 1 |

### Libero (id 5694)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1992 – 1995 | 1992–1995 | Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1597/113 | 1 |
| I Restaylinq | 44 | 1995 – 2003 | 1995–2003 | Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1299/75 | 1 |

### Magna (id 1063)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1996 – 1998 | 1996–1998 | Sedan | Benzin | Ön | Mexaniki (MT) | 2555/139 | 1 |
| II | 45 | 2003 – 2005 | 2003–2005 | Sedan | Benzin | Ön | Avtomat (AT) | 3497/194 | 1 |

### Minica (id 5695)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| V | 19 | 1984 – 1989 | 1984–1989 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 548/46 | 1 |
| VI | 20 | 1989 – 1993 | 1989–1993 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 548/46 | 2 |
| VII | 22 | 1993 – 1998 | 1993–1998 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 657/40 | 2 |
| VIII | 24 | 1998 – 2011 | 1998–2011 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 657/50 | 2 |

### Minicab (id 5696)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (LT30) | 32 | 1966 – 1976 | 1966–1976 | Mikrovan, Pikap, tək kabin | Benzin | Arxa | Mexaniki (MT) | 359/18 | 2 |
| II (T130) | 45 | 1971 – 1976 | 1971–1976 | Mikrovan, Pikap, tək kabin | Benzin | Arxa | Mexaniki (MT) | 359/28 | 2 |
| III (L012) | 17 | 1976 – 1984 | 1976–1984 | Mikrovan | Benzin | Arxa | Mexaniki (MT) | 471/21 | 1 |
| IV (U1x) | 18 | 1984 – 1991 | 1984–1991 | Mikrovan | Benzin | Arxa | Mexaniki (MT) | 546/31 | 1 |
| V (U40) | 19 | 1991 – 1999 | 1991–1999 | Mikrovan | Benzin | Arxa | Mexaniki (MT) | 660/48 | 1 |
| VI | 20 | 1999 – 2011 | 1999–2011 | Furqon, Mikrovan | Benzin | Arxa | Mexaniki (MT) | 657/48 | 2 |
| VII (DS64V) | 22 | 2011 – 2015 | 2011–2015 | Mikrovan | Benzin | Ön | Mexaniki (MT) | 658/49 | 1 |
| VIII (DS17V) | 24 | 2015 – i.z. | 2015–2026 | Mikrovan | Benzin | Ön | Mexaniki (MT) | 658/49 | 1 |

### Mirage (id 2162)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1978 – 1983 | 1978–1983 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 1244/72 | 3 |
| II | 45 | 1983 – 1988 | 1983–1988 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1299/67, 1468/85 | 4 |
| III | 17 | 1987 – 1991 | 1987–1991 | Hetçbek, 3 qapı, Liftbek, Sedan | Benzin | Ön | Mexaniki (MT) | 1298/67, 1468/84 | 3 |
| IV | 18 | 1991 – 1995 | 1991–1995 | Hetçbek, 3 qapı, Kupe, Sedan | Benzin | Ön | Mexaniki (MT) | 1298/79 | 3 |
| IV Restaylinq | 232 | 1994 – 1995 | 1994–1995 | Sedan | Benzin | Ön | Mexaniki (MT) | 1298/79 | 1 |
| V (CJ) | 19 | 1995 – 2003 | 1995–2003 | Kupe, Sedan | Benzin | Ön | Mexaniki (MT) | 1298/88, 1299/75 | 2 |
| V Restaylinq | 234 | 1997 – 2003 | 1997–2003 | Hetçbek, 3 qapı, Kupe, Sedan | Benzin | Ön | Mexaniki (MT) | 1298/88 | 3 |
| VI | 20 | 2012 – 2015 | 2012–2015 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 999/69 | 1 |
| VI Restaylinq | 21 | 2015 – 2019 | 2015–2019 | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 1193/78 | 2 |
| VI Restaylinq 2 | 2235 | 2019 – i.z. | 2019–2026 | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 1193/78 | 2 |

### Montero (id 654)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II | 45 | 1991 – 2000 | 1991–2000 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin | Tam | Mexaniki (MT) | 2972/150 | 2 |
| III | 17 | 1999 – 2006 | 1999–2006 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin | Tam | Mexaniki (MT) | 3497/200, 3497/208 | 2 |
| IV | 18 | 2006 – 2021 | 2006–2021 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT), Mexaniki (MT) | 2972/178, 3828/250 | 2 |
| IV Restaylinq | 232 | 2014 – 2022 | 2014–2022 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT), Mexaniki (MT) | 2972/178, 3828/250 | 2 |

### Montero Sport (id 5697)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1996 – 2008 | 1996–2008 | Offroader / SUV, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 2350/136 | 1 |
| III | 17 | 2015 – 2019 | 2015–2019 | Offroader / SUV, 5 qapı | Benzin | Arxa | Avtomat (AT) | 2998/209 | 1 |
| III Restaylinq | 281 | 2019 – i.z. | 2019–2026 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 2998/209 | 1 |

### Nativa (id 546)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II | 45 | 2008 – 2015 | 2008–2015 | Offroader / SUV, 5 qapı | Dizel | Tam | Mexaniki (MT) | 2476/178 | 1 |

### Outlander (id 213)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2002 – 2008 | 2002–2008 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1997/136 | 1 |
| II | 45 | 2005 – 2009 | 2005–2009 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 2360/170 | 1 |
| II Restaylinq | 46 | 2009 – 2013 | 2009–2013 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1998/147 | 1 |
| III | 17 | 2012 – 2015 | 2012–2015 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1998/146 | 1 |
| III Restaylinq | 281 | 2014 – 2015 | 2014–2015 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1998/146 | 1 |
| III Restaylinq 2 | 296 | 2015 – 2018 | 2015–2018 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1998/146 | 1 |
| III Restaylinq 3 | 629 | 2018 – 2021 | 2018–2021 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1998/146 | 1 |
| IV | 18 | 2021 – i.z. | 2021–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 2488/184 | 1 |
| IV Restaylinq | 232 | 2024 – i.z. | 2024–2026 | Offroader / SUV, 5 qapı | Hibrid | Tam | Avtomat (AT) | 2360/306 | 1 |

### Outlander Sport (id 3410)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2010 – 2012 | 2010–2012 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1998/150 | 1 |
| I Restaylinq | 44 | 2012 – 2015 | 2012–2015 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1998/150 | 1 |
| I Restaylinq 2 | 241 | 2015 – 2019 | 2015–2019 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1998/150 | 1 |
| Xforce | 10753 | 2023 – i.z. | 2023–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1499/105 | 1 |

### Pajero (id 212)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1982 – 1991 | 1982–1991 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı, Offroader / SUV, açıq | Benzin | Arxa, Tam | Mexaniki (MT) | 2555/103 | 3 |
| II | 45 | 1991 – 1997 | 1991–1997 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı, Offroader / SUV, açıq | Benzin | Tam | Mexaniki (MT) | 2350/145, 2400/112 | 3 |
| II Restaylinq | 46 | 1997 – 2004 | 1997–2004 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin | Tam | Mexaniki (MT) | 1800/131 | 2 |
| III | 17 | 1999 – 2002 | 1999–2002 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin | Tam | Mexaniki (MT) | 2972/180 | 2 |
| III Restaylinq | 281 | 2002 – 2006 | 2002–2006 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin | Tam | Mexaniki (MT) | 2972/180 | 2 |
| IV | 18 | 2006 – 2011 | 2006–2011 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin | Tam | Mexaniki (MT) | 2972/178 | 2 |
| IV Restaylinq | 232 | 2011 – 2015 | 2011–2015 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT), Mexaniki (MT) | 2972/178, 3497/189 | 2 |
| IV Restaylinq 2 | 622 | 2014 – 2022 | 2014–2022 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 2972/174, 3497/189 | 2 |

### Pajero io (id 506)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1998 – 2007 | 1998–2007 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1584/102, 1834/116 | 2 |
| I Restaylinq | 44 | 2000 – 2007 | 2000–2007 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT), Mexaniki (MT) | 1834/116, 1999/136 | 2 |

### Pajero Junior (id 5698)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1995 – 1998 | 1995–1998 | Offroader / SUV, 3 qapı | Benzin | Arxa | Mexaniki (MT) | 1094/80 | 1 |

### Pajero Mini (id 494)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1994 – 1998 | 1994–1998 | Offroader / SUV, 3 qapı | Benzin | Arxa | Mexaniki (MT) | 659/52 | 1 |
| II | 45 | 1998 – 2012 | 1998–2012 | Offroader / SUV, 3 qapı | Benzin | Arxa | Mexaniki (MT) | 659/52 | 1 |
| II Restaylinq | 46 | 2008 – 2012 | 2008–2012 | Offroader / SUV, 3 qapı | Benzin | Arxa | Avtomat (AT) | 659/52 | 1 |

### Pajero Pinin (id 216)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1998 – 2006 | 1998–2006 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin | Tam | Mexaniki (MT) | 1834/116 | 2 |

### Pajero Sport (id 3420)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1998 – 2004 | 1998–2004 | Offroader / SUV, 5 qapı | Benzin | Tam | Mexaniki (MT) | 2972/170 | 1 |
| I Restaylinq | 44 | 2004 – 2008 | 2004–2008 | Offroader / SUV, 5 qapı | Benzin | Tam | Mexaniki (MT) | 2972/170 | 1 |
| II | 45 | 2008 – 2013 | 2008–2013 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 2998/220 | 1 |
| II Restaylinq | 46 | 2013 – 2016 | 2013–2016 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 2998/222 | 1 |
| III | 17 | 2015 – 2021 | 2015–2021 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 2998/209 | 1 |

### Pistachio (id 5699)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1999 – 2000 | 1999–2000 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1094/74 | 1 |

### Proudia (id 5700)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1999 – 2001 | 1999–2001 | Sedan | Benzin | Ön | Avtomat (AT) | 3496/241 | 1 |
| II | 45 | 2012 – 2016 | 2012–2016 | Sedan | Benzin | Arxa | Avtomat (AT) | 2495/225 | 1 |

### Raider (id 5701)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2006 – 2009 | 2006–2009 | Pikap, ikiqat kabin | Benzin | Arxa | Mexaniki (MT) | 3701/210 | 1 |

### RVR (id 814)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1991 – 1999 | 1991–1999 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1834/120 | 1 |
| I Restaylinq | 44 | 1994 – 1997 | 1994–1997 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1834/120 | 1 |
| II | 45 | 1997 – 2002 | 1997–2002 | Kompakt-Van | Benzin | Ön | Avtomat (AT) | 1834/140 | 1 |
| II Restaylinq | 46 | 1999 – 2002 | 1999–2002 | Kompakt-Van | Benzin | Ön | Avtomat (AT) | 1834/140 | 1 |
| III | 17 | 2010 – 2012 | 2010–2012 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1798/139 | 1 |
| III Restaylinq | 281 | 2012 – 2017 | 2012–2017 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1798/139 | 1 |
| III Restaylinq 2 | 296 | 2017 – 2019 | 2017–2019 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1798/139 | 1 |
| III Restaylinq 3 | 629 | 2019 – 2024 | 2019–2024 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1798/139 | 1 |

### Sapporo (id 5702)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (A150) | 32 | 1978 – 1984 | 1978–1984 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1597/75 | 1 |
| II | 45 | 1987 – 1990 | 1987–1990 | Sedan | Benzin | Ön | Mexaniki (MT) | 2351/124 | 1 |

### Savrin (id 5703)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2001 – 2004 | 2001–2004 | Minivan | Benzin | Ön | Avtomat (AT) | 2378/165 | 1 |
| II | 45 | 2004 – 2014 | 2004–2014 | Minivan | Benzin | Ön | Avtomat (AT) | 1997/149 | 1 |

### Sigma (id 5704)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1990 – 1996 | 1990–1996 | Sedan, Universal, 5 qapı | Benzin | Ön | Avtomat (AT), Mexaniki (MT) | 1998/145, 2972/177 | 2 |

### Space Gear (id 5705)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1994 – 1997 | 1994–1997 | Minivan | Benzin | Arxa | Mexaniki (MT) | 1997/113 | 1 |
| I Restaylinq | 44 | 1997 – 2007 | 1997–2007 | Minivan | Benzin | Arxa | Mexaniki (MT) | 1997/113 | 1 |

### Space Runner (id 794)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II | 45 | 1999 – 2002 | 1999–2002 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1997/136 | 1 |

### Space Star (id 2379)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1998 – 2002 | 1998–2002 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1299/82 | 1 |
| I Restaylinq | 44 | 2002 – 2005 | 2002–2005 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1299/82 | 1 |
| II | 45 | 2012 – 2016 | 2012–2016 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 999/71 | 1 |
| II Restaylinq | 46 | 2016 – 2020 | 2016–2020 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 999/71 | 1 |

### Space Wagon (id 586)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1983 – 1991 | 1983–1991 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1789/84 | 1 |
| II | 45 | 1991 – 1998 | 1991–1998 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1834/122 | 1 |
| III | 17 | 1998 – 2004 | 1998–2004 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1997/133 | 1 |

### Starion (id 5706)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (A183A) | 32 | 1985 – 1988 | 1985–1988 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1997/175 | 1 |
| I Restaylinq (A187A) | 44 | 1988 – 1990 | 1988–1990 | Kupe | Benzin | Arxa | Mexaniki (MT) | 2555/175 | 1 |

### Strada (id 5707)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1991 – 1993 | 1991–1993 | Pikap, ikiqat kabin | Dizel | Tam | Mexaniki (MT) | 2476/82 | 1 |
| I Restaylinq | 44 | 1993 – 1997 | 1993–1997 | Pikap, ikiqat kabin | Dizel | Tam | Mexaniki (MT) | 2476/85 | 1 |
| II | 45 | 1997 – 1998 | 1997–1998 | Pikap, ikiqat kabin | Dizel | Tam | Mexaniki (MT) | 2476/105 | 1 |
| II Restaylinq | 46 | 1998 – 1999 | 1998–1999 | Pikap, ikiqat kabin | Dizel | Tam | Mexaniki (MT) | 2476/105 | 1 |

### Toppo (id 5708)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1990 – 1998 | 1990–1998 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 657/40 | 1 |
| II | 45 | 1998 – 2004 | 1998–2004 | Kompakt-Van | Benzin | Tam | Mexaniki (MT) | 657/50 | 1 |
| III (H82A) | 17 | 2008 – 2013 | 2008–2013 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (AT) | 657/50 | 1 |

### Toppo BJ (id 5709)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1998 – 2001 | 1998–2001 | Minivan | Benzin | Ön | Mexaniki (MT) | 657/50 | 1 |
| I Restaylinq | 44 | 2001 – 2003 | 2001–2003 | Minivan | Benzin | Ön | Mexaniki (MT) | 657/50 | 1 |

### Toppo BJ Wide (id 5710)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1999 – 2001 | 1999–2001 | Minivan | Benzin | Ön | Avtomat (AT) | 1094/78 | 1 |

### Town Box (id 5711)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1999 – 2000 | 1999–2000 | Mikrovan | Benzin | Arxa | Mexaniki (MT) | 657/48 | 1 |
| I Restaylinq | 44 | 2000 – 2007 | 2000–2007 | Mikrovan | Benzin | Arxa | Mexaniki (MT) | 657/48 | 1 |
| I Restaylinq 2 | 241 | 2007 – 2011 | 2007–2011 | Mikrovan | Benzin | Arxa | Mexaniki (MT) | 657/48 | 1 |
| II | 45 | 2014 – 2015 | 2014–2015 | Mikrovan | Benzin | Arxa | Avtomat (AT) | 658/64 | 1 |
| III | 17 | 2015 – i.z. | 2015–2026 | Mikrovan | Benzin | Arxa | Avtomat (AT) | 658/64 | 1 |

### Tredia (id 5712)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1982 – 1987 | 1982–1987 | Sedan | Benzin | Ön | Mexaniki (MT) | 1400/70 | 1 |

### Triton (id 5713)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II | 45 | 2006 – 2014 | 2006–2014 | Pikap, ikiqat kabin | Benzin | Tam | Avtomat (AT) | 3497/178 | 1 |
| III | 17 | 2015 – 2018 | 2015–2018 | Pikap, ikiqat kabin | Dizel | Arxa | Mexaniki (MT) | 2477/110 | 1 |
| III Restaylinq | 281 | 2018 – 2023 | 2018–2023 | Pikap, bir yarım kabin, Pikap, ikiqat kabin | Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 2442/181 | 2 |
| IV | 18 | 2023 – i.z. | 2023–2026 | Pikap, bir yarım kabin, Pikap, ikiqat kabin, Pikap, tək kabin | Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 2422/150, 2422/204 | 3 |

### Xpander (id 3960)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2017 – 2022 | 2017–2022 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1499/104 | 1 |

### Xpander Cross (id 5714)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2019 – 2022 | 2019–2022 | Minivan | Benzin | Ön | Mexaniki (MT) | 1499/105 | 1 |
| I Restaylinq | 44 | 2022 – i.z. | 2022–2026 | Minivan | Benzin | Ön | Mexaniki (MT) | 1499/105 | 1 |

## Tarixçə

Bax: [AGENT-LOG.md](AGENT-LOG.md).
