# GAZ (make id 21) — bilik faylı

_Sahib: `catalog-make-others`. Yenilənib 2026-10-19. Mənbə: shard `vehicle-generations/21.json` (son import 2026-07-12), `vehicle-catalog.json`, DB (`vehicle_*`), localhost API. Mənbə saytına bu sessiya sorğu göndərilməyib._

## Xülasə

- Mənbədə elan sayı (adCount): **599**; bizim elanlar: **2**
- Kataloq modelləri: **30**; nəsil datası olan: **30** (örtük 100%, səviyyə ok)
- Nəsil: 33, modifikasiya: 40
- Uyğunluq (mərkəzi yoxlayıcı): yoxlanmayıb (mərkəzi yoxlayıcı növbəsində)

## Xüsusiyyətlər, məlum problemlər, qərarlar

- Sovet/Rus modelləri; adlarda düz dırnaq: `21 "Volga"`. DİQQƏT: elan #38 DB-də `21 &quot;Volga&quot;` (HTML-escape olunmuş) saxlanıb — model adı ilə kataloq adı simvol-simvol uyğun gəlmir; SEO hub və filtr bu elanı `21 "Volga"` modelində tapmaya bilər. Kod/məlumat təmizliyi məsələsi (elan yaratma axınında escape) — ayrıca yoxlanmalıdır.
- Elan #66 `GAZel (2705-757)` — bu model kataloqda YOXDUR (kommersiya modeli; köhnə seed-dən qalıb). Kataloqdan heç nə silinməyib; sadəcə qeyd: bu elanın modeli picker-də seçilə bilməz.
- Kurasiya populyar: 31105 "Volga"(404) → 3110 "Volga"(266) → 24 "Volga"(262).
- Son import GAZ-a toxunmayıb; DB ilə JSON tam eynidir.

## Picker: kurasiya olunmuş populyar sıra və qruplar

1. **31105 "Volga"** (model id 404)
2. **3110 "Volga"** (model id 266)
3. **24 "Volga"** (model id 262)

## Son importun (işçi ağac vs HEAD) dəyişiklikləri


## Modellər

| Model | ID | Qrup | Bizim elan | Nəsil | İllər | B1 təkrar id |
|---|---|---|---|---|---|---|
| 12 ZIM | 870 |  |  | 1 | 1948–1960 |  |
| 13 "Chayka" | 577 |  |  | 1 | 1959–1981 |  |
| 14 "Chayka" | 871 |  |  | 1 | 1977–1989 |  |
| 18 | 6080 |  |  | 1 | 1955–1958 |  |
| 21 "Volga" | 6081 |  | 1 | 1 | 1956–1970 |  |
| 22 "Volga" | 6082 |  |  | 1 | 1962–1970 |  |
| 2308 "Ataman" | 6083 |  |  | 1 | 1999–2000 |  |
| 2330 «Tigr» | 6084 |  |  | 1 | 2004–2026 |  |
| 24 "Volga" | 262 |  |  | 2 | 1968–1992 |  |
| 3102 "Volga" | 264 |  |  | 1 | 1982–2009 |  |
| 31029 "Volga" | 265 |  |  | 1 | 1992–1998 |  |
| 3103 "Volga" | 6085 |  |  | 1 | 1997–1997 |  |
| 3105 "Volga" | 6086 |  |  | 1 | 1992–1996 |  |
| 3110 "Volga" | 266 |  |  | 1 | 1997–2008 |  |
| 31105 "Volga" | 404 |  |  | 1 | 2003–2009 |  |
| 3111 "Volga" | 267 |  |  | 1 | 2000–2004 |  |
| 46 | 6087 |  |  | 1 | 1953–1958 |  |
| 61 | 6088 |  |  | 1 | 1941–1948 |  |
| 64 | 6089 |  |  | 1 | 1941–1943 |  |
| 67 | 419 |  |  | 1 | 1943–1953 |  |
| 69 | 445 |  |  | 1 | 1948–1972 |  |
| A | 6090 |  |  | 1 | 1932–1936 |  |
| C40 | 8103 |  |  | 1 | 2024–2026 |  |
| K30 | 8104 |  |  | 1 | 2024–2026 |  |
| K40 | 8111 |  |  | 1 | 2024–2026 |  |
| M-1 | 1366 |  |  | 1 | 1934–1948 |  |
| M-20 "Pobeda" | 562 |  |  | 1 | 1946–1958 |  |
| M-21 | 438 |  |  | 3 | 1956–1970 |  |
| M-72 | 6091 |  |  | 1 | 1955–1958 |  |
| Volga Siber | 974 |  |  | 1 | 2008–2010 |  |

**Kataloqda olmayan modelə istinad edən elanlar:** GAZel (2705-757) (1)

## Model × nəsil detalları

### 12 ZIM (id 870)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1948 – 1960 | 1948–1960 | Sedan | Benzin | Arxa | Mexaniki (MT) | 3485/90 | 1 |

### 13 "Chayka" (id 577)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1959 – 1981 | 1959–1981 | Sedan | Benzin | Arxa | Avtomat (AT) | 5526/195 | 1 |

### 14 "Chayka" (id 871)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1977 – 1989 | 1977–1989 | Sedan | Benzin | Arxa | Avtomat (AT) | 5530/220 | 1 |

### 18 (id 6080)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1955 – 1958 | 1955–1958 | Kupe | Benzin | Arxa | Avtomat (AT) | 620/10 | 1 |

### 21 "Volga" (id 6081)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1956 – 1970 | 1956–1970 | Sedan | Benzin | Arxa | Mexaniki (MT) | 2420/65 | 1 |

### 22 "Volga" (id 6082)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1962 – 1970 | 1962–1970 | Universal, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 2445/75 | 1 |

### 2308 "Ataman" (id 6083)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1999 – 2000 | 1999–2000 | Pikap, tək kabin | Benzin | Tam | Mexaniki (MT) | 2287/98 | 1 |

### 2330 «Tigr» (id 6084)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2004 – i.z. | 2004–2026 | Offroader / SUV, 5 qapı | Dizel | Tam | Mexaniki (MT) | 5900/180 | 1 |

### 24 "Volga" (id 262)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (24) | 32 | 1968 – 1987 | 1968–1987 | Sedan, Universal, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 2445/85, 2445/95 | 2 |
| II (2410) | 45 | 1985 – 1992 | 1985–1992 | Sedan, Universal, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 2445/100, 2445/90 | 2 |

### 3102 "Volga" (id 264)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1982 – 2009 | 1982–2009 | Sedan, Universal, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 1996/136, 2287/130 | 2 |

### 31029 "Volga" (id 265)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1992 – 1998 | 1992–1998 | Sedan, Universal, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 2287/145, 2445/90 | 2 |

### 3103 "Volga" (id 6085)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1997 – 1997 | 1997–1997 | Sedan | Benzin | Ön | Mexaniki (MT) | 2287/150 | 1 |

### 3105 "Volga" (id 6086)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1992 – 1996 | 1992–1996 | Sedan | Benzin | Tam | Mexaniki (MT) | 3400/170 | 1 |

### 3110 "Volga" (id 266)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1997 – 2008 | 1997–2008 | Sedan, Universal, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 2287/131 | 2 |

### 31105 "Volga" (id 404)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2003 – 2009 | 2003–2009 | Sedan | Benzin | Arxa | Mexaniki (MT) | 2286/131 | 1 |

### 3111 "Volga" (id 267)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2000 – 2004 | 2000–2004 | Sedan | Benzin | Arxa | Mexaniki (MT) | 2287/131 | 1 |

### 46 (id 6087)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1953 – 1958 | 1953–1958 | Offroader / SUV, açıq | Benzin | Tam | Mexaniki (MT) | 2111/55 | 1 |

### 61 (id 6088)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1941 – 1948 | 1941–1948 | Universal, 5 qapı | Benzin | Tam | Mexaniki (MT) | 3480/50 | 1 |

### 64 (id 6089)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1941 – 1943 | 1941–1943 | Offroader / SUV, açıq | Benzin | Tam | Mexaniki (MT) | 3285/50 | 1 |

### 67 (id 419)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1943 – 1953 | 1943–1953 | Offroader / SUV, açıq | Benzin | Tam | Mexaniki (MT) | 3285/54 | 1 |

### 69 (id 445)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1948 – 1972 | 1948–1972 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin | Tam | Mexaniki (MT) | 2112/55 | 2 |

### A (id 6090)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1932 – 1936 | 1932–1936 | Fayton | Benzin | Arxa | Mexaniki (MT) | 3285/40 | 1 |

### C40 (id 8103)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2024 – i.z. | 2024–2026 | Sedan | Benzin | Ön | Avtomat (Robot) | 1494/188 | 1 |

### K30 (id 8104)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2024 – i.z. | 2024–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1494/188 | 1 |

### K40 (id 8111)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2024 – 2026 | 2024–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1500/188 | 1 |

### M-1 (id 1366)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1934 – 1948 | 1934–1948 | Sedan | Benzin | Arxa | Mexaniki (MT) | 3285/50 | 1 |

### M-20 "Pobeda" (id 562)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1946 – 1958 | 1946–1958 | Fastbek, Kabriolet | Benzin | Arxa | Mexaniki (MT) | 2111/52 | 2 |

### M-21 (id 438)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1956 – 1958 | 1956–1958 | Sedan | Benzin | Arxa | Mexaniki (MT) | 2432/65 | 1 |
| II | 45 | 1958 – 1962 | 1958–1962 | Sedan | Benzin | Arxa | Mexaniki (MT) | 2400/70 | 1 |
| III | 17 | 1962 – 1970 | 1962–1970 | Sedan | Benzin | Arxa | Mexaniki (MT) | 2400/75 | 1 |

### M-72 (id 6091)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1955 – 1958 | 1955–1958 | Sedan | Benzin | Tam | Mexaniki (MT) | 2112/55 | 1 |

### Volga Siber (id 974)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2008 – 2010 | 2008–2010 | Sedan | Benzin | Ön | Mexaniki (MT) | 1996/141 | 1 |

## Tarixçə

Bax: [AGENT-LOG.md](AGENT-LOG.md).
