# Geely (make id 72) — bilik faylı

_Sahib: `catalog-make-others`. Yenilənib 2026-10-19. Mənbə: shard `vehicle-generations/72.json` (son import 2026-10-18), `vehicle-catalog.json`, DB (`vehicle_*`), localhost API. Mənbə saytına bu sessiya sorğu göndərilməyib._

## Xülasə

- Mənbədə elan sayı (adCount): **183**; bizim elanlar: **1**
- Kataloq modelləri: **92**; nəsil datası olan: **89** (örtük 97%, səviyyə critical)
- Nəsil: 124, modifikasiya: 161
- Uyğunluq (mərkəzi yoxlayıcı): yoxlanmayıb (mərkəzi yoxlayıcı növbəsində)

## Xüsusiyyətlər, məlum problemlər, qərarlar

- Populyar kurasiya yoxdur.
- Import: yeni modellər Galaxy Starshine 7 (9507), Galaxy M7 (9535), EX5 EM-i (9472) — DB-də yoxdur. Tugella I (FY11) illəri 2020–2023 → 2020–2024 (DB-də köhnə). Farizon FX nəsil adı `I (FY11)` → `I` (əvvəlki import səhvi düzəldi; DB-də köhnə ad).
- Bizim elan #15 Galaxy Starship 7 2025 PHEV — uyğundur.

## Picker: kurasiya olunmuş populyar sıra və qruplar

Populyar kurasiya yoxdur (hamısı əlifba sırası ilə).

Adlı qruplar (seriya): `Atlas` (2); `Englon` (4); `Tugella` (2)

## Son importun (işçi ağac vs HEAD) dəyişiklikləri

- kataloqa əlavə: 'Galaxy M7', 'Galaxy Starshine 7'
- shard-a əlavə: 'EX5 EM-i', 'Galaxy M7', 'Galaxy Starshine 7'
- Emgrand GT / I Restaylinq 2: mods 1 -> 2 (+1 -0)
- Boyue L / I: mods 1 -> 2 (+1 -0)
- Radar King Kong / I: mods 1 -> 1 (+1 -1)
- Galaxy E8 / I: mods 1 -> 1 (+1 -1)
- Galaxy A7 / I: mods 1 -> 2 (+1 -0)
- TX4 / I: mods 1 -> 3 (+2 -0)
- Emgrand GL / I Restaylinq: mods 1 -> 2 (+1 -0)
- Emgrand GL / I Restaylinq 2: mods 1 -> 2 (+1 -0)
- Emgrand GL / I Restaylinq 3: mods 1 -> 2 (+1 -0)
- Binyue / I: mods 1 -> 2 (+1 -0)
- Binyue / I Restaylinq: mods 1 -> 2 (+1 -0)
- Atlas Pro / I Restaylinq (Pro): mods 1 -> 2 (+1 -0)
- Boyue / II: mods 1 -> 2 (+1 -0)
- Emgrand L / I: mods 1 -> 2 (+1 -0)
- Tugella / I (FY11): years 2020 – 2023 -> 2020 – 2024
- Tugella / I (FY11): yt 2023 -> 2024
- Tugella / I (FY11): mods 1 -> 2 (+1 -0)
- Emgrand GS / II: mods 1 -> 2 (+1 -0)
- Jiaji / I: mods 1 -> 2 (+1 -0)
- Farizon FX / I (FY11): name I (FY11) -> I
- şəkil URL-ləri media miqrasiyası ilə yerli açarlara keçirildi (4 nəsil)

## Sayt (DB) ilə JSON fərqi — B2 (sayt DB-dən oxuyur, backfill yalnız insert edir)

- Təsirlənən modellər (18): Atlas Pro, Binyue, Boyue, Boyue L, EX5 EM-i, Emgrand GL, Emgrand GS, Emgrand GT, Emgrand L, Farizon FX, Galaxy A7, Galaxy E8, Galaxy M7, Galaxy Starshine 7, Jiaji, Radar King Kong, TX4, Tugella
- Yalnız JSON-da olan modellər (saytda nəsil yoxdur): EX5 EM-i (9472), Galaxy M7 (9535), Galaxy Starshine 7 (9507)
- Yalnız JSON-da olan nəsillər: Farizon FX / I 2020 – 2023
- Yalnız DB-də olan nəsillər: Farizon FX / I (FY11) 2020 – 2023
- İl fərqi: Tugella / I (FY11): db=2020 – 2023 json=2020 – 2024
- Modifikasiya: JSON-da olub saytda olmayan 18, saytda olub JSON-da olmayan 2

## B6 — heç bir nəslin örtmədiyi illər (model daxilində)

Çoxu real istehsal fasiləsidir; qrup (seriya) modellərində qrup profili boşluğu örtə bilər. Mənbə ilə canlı yoxlanmalıdır.

- FC/Vision (`72:3126`): 2012–2013 (2 il)

## Modellər

| Model | ID | Qrup | Bizim elan | Nəsil | İllər | B1 təkrar id |
|---|---|---|---|---|---|---|
| Atlas | 6886 | Atlas |  | 2 | 2016–2026 |  |
| Atlas Pro | 4063 | Atlas |  | 1 | 2019–2026 |  |
| Azkarra | 3898 |  |  | 1 | 2019–2023 |  |
| Beauty Leopard | 6887 |  |  | 1 | 2005–2006 |  |
| Belgee S50 | 8752 |  |  | 1 | 2024–2026 |  |
| Belgee X50 | 6888 |  |  | 1 | 2023–2026 |  |
| Belgee X70 | 8033 |  |  | 1 | 2024–2025 |  |
| Belgee X80 | 9061 |  |  | DATA YOXDUR |  |  |
| Binrui | 3904 |  |  | 2 | 2018–2022 |  |
| Binrui Cool | 6889 |  |  | 2 | 2022–2026 |  |
| Binyue | 6890 |  |  | 2 | 2018–2026 |  |
| Bo Rui GE | 3894 |  |  | 1 | 2018–2020 |  |
| Boyue | 6891 |  |  | 4 | 2018–2026 |  |
| Boyue Cool | 6892 |  |  | 1 | 2023–2026 |  |
| Boyue L | 6893 |  |  | 1 | 2022–2026 |  |
| Boyue Pro | 6894 |  |  | 1 | 2019–2021 |  |
| Boyue X | 6895 |  |  | 1 | 2021–2026 |  |
| CD | 3119 |  |  | 1 | 2004–2016 |  |
| CK | 1173 |  |  | 2 | 2005–2016 |  |
| Coolray | 3892 |  |  | 2 | 2019–2026 |  |
| Cowboy | 9146 |  |  | 1 | 2024–2026 |  |
| Emgrand | 4254 |  |  | 2 | 2021–2026 |  |
| Emgrand 7 (RV) | 2255 |  |  | 1 | 2018–2020 |  |
| Emgrand EC7 | 2253 |  |  | 1 | 2009–2016 |  |
| Emgrand EC8 | 2254 |  |  | 1 | 2012–2015 |  |
| Emgrand EV | 3896 |  |  | 1 | 2016–2021 |  |
| Emgrand GL | 6896 |  |  | 4 | 2016–2026 |  |
| Emgrand GS | 3901 |  |  | 2 | 2016–2021 |  |
| Emgrand GT | 3903 |  |  | 3 | 2014–2020 |  |
| Emgrand L | 6897 |  |  | 1 | 2021–2023 |  |
| Emgrand S | 6898 |  |  | 1 | 2021–2026 |  |
| Emgrand X7 | 2259 |  |  | 3 | 2011–2021 |  |
| Englon SC3 | 3120 | Englon |  | 1 | 2012–2017 |  |
| Englon SC5-RV | 3121 | Englon |  | 1 | 2011–2015 |  |
| Englon SC6 | 3122 | Englon |  | 1 | 2012–2015 |  |
| Englon SX7 | 3124 | Englon |  | 1 | 2011–2018 |  |
| EX5 | 9147 |  |  | 1 | 2024–2026 |  |
| EX5 EM-i | 9472 |  |  | 1 | 2025–2026 |  |
| Farizon FX | 6899 |  |  | 1 | 2020–2023 |  |
| FC/Vision | 3126 |  |  | 5 | 2006–2022 |  |
| Galaxy A7 | 8903 |  |  | 1 | 2025–2026 |  |
| Galaxy E5 | 8278 |  |  | 1 | 2024–2026 |  |
| Galaxy E8 | 5115 |  |  | 1 | 2023–2026 |  |
| Galaxy L6 | 5112 |  |  | 1 | 2023–2026 |  |
| Galaxy L7 | 5110 |  |  | 1 | 2023–2026 |  |
| Galaxy LEVC L380 | 9149 |  |  | 1 | 2024–2026 |  |
| Galaxy M7 | 9535 |  |  | 1 | 2026–2026 |  |
| Galaxy M9 | 8959 |  |  | 1 | 2025–2026 |  |
| Galaxy Star Wish | 9035 |  |  | 1 | 2024–2026 |  |
| Galaxy Starshine 6 | 9150 |  |  | 1 | 2025–2026 |  |
| Galaxy Starshine 7 | 9507 |  |  | 1 | 2026–2026 |  |
| Galaxy Starshine 8 | 9151 |  |  | 1 | 2025–2026 |  |
| Galaxy Starship 7 | 8618 |  | 1 | 1 | 2024–2026 |  |
| GC 5 | 2257 |  |  | 1 | 2014–2016 |  |
| GC 6 | 3127 |  |  | 1 | 2014–2016 |  |
| GC 7 | 2256 |  |  | 1 | 2011–2018 |  |
| GC 9 | 6900 |  |  | 2 | 2015–2024 |  |
| Geometry A Pro | 6901 |  |  | 1 | 2021–2026 |  |
| Geometry C GE13 | 6902 |  |  | 1 | 2019–2024 |  |
| Geometry E | 5114 |  |  | 1 | 2022–2026 |  |
| Geometry G6 | 6903 |  |  | 1 | 2022–2026 |  |
| Geometry M6 | 6904 |  |  | 1 | 2022–2026 |  |
| Geometry Panda Mini | 6905 |  |  | 2 | 2022–2026 |  |
| GX 7 | 3128 |  |  | 1 | 2012–2016 |  |
| GX3 Pro | 9148 |  |  | 1 | 2021–2026 |  |
| Hao Yue | 3897 |  |  | 1 | 2020–2026 |  |
| Haoqing | 6906 |  |  | 1 | 1998–2006 |  |
| ICON | 3900 |  |  | 1 | 2020–2026 |  |
| Ji Yue 01 | 6907 |  |  | 1 | 2023–2026 |  |
| Jiaji | 3895 |  |  | 2 | 2017–2026 |  |
| LC Cross/GX2 | 3129 |  |  | 1 | 2008–2016 |  |
| LC/Panda | 3130 |  |  | 1 | 2008–2016 |  |
| MK | 1172 |  |  | 2 | 2006–2015 |  |
| MK Cross | 2260 |  |  | 1 | 2010–2016 |  |
| Monjaro | 4377 |  |  | 3 | 2021–2026 |  |
| MR | 6908 |  |  | 1 | 2003–2009 |  |
| Okavango | 4248 |  |  | 1 | 2021–2022 |  |
| Okavango L | 6909 |  |  | 1 | 2022–2026 |  |
| Preface | 5113 |  |  | 4 | 2020–2026 |  |
| Radar King Kong | 9154 |  |  | 1 | 2024–2026 |  |
| Radar RD6 | 5074 |  |  | DATA YOXDUR |  |  |
| SC7 | 6910 |  |  | 1 | 2011–2015 |  |
| Tugella | 4121 | Tugella |  | 1 | 2020–2024 |  |
| Tugella S | 4699 | Tugella |  | DATA YOXDUR |  |  |
| TX4 | 2884 |  |  | 1 | 2008–2017 |  |
| Vision S1 | 6911 |  |  | 2 | 2017–2026 |  |
| Vision X3 | 6912 |  |  | 2 | 2017–2021 |  |
| Vision X3 Pro | 6913 |  |  | 1 | 2021–2023 |  |
| Vision X6 | 6914 |  |  | 3 | 2016–2021 |  |
| Vision X6 Pro | 6915 |  |  | 1 | 2021–2023 |  |
| Xing Yue | 3893 |  |  | 1 | 2021–2023 |  |
| Xing Yue L | 8319 |  |  | 1 | 2025–2026 |  |

## Model × nəsil detalları

### Atlas (id 6886)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2016 – 2022 | 2016–2022 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1799/163 | 1 |
| II | 45 | 2023 – i.z. | 2023–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1499/174 | 1 |

### Atlas Pro (id 4063)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I Restaylinq (Pro) | 44 | 2019 – i.z. | 2019–2026 | Offroader / SUV, 5 qapı | Benzin, Hibrid | Ön | Avtomat (AT), Avtomat (Robot) | 1477/177, 1477/190 | 2 |

### Azkarra (id 3898)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2019 – 2023 | 2019–2023 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1477/177 | 1 |

### Beauty Leopard (id 6887)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2005 – 2006 | 2005–2006 | Kupe | Benzin | Ön | Avtomat (AT) | 1342/86 | 1 |

### Belgee S50 (id 8752)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2024 – i.z. | 2024–2026 | Sedan | Benzin | Ön | Mexaniki (MT) | 1498/122 | 1 |

### Belgee X50 (id 6888)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2023 – i.z. | 2023–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1477/150 | 1 |

### Belgee X70 (id 8033)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2024 – 2025 | 2024–2025 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1477/150 | 1 |

### Binrui (id 3904)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2018 – 2020 | 2018–2020 | Sedan | Benzin | Ön | Avtomat (Robot) | 998/133 | 1 |
| I Restaylinq | 44 | 2020 – 2022 | 2020–2022 | Sedan | Benzin | Ön | Mexaniki (MT) | 1398/141 | 1 |

### Binrui Cool (id 6889)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2022 – i.z. | 2022–2026 | Sedan | Benzin | Ön | Avtomat (Robot) | 1499/181 | 1 |
| I Restaylinq | 44 | 2023 – i.z. | 2023–2026 | Sedan | Benzin | Ön | Avtomat (Robot) | 1499/181 | 1 |

### Binyue (id 6890)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2018 – 2021 | 2018–2021 | Offroader / SUV, 5 qapı | Benzin, Hibrid | Ön | Avtomat (Robot), Mexaniki (MT) | 1477/258, 998/136 | 2 |
| I Restaylinq | 44 | 2021 – i.z. | 2021–2026 | Offroader / SUV, 5 qapı | Benzin, Plug-in Hibrid | Ön | Avtomat (Robot), Mexaniki (MT) | 1398/139, 1477/177 | 2 |

### Bo Rui GE (id 3894)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2018 – 2020 | 2018–2020 | Sedan | Hibrid, Plug-in Hibrid | Ön | Avtomat (Robot) | 1500/193, 1500/261 | 2 |

### Boyue (id 6891)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I Restaylinq | 44 | 2018 – 2022 | 2018–2022 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1799/163 | 1 |
| I Restaylinq 2 | 241 | 2022 – i.z. | 2022–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1799/184 | 1 |
| II | 45 | 2022 – i.z. | 2022–2026 | Offroader / SUV, 5 qapı | Benzin, Hibrid | Ön | Avtomat (Robot) | 1499/181, 1499/245 | 2 |
| II Restaylinq | 46 | 2024 – i.z. | 2024–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1499/181 | 1 |

### Boyue Cool (id 6892)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2023 – 2026 | 2023–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1500/181 | 1 |

### Boyue L (id 6893)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2022 – i.z. | 2022–2026 | Offroader / SUV, 5 qapı | Benzin, Hibrid | Ön | Avtomat (Reduktor), Avtomat (Robot) | 1499/181, 1499/245 | 2 |

### Boyue Pro (id 6894)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2019 – 2021 | 2019–2021 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1477/177 | 1 |

### Boyue X (id 6895)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2021 – 2026 | 2021–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1800/184 | 1 |

### CD (id 3119)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2004 – 2016 | 2004–2016 | Kupe | Benzin | Ön | Mexaniki (MT) | 1762/113 | 1 |

### CK (id 1173)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2005 – 2009 | 2005–2009 | Sedan | Benzin | Ön | Mexaniki (MT) | 1342/86 | 1 |
| I Restaylinq | 44 | 2008 – 2016 | 2008–2016 | Sedan | Benzin | Ön | Mexaniki (MT) | 1498/94 | 1 |

### Coolray (id 3892)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2019 – 2024 | 2019–2024 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1477/150 | 1 |
| I Restaylinq | 44 | 2023 – i.z. | 2023–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1499/147 | 1 |

### Cowboy (id 9146)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2024 – i.z. | 2024–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1499/181 | 1 |

### Emgrand (id 4254)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II | 45 | 2021 – i.z. | 2021–2026 | Sedan | Benzin | Ön | Mexaniki (MT) | 1499/122 | 1 |
| III | 17 | 2025 – i.z. | 2025–2026 | Sedan | Benzin | Ön | Avtomat (Robot) | 1499/181 | 1 |

### Emgrand 7 (RV) (id 2255)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I Restaylinq | 44 | 2018 – 2020 | 2018–2020 | Sedan | Benzin | Ön | Mexaniki (MT) | 1498/103 | 1 |

### Emgrand EC7 (id 2253)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2009 – 2016 | 2009–2016 | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 1498/98 | 2 |

### Emgrand EC8 (id 2254)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2012 – 2015 | 2012–2015 | Sedan | Benzin | Ön | Avtomat (AT), Mexaniki (MT) | 2000/136, 2400/156 | 3 |

### Emgrand EV (id 3896)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2016 – 2021 | 2016–2021 | Sedan | Elektro | Ön | Avtomat (Reduktor) | -/129 | 1 |

### Emgrand GL (id 6896)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2016 – 2018 | 2016–2018 | Sedan | Benzin | Ön | Mexaniki (MT) | 1299/129 | 1 |
| I Restaylinq | 44 | 2017 – 2022 | 2017–2022 | Sedan | Benzin, Plug-in Hibrid | Ön | Avtomat (Robot), Mexaniki (MT) | 1398/133, 1477/177 | 2 |
| I Restaylinq 2 | 241 | 2019 – 2021 | 2019–2021 | Sedan | Benzin, Hibrid | Ön | Avtomat (Robot), Mexaniki (MT) | 1398/141, 1477/177 | 2 |
| I Restaylinq 3 | 292 | 2021 – i.z. | 2021–2026 | Sedan | Benzin, Elektro | Ön | Avtomat (Reduktor), Mexaniki (MT) | -/136, 1398/141 | 2 |

### Emgrand GS (id 3901)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2016 – 2019 | 2016–2019 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1299/129 | 1 |
| II | 45 | 2019 – 2021 | 2019–2021 | Offroader / SUV, 5 qapı | Benzin, Elektro | Ön | Avtomat (Reduktor), Mexaniki (MT) | -/60, 1398/141 | 2 |

### Emgrand GT (id 3903)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2014 – 2017 | 2014–2017 | Sedan | Benzin | Ön | Avtomat (AT) | 1799/163 | 1 |
| I Restaylinq | 44 | 2017 – 2020 | 2017–2020 | Sedan | Benzin | Ön | Avtomat (AT) | 1799/181 | 1 |
| I Restaylinq 2 | 241 | 2020 – 2020 | 2020–2020 | Sedan | Benzin, Plug-in Hibrid | Ön | Avtomat (Robot) | 1477/177 | 2 |

### Emgrand L (id 6897)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2021 – 2023 | 2021–2023 | Sedan | Benzin, Plug-in Hibrid | Ön | Avtomat (Reduktor), Avtomat (Variator) | 1398/141, 1499/181 | 2 |

### Emgrand S (id 6898)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2021 – i.z. | 2021–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1398/141 | 1 |

### Emgrand X7 (id 2259)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2011 – 2016 | 2011–2016 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1792/126 | 1 |
| I Restaylinq | 44 | 2016 – 2019 | 2016–2019 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1808/125 | 1 |
| I Restaylinq 2 | 241 | 2018 – 2021 | 2018–2021 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1808/131 | 1 |

### Englon SC3 (id 3120)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2012 – 2017 | 2012–2017 | Sedan | Benzin | Ön | Mexaniki (MT) | 1342/86 | 1 |

### Englon SC5-RV (id 3121)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2011 – 2015 | 2011–2015 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1498/102 | 1 |

### Englon SC6 (id 3122)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2012 – 2015 | 2012–2015 | Sedan | Benzin | Ön | Mexaniki (MT) | 1498/94 | 1 |

### Englon SX7 (id 3124)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2011 – 2018 | 2011–2018 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1792/139 | 1 |

### EX5 (id 9147)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2024 – 2026 | 2024–2026 | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | -/95 | 1 |

### EX5 EM-i (id 9472)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2025 – i.z. | 2025–2026 | Offroader / SUV, 5 qapı | Plug-in Hibrid | Ön | Avtomat (DHT) | 1499/313 | 1 |

### Farizon FX (id 6899)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2020 – 2023 | 2020–2023 | Pikap, ikiqat kabin | Benzin | Ön | Avtomat (Robot) | 1799/184 | 1 |

### FC/Vision (id 3126)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2006 – 2011 | 2006–2011 | Sedan | Benzin | Ön | Mexaniki (MT) | 1498/106 | 1 |
| II | 45 | 2014 – 2016 | 2014–2016 | Sedan | Benzin | Ön | Mexaniki (MT) | 1299/133 | 1 |
| II Restaylinq | 46 | 2016 – 2017 | 2016–2017 | Sedan | Benzin | Ön | Mexaniki (MT) | 1299/133 | 1 |
| III | 17 | 2017 – 2020 | 2017–2020 | Sedan | Benzin | Ön | Mexaniki (MT) | 1498/108 | 1 |
| III Restaylinq | 281 | 2020 – 2022 | 2020–2022 | Sedan | Benzin | Ön | Mexaniki (MT) | 1498/108 | 1 |

### Galaxy A7 (id 8903)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2025 – i.z. | 2025–2026 | Sedan | Plug-in Hibrid | Ön | Avtomat (Variator) | 1499/238 | 2 |

### Galaxy E5 (id 8278)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2024 – 2026 | 2024–2026 | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | -/218 | 1 |

### Galaxy E8 (id 5115)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2023 – i.z. | 2023–2026 | Sedan | Elektro | Arxa | Avtomat (Reduktor) | -/272 | 1 |

### Galaxy L6 (id 5112)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2023 – 2026 | 2023–2026 | Sedan | Plug-in Hibrid | Ön | Avtomat (Reduktor) | 1500/218 | 1 |

### Galaxy L7 (id 5110)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2023 – 2026 | 2023–2026 | Offroader / SUV, 5 qapı | Plug-in Hibrid | Ön | Avtomat (Reduktor) | 1500/161, 1500/218 | 3 |

### Galaxy LEVC L380 (id 9149)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2024 – i.z. | 2024–2026 | Minivan | Elektro | Ön | Avtomat (Reduktor) | -/272 | 1 |

### Galaxy M7 (id 9535)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2026 – i.z. | 2026–2026 | Offroader / SUV, 5 qapı | Plug-in Hibrid | Ön | Avtomat (DHT) | 1499/238 | 1 |

### Galaxy M9 (id 8959)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2025 – i.z. | 2025–2026 | Offroader / SUV, 5 qapı | Plug-in Hibrid | Ön | Avtomat (DHT) | 1477/381 | 1 |

### Galaxy Star Wish (id 9035)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2024 – i.z. | 2024–2026 | Hetçbek, 5 qapı | Elektro | Arxa | Avtomat (Reduktor) | -/79 | 1 |

### Galaxy Starshine 6 (id 9150)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2025 – 2026 | 2025–2026 | Sedan | Plug-in Hibrid | Ön | Avtomat (DHT) | 1500/270 | 2 |

### Galaxy Starshine 7 (id 9507)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2026 – i.z. | 2026–2026 | Sedan | Plug-in Hibrid | Ön | Avtomat (DHT) | 1499/218 | 1 |

### Galaxy Starshine 8 (id 9151)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2025 – 2026 | 2025–2026 | Sedan | Plug-in Hibrid | Ön | Avtomat (DHT) | 1500/350, 1500/381 | 3 |

### Galaxy Starship 7 (id 8618)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2024 – 2026 | 2024–2026 | Offroader / SUV, 5 qapı | Plug-in Hibrid | Ön | Avtomat (DHT) | 1500/218 | 1 |

### GC 5 (id 2257)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2014 – 2016 | 2014–2016 | Sedan | Benzin | Ön | Mexaniki (MT) | 1500/98 | 1 |

### GC 6 (id 3127)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2014 – 2016 | 2014–2016 | Sedan | Benzin | Ön | Mexaniki (MT) | 1498/94 | 1 |

### GC 7 (id 2256)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2011 – 2018 | 2011–2018 | Sedan | Benzin | Ön | Mexaniki (MT) | 1498/109 | 1 |

### GC 9 (id 6900)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2015 – 2019 | 2015–2019 | Sedan | Benzin | Ön | Avtomat (AT) | 1800/163 | 1 |
| I Restaylinq | 44 | 2020 – 2024 | 2020–2024 | Sedan | Benzin | Ön | Avtomat (Robot) | 1477/177 | 1 |

### Geometry A Pro (id 6901)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2021 – i.z. | 2021–2026 | Sedan | Elektro | Ön | Avtomat (Reduktor) | -/136 | 1 |

### Geometry C GE13 (id 6902)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2019 – 2024 | 2019–2024 | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | -/204 | 1 |

### Geometry E (id 5114)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2022 – 2026 | 2022–2026 | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | -/80 | 1 |

### Geometry G6 (id 6903)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2022 – 2026 | 2022–2026 | Sedan | Elektro | Ön | Avtomat (Reduktor) | -/136, -/204 | 2 |

### Geometry M6 (id 6904)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2022 – 2026 | 2022–2026 | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | -/204 | 1 |

### Geometry Panda Mini (id 6905)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2022 – i.z. | 2022–2026 | Hetçbek, 3 qapı | Elektro | Ön | Avtomat (Reduktor) | -/27 | 1 |
| I Restaylinq | 44 | 2025 – i.z. | 2025–2026 | Hetçbek, 3 qapı | Elektro | Arxa | Avtomat (Reduktor) | -/41 | 1 |

### GX 7 (id 3128)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2012 – 2016 | 2012–2016 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1799/133 | 1 |

### GX3 Pro (id 9148)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2021 – 2026 | 2021–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator), Mexaniki (MT) | 1500/102 | 2 |

### Hao Yue (id 3897)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2020 – 2026 | 2020–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1800/184 | 1 |

### Haoqing (id 6906)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1998 – 2006 | 1998–2006 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 993/52 | 1 |

### ICON (id 3900)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2020 – i.z. | 2020–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1477/177 | 1 |

### Ji Yue 01 (id 6907)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2023 – 2026 | 2023–2026 | Offroader / SUV, 5 qapı | Elektro | Tam, Ön | Avtomat (Reduktor) | -/268, -/536 | 2 |

### Jiaji (id 3895)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2017 – 2022 | 2017–2022 | Minivan | Benzin, Hibrid | Ön | Avtomat (Robot), Mexaniki (MT) | 1477/174, 1477/258 | 2 |
| I Restaylinq | 44 | 2021 – i.z. | 2021–2026 | Minivan | Benzin | Ön | Avtomat (Robot) | 1477/174 | 1 |

### LC Cross/GX2 (id 3129)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2008 – 2016 | 2008–2016 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (AT), Mexaniki (MT) | 1300/84, 1500/94 | 3 |

### LC/Panda (id 3130)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2008 – 2016 | 2008–2016 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 997/68 | 1 |

### MK (id 1172)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2006 – 2013 | 2006–2013 | Sedan | Benzin | Ön | Mexaniki (MT) | 1498/94 | 1 |
| I Restaylinq | 44 | 2013 – 2015 | 2013–2015 | Sedan | Benzin | Ön | Mexaniki (MT) | 1498/94 | 1 |

### MK Cross (id 2260)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2010 – 2016 | 2010–2016 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1498/94 | 1 |

### Monjaro (id 4377)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I Restaylinq 2 | 241 | 2025 – 2026 | 2025–2026 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 2000/272 | 1 |
| I Restaylinq | 44 | 2023 – 2026 | 2023–2026 | Offroader / SUV, 5 qapı | Hibrid | Ön | Avtomat (DHT) | 1500/295 | 1 |
| I | 32 | 2021 – 2026 | 2021–2026 | Offroader / SUV, 5 qapı | Benzin, Hibrid, Plug-in Hibrid | Tam, Ön | Avtomat (AT), Avtomat (DHT), Avtomat (Robot) | 1500/245, 1500/258, 1500/415, 2000/215, 2000/235 | 6 |

### MR (id 6908)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2003 – 2009 | 2003–2009 | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Avtomat (AT) | 1342/86, 1498/94 | 2 |

### Okavango (id 4248)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I Restaylinq | 44 | 2021 – 2022 | 2021–2022 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1799/184 | 1 |

### Okavango L (id 6909)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2022 – 2026 | 2022–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Robot) | 2000/200 | 1 |

### Preface (id 5113)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (China Market) | 10730 | 2020 – 2022 | 2020–2022 | Sedan | Benzin | Ön | Avtomat (Robot) | 1969/190 | 1 |
| I Restaylinq (China Market) | 10731 | 2022 – i.z. | 2022–2026 | Sedan | Benzin | Ön | Avtomat (Robot) | 1499/181 | 1 |
| I Restaylinq 2 (China Market) | 10729 | 2024 – i.z. | 2024–2026 | Sedan | Benzin | Ön | Avtomat (Robot) | 1499/181 | 1 |
| I Restaylinq 3 (China Market) | 10745 | 2025 – i.z. | 2025–2026 | Sedan | Benzin | Ön | Avtomat (Robot) | 1499/181 | 1 |

### Radar King Kong (id 9154)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2024 – i.z. | 2024–2026 | Pikap, ikiqat kabin | Elektro | Arxa | Avtomat (Reduktor) | -/245 | 1 |

### SC7 (id 6910)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2011 – 2015 | 2011–2015 | Sedan | Benzin | Ön | Mexaniki (MT) | 1792/127 | 1 |

### Tugella (id 4121)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (FY11) | 32 | 2020 – 2024 | 2020–2024 | SUV Kupe | Benzin, Hibrid | Ön | Avtomat (AT), Avtomat (Robot) | 1477/258, 1969/199 | 2 |

### TX4 (id 2884)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2008 – 2017 | 2008–2017 | Kompakt-Van | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 2378/129, 2499/102 | 3 |

### Vision S1 (id 6911)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2017 – 2019 | 2017–2019 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1398/133 | 1 |
| I Restaylinq (Pro) | 44 | 2019 – i.z. | 2019–2026 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1398/141 | 1 |

### Vision X3 (id 6912)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2017 – 2019 | 2017–2019 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1498/102 | 1 |
| I Restaylinq | 44 | 2019 – 2021 | 2019–2021 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1498/109 | 1 |

### Vision X3 Pro (id 6913)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2021 – 2023 | 2021–2023 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator), Mexaniki (MT) | 1500/109 | 2 |

### Vision X6 (id 6914)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2016 – 2018 | 2016–2018 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1398/133 | 1 |
| I Restaylinq | 44 | 2018 – 2019 | 2018–2019 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1398/141 | 1 |
| I Restaylinq 2 | 241 | 2019 – 2021 | 2019–2021 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1398/141 | 1 |

### Vision X6 Pro (id 6915)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2021 – 2023 | 2021–2023 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1398/141 | 1 |

### Xing Yue (id 3893)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I Restaylinq | 44 | 2021 – 2023 | 2021–2023 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1969/190 | 1 |

### Xing Yue L (id 8319)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I Restaylinq 2 | 241 | 2025 – i.z. | 2025–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1969/265 | 1 |

## Tarixçə

Bax: [AGENT-LOG.md](AGENT-LOG.md).
