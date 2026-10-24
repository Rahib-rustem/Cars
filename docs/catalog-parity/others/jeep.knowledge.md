# Jeep (make id 36) — bilik faylı

_Sahib: `catalog-make-others`. Yenilənib 2026-10-19. Mənbə: shard `vehicle-generations/36.json` (son import 2026-07-12), `vehicle-catalog.json`, DB (`vehicle_*`), localhost API. Mənbə saytına bu sessiya sorğu göndərilməyib._

## Xülasə

- Mənbədə elan sayı (adCount): **215**; bizim elanlar: **2**
- Kataloq modelləri: **14**; nəsil datası olan: **14** (örtük 100%, səviyyə ok)
- Nəsil: 45, modifikasiya: 51
- Uyğunluq (mərkəzi yoxlayıcı): yoxlanmayıb (mərkəzi yoxlayıcı növbəsində)

## Xüsusiyyətlər, məlum problemlər, qərarlar

- 14 model, DB=JSON. Son import toxunmayıb.
- B5 (canlı yoxlama lazımdır): bizim 2 elan Wrangler 2022/2023 Plug-in Hibrid (4xe); kataloq Wrangler IV (JL) və IV Restaylinq yalnız `Benzin 2.0 AT` verir. Mənbədə 4xe varsa importer onu buraxıb.

## Picker: kurasiya olunmuş populyar sıra və qruplar

1. **Wrangler** (model id 346)
2. **Grand Cherokee** (model id 345)

## Son importun (işçi ağac vs HEAD) dəyişiklikləri


## B6 — heç bir nəslin örtmədiyi illər (model daxilində)

Çoxu real istehsal fasiləsidir; qrup (seriya) modellərində qrup profili boşluğu örtə bilər. Mənbə ilə canlı yoxlanmalıdır.

- Commander (`36:481`): 2011–2020 (10 il)
- Wagoneer (`36:6526`): 1992–2020 (29 il)

## Modellər

| Model | ID | Qrup | Bizim elan | Nəsil | İllər | B1 təkrar id |
|---|---|---|---|---|---|---|
| Avenger | 4637 |  |  | 1 | 2022–2026 |  |
| Cherokee | 344 |  |  | 8 | 1973–2023 |  |
| CJ | 6525 |  |  | 1 | 1966–1987 |  |
| Commander | 481 |  |  | 2 | 2005–2026 |  |
| Compass | 868 |  |  | 5 | 2006–2026 |  |
| Gladiator | 4058 |  |  | 2 | 2019–2026 |  |
| Grand Cherokee | 345 |  |  | 8 | 1992–2026 |  |
| Grand Commander | 4382 |  |  | 2 | 2018–2022 |  |
| Liberty | 786 |  |  | 3 | 2001–2012 |  |
| Patriot | 1179 |  |  | 3 | 2006–2017 |  |
| Renegade | 3274 |  |  | 2 | 2014–2023 |  |
| Wagoneer | 6526 |  |  | 2 | 1984–2026 |  |
| Wagoneer S | 8286 |  |  | 1 | 2024–2026 |  |
| Wrangler | 346 |  | 2 | 5 | 1986–2026 |  |

## Model × nəsil detalları

### Avenger (id 4637)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2022 – i.z. | 2022–2026 | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | -/154 | 1 |

### Cherokee (id 344)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (SJ) | 32 | 1973 – 1983 | 1973–1983 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin | Tam | Mexaniki (MT) | 4235/95, 4235/97 | 2 |
| II (XJ) | 45 | 1984 – 1996 | 1984–1996 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin | Arxa, Tam | Mexaniki (MT) | 2464/106, 2464/121 | 2 |
| II Restaylinq (XJ) | 46 | 1997 – 2001 | 1997–2001 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin | Arxa, Tam | Mexaniki (MT) | 2464/127, 2471/118 | 2 |
| III (KJ) | 17 | 2001 – 2004 | 2001–2004 | Offroader / SUV, 5 qapı | Benzin | Tam | Mexaniki (MT) | 2429/147 | 1 |
| III Restaylinq (KJ) | 281 | 2004 – 2007 | 2004–2007 | Offroader / SUV, 5 qapı | Benzin | Tam | Mexaniki (MT) | 2429/147 | 1 |
| IV (KK) | 18 | 2007 – 2012 | 2007–2012 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 3701/205 | 1 |
| V (KL) | 19 | 2013 – 2018 | 2013–2018 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 2360/177 | 1 |
| V Restaylinq (KL) | 234 | 2018 – 2023 | 2018–2023 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1995/270 | 1 |

### CJ (id 6525)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1966 – 1987 | 1966–1987 | Offroader / SUV, açıq | Benzin | Tam | Mexaniki (MT) | 2000/85 | 1 |

### Commander (id 481)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2005 – 2010 | 2005–2010 | Offroader / SUV, 5 qapı | Benzin | Arxa | Avtomat (AT) | 3701/213 | 1 |
| II | 45 | 2021 – i.z. | 2021–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1332/180 | 1 |

### Compass (id 868)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2006 – 2010 | 2006–2010 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1998/158 | 1 |
| I Restaylinq | 44 | 2010 – 2013 | 2010–2013 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1998/158 | 1 |
| I Restaylinq 2 | 241 | 2013 – 2016 | 2013–2016 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1998/158 | 1 |
| II | 45 | 2017 – 2022 | 2017–2022 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1368/140 | 1 |
| II Restaylinq | 46 | 2020 – i.z. | 2020–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1332/130 | 1 |

### Gladiator (id 4058)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II (JT) | 45 | 2019 – i.z. | 2019–2026 | Pikap, ikiqat kabin | Benzin | Tam | Mexaniki (MT) | 3604/285 | 1 |
| II Restaylinq (JT) | 46 | 2023 – i.z. | 2023–2026 | Pikap, ikiqat kabin | Benzin | Tam | Mexaniki (MT) | 3604/285 | 1 |

### Grand Cherokee (id 345)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (ZJ) | 32 | 1992 – 1996 | 1992–1996 | Offroader / SUV, 5 qapı | Benzin | Tam | Mexaniki (MT) | 3960/190 | 1 |
| I Restaylinq (ZJ) | 44 | 1996 – 1998 | 1996–1998 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 3964/177 | 1 |
| II (WJ) | 45 | 1998 – 2004 | 1998–2004 | Offroader / SUV, 5 qapı | Benzin | Arxa | Avtomat (AT) | 3956/190 | 1 |
| III (WK) | 17 | 2004 – 2010 | 2004–2010 | Offroader / SUV, 5 qapı | Benzin | Arxa | Avtomat (AT) | 3700/210 | 1 |
| IV (WK2) | 18 | 2010 – 2013 | 2010–2013 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 3604/286 | 1 |
| IV Restaylinq (WK2) | 232 | 2013 – 2022 | 2013–2022 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 2985/238 | 1 |
| IV Restaylinq 2 (WK2) | 622 | 2018 – 2022 | 2018–2022 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 2988/238 | 1 |
| V (WL) | 19 | 2021 – i.z. | 2021–2026 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1995/272 | 1 |

### Grand Commander (id 4382)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (K8) | 32 | 2018 – 2021 | 2018–2021 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1995/234 | 1 |
| I Restaylinq | 44 | 2021 – 2022 | 2021–2022 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1995/234 | 1 |

### Liberty (id 786)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (KJ) | 32 | 2001 – 2007 | 2001–2007 | Offroader / SUV, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 2429/150 | 1 |
| I Restaylinq (KJ) | 44 | 2004 – 2007 | 2004–2007 | Offroader / SUV, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 3701/210 | 1 |
| II | 45 | 2007 – 2012 | 2007–2012 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 3700/210 | 1 |

### Patriot (id 1179)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I EU (MK74) | 10697 | 2006 – 2016 | 2006–2016 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1998/158 | 1 |
| I US (MK74) | 10698 | 2006 – 2010 | 2006–2010 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1998/158 | 1 |
| I Restaylinq (MK74) | 44 | 2010 – 2017 | 2010–2017 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1998/158 | 1 |

### Renegade (id 3274)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2014 – 2019 | 2014–2019 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1368/140 | 1 |
| I Restaylinq | 44 | 2018 – 2023 | 2018–2023 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 999/120 | 1 |

### Wagoneer (id 6526)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1984 – 1991 | 1984–1991 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 5900/295 | 1 |
| III | 17 | 2021 – i.z. | 2021–2026 | Offroader / SUV, 5 qapı | Benzin | Arxa | Avtomat (AT) | 2993/420 | 1 |

### Wagoneer S (id 8286)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2024 – i.z. | 2024–2026 | Offroader / SUV, 5 qapı | Elektro | Tam | Avtomat (Reduktor) | -/608 | 1 |

### Wrangler (id 346)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (YJ) | 32 | 1986 – 1996 | 1986–1996 | Offroader / SUV, açıq | Benzin | Tam | Mexaniki (MT) | 2464/119 | 1 |
| II (TJ) | 45 | 1996 – 2006 | 1996–2006 | Offroader / SUV, açıq | Benzin | Tam | Mexaniki (MT) | 2429/143 | 1 |
| III (JK) | 17 | 2007 – 2018 | 2007–2018 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT), Mexaniki (MT) | 3604/284, 3604/286 | 2 |
| IV (JL) | 18 | 2017 – 2023 | 2017–2023 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1995/272 | 2 |
| IV Restaylinq | 232 | 2023 – i.z. | 2023–2026 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1995/270 | 2 |

## Tarixçə

Bax: [AGENT-LOG.md](AGENT-LOG.md).
