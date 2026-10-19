# Kia (make id `8`) — bilik bazası

_Sahibi: `catalog-make-kia`. Son yeniləmə: 2026-10-19. Mənbə adı burada yazılmır — "mənbə" deyilir._
_Əlaqəli fayllar: `NOTES.md` (avtomatik açıq fərqlər), `FACTS.md` (avtomatik kataloq şəkli), `AGENT-LOG.md` (iş jurnalı)._

## 1. Ümumi şəkil

| Göstərici | Dəyər |
|---|---|
| Shard | `backend/src/main/resources/data/vehicle-generations/8.json` |
| Model sayı (shard = `vehicle-catalog.json` = DB) | **74** (shard başlığında `modelCount: 70` köhnədir, kod onu oxumur) |
| Nəsil sayı | JSON-da **210**, DB-də **206** (4 nəsil itir — bax §5.1) |
| Modifikasiya sayı | **524** (14 id iki nəsildə təkrar olunur — bax §5.1) |
| `adCount` (mənbədəki elan sayı, info) | 2907 (HEAD-də 2833) |
| `popularMakeIds`-də yeri | 4-cü (`['4','1','5','8',…]`) — kuratorluq, toxunma |
| Mənbə yoxlaması | 2026-10-18: 4 model yoxlanıb (Avella, Besta, Borrego — uyğun; Sorento — 4 seats fərqi, 2026-10-19 düzəldildi). Qalan 70 model **hələ canlı yoxlanmayıb**. |

### Model siyahısı (74, mənbə adları ilə)
Avella (447), Besta (917), Borrego (5808), Cadenza (975), Capital (1066), Carens (762), Carnival (124), Carstar (5809), Ceed (792), Ceed GT (3882), Ceed SW (3879), Cerato (526), Cerato Koup (1180), Clarus (125), Concord (5810), Elan (5811), Enterprise (5812), EV3 (8170), EV5 (5124), EV6 (4379), EV6 GT (8812), EV9 (5123), Forte (5813), Joice (1367), K3 (3952), K4 (5203), K5 (3886), K7 (3951), K8 (4557), K9 (3953), K900 (3881), KX1 (8343), KX3 (8072), KX5 (8076), Lotze (5814), Magentis (120), Mentor (5815), Mohave (790), Morning (3750), Niro (3735), Opirus (123), Optima (119), Pegas (5002), Picanto (675), Potentia (5816), Pregio (585), Pride (126), ProCeed (3803), Quanlima (5817), Quoris (1836), Ray (3698), Retona (3437), Rio (117), Rio X-Line (3391), Sedona (2422), Seltos (3772), Sephia (9), Shuma (118), Soluto (8905), Sonet (8561), Sorento (122), Soul (910), Soul EV (5818), Spectra (629), Sportage (121), Stinger (3389), Stonic (3744), Tasman (8830), Telluride (3606), Towner (5819), Venga (3526), Visto (5820), X-Trek (3954), XCeed (3880)

Mənbə Kia-da seriya qrupu (`series`) istifadə etmir — hamısı ayrıca modeldir. Trim/bazar bölünmələri **ayrı model** kimi gəlir:
Ceed / Ceed GT / Ceed SW / ProCeed / XCeed; Cerato / Cerato Koup; EV6 / EV6 GT; Rio / Rio X-Line; Soul / Soul EV.
Bazar adları (eyni avtomobil, fərqli ad) **ayrı modellərdir** və birləşdirilməməlidir: Cerato ≈ Forte ≈ K3; Optima ≈ K5 ≈ Magentis;
Cadenza ≈ K7; K900 ≈ K9 ≈ Quoris; Sedona ≈ Carnival; Morning ≈ Picanto; Pride ≈ Rio (köhnə); Spectra ≈ Sephia/Shuma.

### Populyar (kuratorluq — `vehicle-catalog.json` `modelGroups`, toxunma)
| sortOrder | Model | modelId |
|---|---|---|
| 1 | Sorento | 122 |
| 2 | Rio | 117 |
| 3 | Optima | 119 |
| 4 | Sportage | 121 |
| 5 | K5 | 3886 |

Qalan 69 model bir adsız qrupda, əlifba sırası ilə. `/picker-models` 2026-10-19 bu sıranı düzgün qaytarır.
Qeyd: `vehicle-picker-suggestions.json`-da Kia üçün "suggested" siyahısı sadəcə əlifbanın ilk 20 adıdır (Avella…EV6 GT) və
**bizdə olmayan `Bongo`** da var — bu, kuratorluq yox, təsadüfi siyahıdır (bax §5.5).

## 2. Bizim elanlar (`cars`, 2026-10-19)

| Model | Elan | Status | İllər | Nəsil/mod bağlantısı |
|---|---|---|---|---|
| Sorento | 11 | hamısı ACTIVE | 2012, 2014, 2016–2022, 2024×2 | `generation_id`/`modification_id` boş |
| Cerato | 2 | ACTIVE | 2008, 2013 | boş |
| Forte | 1 | ACTIVE | 2019 | boş |
| Optima | 1 | ACTIVE | 2014 | boş |
| Rio | 1 | ACTIVE | 2023 | boş |
| Soul | 1 | ACTIVE | 2010 | boş |

Cəmi 17. Heç bir elan nəsil/modifikasiya id-sinə bağlı deyil → nəsil/mod id dəyişiklikləri elanları qırmır, amma
**model adı** dəyişsə/silinsə (`make='Kia' AND model=…` mətnlə bağlıdır) elan və `/elanlar/kia/<model>` SEO səhifəsi qırılar.
Riskli modellər: Sorento, Cerato, Forte, Optima, Rio, Soul — bunların adı heç vaxt dəyişdirilməməli/silinməməlidir.
Saxlanmış axtarış (saved filter) cədvəli DB-də yoxdur (yalnız `push_subscriptions`).
Data keyfiyyəti: Cerato 2013, Optima 2014, Sorento 2016/2017 elanlarında `fuel_type=ELECTRIC` — kataloq bu nəsillərdə Elektro təklif etmir
(test/seed datası kimi görünür; kataloqla əlaqəsi yoxdur, amma filtr nəticələrində qəribə görünər).

## 3. Model × nəsil (bizim JSON, 2026-10-19)

Nəsil id-ləri **model daxilində** ordinal etiketlərdir, qlobal unikal deyil: 32=I, 44=I Restaylinq, 45=II, 46=II Restaylinq,
449=II Restaylinq 2, 17=III, 281=III Restaylinq, 18=IV, 232=IV Restaylinq, 19=V, 234=V Restaylinq; 10748/10750 kimi böyük id-lər
bazar variantlarıdır. Modifikasiyanın `generationName`-i mötərizəsiz qısa addır ("III"), nəslin `name`-i isə kodla ("III (SL)").

"i.z." = indiyədək; `yearTo` importda cari ilə (2026) yazılır.

#### Avella (`447`) — 1 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 1994 – 2000 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 3 | 1324/76 |

#### Besta (`917`) — 1 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 1985 – 1997 | Minivan | Dizel | Arxa | Mexaniki (MT) | 1 | 2184/65 |

#### Borrego (`5808`) — 1 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2008 – 2011 | Offroader / SUV, 5 qapı | Benzin | Arxa | Avtomat (AT) | 1 | 3778/276 |

#### Cadenza (`975`) — 4 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2009 – 2013 | Sedan | Benzin | Ön | Avtomat (AT) | 1 | 2400/201 |
| I Restaylinq (44) | 2013 – 2016 | Sedan | Benzin | Ön | Avtomat (AT) | 1 | 3342/293 |
| II (45) | 2016 – 2020 | Sedan | Benzin | Ön | Avtomat (AT) | 1 | 3342/290 |
| II Restaylinq (46) | 2020 – i.z. | Sedan | Benzin | Ön | Avtomat (AT) | 1 | 3342/290 |

#### Capital (`1066`) — 1 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 1989 – 1996 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1498/73 |

#### Carens (`762`) — 5 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (FC) (32) | 1999 – 2002 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1 | 1793/109 |
| I Restaylinq (FJ, RS) (44) | 2002 – 2006 | Kompakt-Van | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1594/105, 1991/113 |
| II (FG, UN) (45) | 2006 – 2012 | Kompakt-Van | Benzin, Dizel, Qaz | Ön | Avtomat (AT), Mexaniki (MT) | 5 | 1591/126, 1991/140, 1998/145 |
| III (RP) (17) | 2013 – 2019 | Kompakt-Van | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1591/135, 1685/115, 1685/136 |
| IV (KY) (18) | 2022 – i.z. | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1353/140, 1493/115 |

#### Carnival (`124`) — 5 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 1998 – 2005 | Minivan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 2497/150, 2902/126 |
| I Restaylinq (FJ, RS) (44) | 2002 – 2006 | Minivan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 2497/150, 2902/130 |
| II (45) | 2006 – 2014 | Minivan | Benzin, Dizel, Qaz | Ön | Avtomat (AT), Mexaniki (MT) | 4 | 2199/197, 2656/161, 2656/189 |
| IV (18) | 2020 – i.z. | Minivan | Benzin, Dizel | Ön | Avtomat (AT) | 2 | 2151/199, 3470/249 |
| IV Restaylinq (232) | 2023 – i.z. | Minivan | Benzin, Dizel, Hibrid | Ön | Avtomat (AT) | 3 | 1598/245, 2151/194, 3470/294 |

#### Carstar (`5809`) — 1 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 1999 – 2003 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1 | 1997/139 |

#### Ceed (`792`) — 6 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (ED) (32) | 2006 – 2012 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 6 | 1382/90, 1396/109, 1582/115, 1582/90 |
| I Restaylinq (ED) (44) | 2010 – 2012 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 4 | 1396/109, 1582/128 |
| II (JD) (45) | 2012 – 2015 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 5 | 1396/100, 1396/90, 1582/128, 1591/129 |
| II Restaylinq (JD) (46) | 2015 – 2018 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 5 | 1396/90, 1582/136, 998/100, 998/120 |
| III (CD) (17) | 2018 – 2022 | Hetçbek, 5 qapı | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 3 | 1598/115, 998/120 |
| III Restaylinq (CD) (281) | 2021 – i.z. | Hetçbek, 5 qapı, Universal, 5 qapı | Benzin, Dizel, Hibrid, Plug-in Hibrid | Ön | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 9 | 1580/104, 1598/115, 1598/136, 998/100, 998/120 |

#### Ceed GT (`3882`) — 3 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (YD) (32) | 2012 – 2015 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 2 | 1591/204 |
| I Restaylinq (YD) (44) | 2015 – 2018 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 1591/204 |
| II (45) | 2018 – 2025 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 1591/204 |

#### Ceed SW (`3879`) — 6 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2006 – 2010 | Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1382/90, 1396/109 |
| I Restaylinq (ED) (44) | 2010 – 2012 | Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1396/90, 1582/116, 1582/90 |
| II (JD) (45) | 2012 – 2015 | Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1396/100, 1396/90, 1582/128 |
| II Restaylinq (JD) (46) | 2015 – 2018 | Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 3 | 1396/90, 1582/136, 998/100 |
| III (CD) (17) | 2018 – 2022 | Universal, 5 qapı | Benzin, Dizel, Plug-in Hibrid | Ön | Avtomat (Robot), Mexaniki (MT) | 4 | 1580/105, 1598/115, 998/120 |
| III Restaylinq (DL3) (281) | 2023 – i.z. | Universal, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1 | 1591/150 |

#### Cerato (`526`) — 7 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (LD) (32) | 2004 – 2008 | Hetçbek, 5 qapı, Sedan | Benzin, Dizel | Ön | Mexaniki (MT) | 4 | 1493/102, 1599/105 |
| I Restaylinq (LD) (44) | 2006 – 2009 | Hetçbek, 5 qapı, Sedan | Benzin, Dizel, Qaz | Ön | Avtomat (AT), Mexaniki (MT) | 6 | 1493/102, 1582/115, 1591/122, 1599/105 |
| II (TD) (45) | 2008 – 2013 | Hetçbek, 5 qapı, Kupe, Sedan | Benzin, Dizel, Qaz | Ön | Avtomat (AT), Mexaniki (MT) | 7 | 1582/128, 1591/120, 1591/124, 1591/126 |
| III (YD) (17) | 2013 – 2016 | Hetçbek, 5 qapı, Kupe, Sedan | Benzin | Ön | Mexaniki (MT) | 3 | 1591/130, 1591/204, 1999/150 |
| III Restaylinq (YD) (281) | 2016 – 2020 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1591/130 |
| IV (BD) (18) | 2018 – 2021 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1591/128 |
| IV Restaylinq (BD) (232) | 2021 – i.z. | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1591/128 |

#### Cerato Koup (`1180`) — 2 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| II (45) | 2013 – 2016 | Kupe | Benzin | Ön | Avtomat (AT), Mexaniki (MT) | 4 | 2000/150, 2000/173 |
| I (32) | 2008 – 2013 | Kupe | Benzin | Ön | Avtomat (AT), Mexaniki (MT) | 4 | 1600/126, 2000/150 |

#### Clarus (`125`) — 2 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 1996 – 1998 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1793/116 |
| II (45) | 1998 – 2001 | Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 2 | 1793/116 |

#### Concord (`5810`) — 1 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 1987 – 1995 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1998/99 |

#### Elan (`5811`) — 1 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 1996 – 1999 | Kabriolet | Benzin | Ön | Mexaniki (MT) | 1 | 1793/136 |

#### Enterprise (`5812`) — 1 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 1997 – 2002 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 | 2497/205 |

#### EV3 (`8170`) — 1 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2024 – i.z. | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | 1 | EV/204 |

#### EV5 (`5124`) — 1 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2024 – 2026 | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | 2 | EV/218 |

#### EV6 (`4379`) — 1 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2021 – i.z. | Hetçbek, 5 qapı | Elektro | Arxa | Avtomat (Reduktor) | 1 | EV/167 |

#### EV6 GT (`8812`) — 1 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2021 – 2026 | Hetçbek, 5 qapı | Elektro | Tam | Avtomat (Reduktor) | 1 | EV/576 |

#### EV9 (`5123`) — 1 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2023 – i.z. | Offroader / SUV, 5 qapı | Elektro | Arxa | Avtomat (Reduktor) | 1 | EV/204 |

#### Forte (`5813`) — 6 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2008 – 2013 | Hetçbek, 5 qapı, Kupe, Sedan | Benzin, Dizel, Qaz | Ön | Avtomat (AT), Avtomat (Variator), Mexaniki (MT) | 6 | 1582/128, 1591/114, 1591/123, 1591/124, 1591/140 |
| II (45) | 2013 – 2016 | Kupe, Sedan | Benzin | Ön | Avtomat (AT), Mexaniki (MT) | 2 | 1591/201, 1998/201 |
| II Restaylinq (46) | 2016 – 2018 | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 2 | 1591/201, 1999/149 |
| I (China Market) (32) | 2017 – 2022 | Sedan | Benzin, Dizel, Qaz | Ön | Avtomat (AT), Avtomat (Variator), Mexaniki (MT) | 4 | 1582/128, 1591/114, 1591/123, 1591/124 |
| III (CD/China Market) (17) | 2018 – 2021 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1591/201 |
| III Restaylinq (CD) (281) | 2021 – i.z. | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1591/201 |

#### Joice (`1367`) — 1 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 1999 – 2004 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1 | 1997/120 |

#### K3 (`3952`) — 7 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (YD) (32) | 2012 – 2015 | Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 2 | 1582/128, 1591/140 |
| I Restaylinq (YD) (44) | 2015 – 2018 | Hetçbek, 5 qapı, Sedan | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 3 | 1582/136, 1591/132 |
| II (BD) (45) | 2018 – 2021 | Hetçbek, 5 qapı, Sedan | Benzin, Dizel, Elektro | Ön | Avtomat (Reduktor), Avtomat (Robot), Avtomat (Variator) | 5 | 1353/130, 1591/204, 1598/123, 1598/136, EV/184 |
| II (China Market) (45) | 2019 – 2022 | Sedan | Benzin, Dizel, Elektro | Ön | Avtomat (Reduktor), Avtomat (Robot), Avtomat (Variator) | 4 | 1353/130, 1598/123, 1598/136, EV/184 |
| II Restaylinq (BD) (46) | 2021 – 2024 | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Avtomat (Robot), Avtomat (Variator) | 2 | 1591/204, 1598/123 |
| II Restaylinq (China Market) (10750) | 2022 – i.z. | Sedan | Benzin | Ön | Avtomat (Robot) | 1 | 1353/140 |
| III (17) | 2023 – i.z. | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 2 | 1598/121, 1600/121 |

#### K4 (`5203`) — 2 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (China Market) (32) | 2014 – 2018 | Sedan | Benzin | Ön | Avtomat (AT), Avtomat (Robot) | 2 | 1597/175, 1598/190 |
| I (32) | 2024 – i.z. | Sedan | Benzin | Ön | Avtomat (AT), Avtomat (Robot) | 2 | 1597/175, 1598/190 |

#### K5 (`3886`) — 5 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (TF) (32) | 2010 – 2013 | Sedan | Benzin, Hibrid, Qaz | Ön | Avtomat (AT), Mexaniki (MT) | 4 | 1998/144, 1998/150, 1998/165 |
| I Restaylinq (TF) (44) | 2013 – 2015 | Sedan | Benzin, Hibrid, Qaz | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1998/155, 1998/172, 1998/190 |
| II (JF) (45) | 2015 – 2020 | Sedan | Benzin, Dizel, Hibrid, Qaz | Ön | Avtomat (AT), Avtomat (Robot) | 4 | 1591/180, 1685/141, 1999/151, 1999/195 |
| III (DL3) (17) | 2019 – i.z. | Sedan | Benzin, Hibrid, Qaz | Ön | Avtomat (AT), Avtomat (Robot) | 3 | 1497/170, 1999/146, 1999/195 |
| III Restaylinq (DL3) (281) | 2023 – i.z. | Sedan | Benzin, Hibrid, Qaz | Ön | Avtomat (AT) | 3 | 1598/180, 1999/146, 1999/152 |

#### K7 (`3951`) — 4 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (VG) (32) | 2009 – 2012 | Sedan | Benzin, Qaz | Ön | Avtomat (AT) | 2 | 2359/180, 2636/165 |
| I Restaylinq (VG) (44) | 2012 – 2015 | Sedan | Benzin, Hibrid, Qaz | Ön | Avtomat (AT) | 3 | 2359/159, 2359/201, 2999/235 |
| II (YG) (45) | 2016 – 2019 | Sedan | Benzin, Dizel, Hibrid, Qaz | Ön | Avtomat (AT) | 4 | 2199/202, 2359/190, 2359/200, 2999/235 |
| II Restaylinq (YG) (46) | 2020 – 2021 | Sedan | Benzin, Dizel, Hibrid, Qaz | Ön | Avtomat (AT) | 4 | 2199/202, 2359/200, 2497/198, 2999/235 |

#### K8 (`4557`) — 2 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2021 – 2024 | Sedan | Benzin, Hibrid, Qaz | Ön | Avtomat (AT) | 3 | 1598/230, 2497/198, 3470/240 |
| I Restaylinq (44) | 2024 – i.z. | Sedan | Benzin, Hibrid | Ön | Avtomat (AT) | 2 | 1598/245, 2497/198 |

#### K9 (`3953`) — 2 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I Restaylinq (KH) (44) | 2014 – 2018 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 | 3342/300 |
| II Restaylinq (46) | 2021 – i.z. | Sedan | Benzin | Tam | Avtomat (AT) | 1 | 3342/249 |

#### K900 (`3881`) — 1 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| II (45) | 2018 – 2022 | Sedan | Benzin | Tam | Avtomat (AT) | 1 | 3342/249 |

#### KX1 (`8343`) — 1 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2018 – i.z. | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 1368/100 |

#### KX3 (`8072`) — 1 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2019 – 2023 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1 | 1500/115 |

#### KX5 (`8076`) — 2 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2016 – 2018 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1 | 1591/177 |
| I Restaylinq (44) | 2019 – 2022 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1 | 1591/177 |

#### Lotze (`5814`) — 3 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (MG) (32) | 2005 – 2007 | Sedan | Benzin, Dizel, Qaz | Ön | Avtomat (AT), Mexaniki (MT) | 5 | 1798/138, 1991/146, 1998/136 |
| II (MG Advance) (45) | 2007 – 2008 | Sedan | Benzin, Qaz | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1998/141, 1998/163 |
| III (MG Innovation) (17) | 2008 – 2010 | Sedan | Benzin, Qaz | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1998/141, 1998/163 |

#### Magentis (`120`) — 2 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2000 – 2003 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1997/136 |
| I Restaylinq (44) | 2003 – 2006 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1997/136 |

#### Mentor (`5815`) — 2 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 1996 – 2001 | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 2 | 1498/80 |
| II (45) | 2001 – 2002 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1594/100 |

#### Mohave (`790`) — 3 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2008 – 2016 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT) | 2 | 2959/250, 3778/274 |
| I Restaylinq (44) | 2016 – 2019 | Offroader / SUV, 5 qapı | Dizel | Tam | Avtomat (AT) | 1 | 2959/250 |
| I Restaylinq 2 (HM2) (241) | 2019 – i.z. | Offroader / SUV, 5 qapı | Dizel | Tam | Avtomat (AT) | 1 | 2959/250 |

#### Morning (`3750`) — 7 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2004 – 2007 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 999/61 |
| I Restaylinq (44) | 2007 – 2008 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 999/64 |
| I Restaylinq 2 (241) | 2008 – 2010 | Hetçbek, 5 qapı | Benzin, Qaz | Ön | Avtomat (AT), Mexaniki (MT) | 2 | 999/64, 999/67 |
| I Restaylinq 3 (292) | 2010 – 2011 | Hetçbek, 5 qapı | Benzin, Qaz | Ön | Avtomat (AT), Mexaniki (MT) | 2 | 999/72 |
| II (45) | 2011 – 2017 | Hetçbek, 5 qapı | Benzin, Qaz | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 998/69, 998/82 |
| III (17) | 2017 – 2020 | Hetçbek, 5 qapı | Benzin, Qaz | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 998/74, 998/76 |
| III Restaylinq (281) | 2020 – i.z. | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (AT) | 1 | 998/76 |

#### Niro (`3735`) — 3 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (DE) (32) | 2016 – 2019 | Offroader / SUV, 5 qapı | Elektro, Hibrid, Plug-in Hibrid | Ön | Avtomat (Reduktor), Avtomat (Robot) | 3 | 1580/105, EV/136 |
| I Restaylinq (44) | 2018 – 2022 | Offroader / SUV, 5 qapı | Elektro, Hibrid, Plug-in Hibrid | Ön | Avtomat (Reduktor), Avtomat (Robot) | 3 | 1591/105, EV/136 |
| II (SG2) (45) | 2022 – i.z. | Offroader / SUV, 5 qapı | Benzin, Elektro, Hibrid, Plug-in Hibrid | Ön | Avtomat (AT), Avtomat (Reduktor), Avtomat (Robot) | 4 | 1580/141, 1600/139, 1600/180, EV/201 |

#### Opirus (`123`) — 2 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2003 – 2007 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 2972/187 |
| I Restaylinq (44) | 2006 – 2011 | Sedan | Benzin | Ön | Avtomat (AT) | 1 | 3497/203 |

#### Optima (`119`) — 7 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (GD) (32) | 2000 – 2006 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1997/136 |
| II (MG) (45) | 2005 – 2008 | Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 2 | 1991/140, 1998/136 |
| II Restaylinq (MG) (46) | 2008 – 2010 | Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1991/140, 1998/136 |
| III (TF) (17) | 2010 – 2013 | Sedan | Benzin, Dizel, Hibrid, Qaz | Ön | Avtomat (AT), Mexaniki (MT) | 5 | 1685/134, 1998/150, 1998/157, 2359/190 |
| III Restaylinq (TF) (281) | 2013 – 2016 | Sedan | Benzin, Dizel, Hibrid | Ön | Avtomat (AT), Mexaniki (MT) | 4 | 1685/134, 1999/150, 1999/190 |
| IV (JF) (18) | 2015 – 2018 | Sedan, Universal, 5 qapı | Benzin, Dizel, Hibrid, Plug-in Hibrid | Ön | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 8 | 1596/178, 1685/141, 1999/163, 1999/205 |
| IV Restaylinq (JF) (232) | 2018 – 2020 | Sedan, Universal, 5 qapı | Benzin, Dizel, Hibrid | Ön | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 7 | 1591/180, 1598/134, 1598/136, 1999/205 |

#### Pegas (`5002`) — 1 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2017 – i.z. | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1368/95 |

#### Picanto (`675`) — 7 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (SA) (32) | 2003 – 2011 | Hetçbek, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1120/75, 999/60 |
| I Restaylinq (SA) (44) | 2007 – 2011 | Hetçbek, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1120/75, 999/60 |
| II (TA) (45) | 2011 – 2015 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 2 | 1248/85, 998/69 |
| II Restaylinq (TA) (46) | 2015 – 2017 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Qaz | Ön | Mexaniki (MT) | 3 | 998/65, 998/67 |
| III (JA) (17) | 2017 – 2021 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 998/67 |
| III Restaylinq (JA) (281) | 2021 – 2023 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 998/67 |
| III Restaylinq 2 (296) | 2023 – i.z. | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 998/62 |

#### Potentia (`5816`) — 1 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 1992 – 2001 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 | 1998/140 |

#### Pregio (`585`) — 2 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 1995 – 2003 | Furqon, Minivan | Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3 | 2476/94, 2956/86 |
| I Restaylinq (44) | 2003 – 2007 | Furqon, Minivan | Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3 | 2476/94, 2665/83 |

#### Pride (`126`) — 3 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 1991 – 2000 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 4 | 1138/52, 1138/61, 1323/64, 1323/73 |
| II (45) | 2005 – 2011 | Hetçbek, 5 qapı, Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 6 | 1399/95, 1493/112 |
| III (17) | 2011 – 2017 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 5 | 1396/108, 1396/90 |

#### ProCeed (`3803`) — 2 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| III (CD/China Market) (17) | 2018 – 2021 | Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 3 | 1598/136, 998/120 |
| III Restaylinq (CD) (281) | 2021 – 2025 | Universal, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1 | 1482/140 |

#### Quanlima (`5817`) — 1 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (BL) (32) | 2002 – 2006 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1341/60 |

#### Quoris (`1836`) — 3 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2012 – 2014 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 | 3342/300 |
| I Restaylinq (44) | 2014 – 2015 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 | 3778/334 |
| I Restaylinq 2 (241) | 2015 – 2018 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 | 3778/334 |

#### Ray (`3698`) — 3 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2011 – 2017 | Mikrovan | Benzin | Ön | Mexaniki (MT) | 1 | 998/78 |
| I Restaylinq (44) | 2017 – 2022 | Mikrovan | Benzin | Ön | Avtomat (AT) | 1 | 998/78 |
| I Restaylinq 2 (241) | 2022 – i.z. | Mikrovan | Benzin | Ön | Avtomat (AT) | 1 | 998/76 |

#### Retona (`3437`) — 2 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 1998 – 2000 | Offroader / SUV, 3 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 3 | 1998/128, 1998/83 |
| I Restaylinq (44) | 2000 – 2003 | Offroader / SUV, 3 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 3 | 1998/128, 1998/83 |

#### Rio (`117`) — 8 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (FC) (32) | 1999 – 2002 | Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 2 | 1343/75 |
| I Restaylinq (44) | 2002 – 2005 | Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 2 | 1343/82 |
| II (45) | 2005 – 2009 | Hetçbek, 5 qapı, Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 6 | 1399/97, 1493/110 |
| II Restaylinq (46) | 2009 – 2011 | Hetçbek, 5 qapı, Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 6 | 1399/95, 1493/109, 1493/110 |
| III (17) | 2011 – 2015 | Hetçbek, 5 qapı, Sedan | Benzin, Dizel | Ön | Mexaniki (MT) | 4 | 1120/75, 1248/84, 1248/86, 1591/75 |
| III Restaylinq (281) | 2015 – 2017 | Hetçbek, 5 qapı, Sedan | Benzin, Dizel | Ön | Mexaniki (MT) | 3 | 1100/75, 1396/107 |
| IV (18) | 2016 – 2020 | Hetçbek, 5 qapı, Sedan | Benzin, Dizel | Ön | Mexaniki (MT) | 4 | 1120/75, 1248/85, 1396/77, 998/100 |
| IV Restaylinq (FB) (232) | 2020 – i.z. | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 2 | 1368/100 |

#### Rio X-Line (`3391`) — 2 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2017 – 2021 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 1368/100 |
| I Restaylinq (44) | 2020 – 2022 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 1368/100 |

#### Sedona (`2422`) — 4 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 1998 – 2006 | Minivan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 2497/165, 2902/126 |
| II (45) | 2005 – 2010 | Minivan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 2656/189, 2902/185 |
| II Restaylinq (46) | 2010 – 2014 | Minivan | Benzin | Ön | Avtomat (AT) | 1 | 3470/275 |
| III (17) | 2014 – 2021 | Minivan | Benzin | Ön | Avtomat (AT) | 1 | 3341/276 |

#### Seltos (`3772`) — 2 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2019 – i.z. | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (Robot), Mexaniki (MT) | 2 | 1591/121, 1598/136 |
| I Restaylinq (44) | 2022 – i.z. | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1 | 1999/140 |

#### Sephia (`9`) — 4 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 1992 – 1994 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1498/105 |
| I Restaylinq (44) | 1994 – 1998 | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 2 | 1498/80 |
| II (45) | 1997 – 2001 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1498/80 |
| II Restaylinq (46) | 2001 – 2004 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1594/101 |

#### Shuma (`118`) — 1 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| II (45) | 2001 – 2004 | Liftbek, Sedan | Benzin | Ön | Mexaniki (MT) | 2 | 1594/101 |

#### Soluto (`8905`) — 1 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2019 – i.z. | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1368/95 |

#### Sonet (`8561`) — 2 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2020 – 2024 | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1493/100, 1493/115, 998/120 |
| I Restaylinq (44) | 2024 – i.z. | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1493/115, 998/120 |

#### Sorento (`122`) — 8 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (BL) (32) | 2002 – 2006 | Offroader / SUV, 5 qapı | Benzin, Dizel | Arxa, Tam | Avtomat (AT), Mexaniki (MT) | 3 | 2351/139, 2497/140 |
| I Restaylinq (BL) (44) | 2007 – 2009 | Offroader / SUV, 5 qapı | Benzin, Dizel | Arxa, Tam | Avtomat (AT), Mexaniki (MT) | 3 | 2497/145, 3342/238 |
| II (XM) (45) | 2009 – 2012 | Offroader / SUV, 5 qapı | Benzin, Dizel, Qaz | Ön | Avtomat (AT), Mexaniki (MT) | 4 | 1995/150, 2359/175, 2656/162 |
| II Restaylinq (XM) (46) | 2012 – 2021 | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1995/150, 2359/175 |
| III (UM, Prime) (17) | 2014 – 2020 | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT) | 2 | 1995/186, 1998/240 |
| III Restaylinq (UM, Prime) (281) | 2017 – 2020 | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT) | 2 | 1995/185, 1998/240 |
| IV (MQ4) (18) | 2020 – 2024 | Offroader / SUV, 5 qapı | Benzin, Dizel, Hibrid, Plug-in Hibrid | Tam, Ön | Avtomat (AT), Avtomat (Robot) | 4 | 1598/230, 1598/261, 2151/199, 2497/180 |
| IV Restaylinq (232) | 2023 – i.z. | Offroader / SUV, 5 qapı | Benzin, Dizel, Hibrid, Plug-in Hibrid | Tam, Ön | Avtomat (AT), Avtomat (Robot) | 4 | 1598/235, 1598/252, 2151/194, 2497/179 |

#### Soul (`910`) — 6 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2008 – 2011 | Hetçbek, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1582/116, 1591/124 |
| I Restaylinq (44) | 2011 – 2014 | Hetçbek, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1582/128, 1591/129 |
| II (45) | 2013 – 2016 | Hetçbek, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 2 | 1582/128, 1591/124 |
| II Restaylinq (46) | 2016 – 2019 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 1591/124 |
| III (DL3) (17) | 2019 – i.z. | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 1591/123 |
| III Restaylinq (281) | 2022 – i.z. | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1 | 1591/123 |

#### Soul EV (`5818`) — 1 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2014 – 2019 | Hetçbek, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | 1 | EV/110 |

#### Spectra (`629`) — 4 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2000 – 2001 | Liftbek, Sedan | Benzin | Ön | Mexaniki (MT) | 2 | 1498/88, 1793/127 |
| I Restaylinq (44) | 2001 – 2004 | Liftbek, Sedan | Benzin | Ön | Mexaniki (MT) | 2 | 1493/96, 1793/127 |
| I Restaylinq 2 (241) | 2004 – 2011 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1591/101 |
| II (JE, KM) (45) | 2004 – 2008 | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Avtomat (AT) | 2 | 1975/134 |

#### Sportage (`121`) — 13 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (JA) (32) | 1993 – 2006 | Offroader / SUV, 5 qapı | Benzin, Dizel | Arxa, Tam | Avtomat (AT), Mexaniki (MT) | 3 | 1998/83, 1998/95 |
| I Restaylinq (JA) (44) | 1998 – 2006 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Mexaniki (MT) | 2 | 1998/118, 1998/83 |
| II (JE, KM) (45) | 2004 – 2008 | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1975/141, 1991/112 |
| II Restaylinq (JE, KM) (46) | 2007 – 2010 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1975/140, 1991/112 |
| II Restaylinq 2 (JE, KM) (449) | 2008 – 2010 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1975/140, 1991/112 |
| III (SL) (17) | 2010 – 2014 | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 4 | 1591/135, 1685/115, 1995/136, 1999/160 |
| III Restaylinq (SL) (281) | 2014 – 2016 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1591/135, 1685/115, 1995/136 |
| IV (QL) (18) | 2015 – 2019 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 4 | 1591/132, 1685/115, 1685/141, 1995/136 |
| III (CD/China Market) (17) | 2018 – 2021 | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 4 | 1591/135, 1685/115, 1995/136, 1999/160 |
| IV Restaylinq (QL) (232) | 2018 – 2021 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 4 | 1591/132, 1598/115, 1598/136, 1995/185 |
| III Restaylinq (China Market) (10748) | 2021 – i.z. | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1 | 1497/200 |
| V (19) | 2021 – i.z. | Offroader / SUV, 5 qapı | Benzin, Dizel, Hibrid, Plug-in Hibrid | Tam, Ön | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 6 | 1598/116, 1598/150, 1598/180, 1598/248, 1998/186 |
| V Restaylinq (234) | 2024 – i.z. | Offroader / SUV, 5 qapı | Benzin, Dizel, Hibrid, Qaz | Tam, Ön | Avtomat (AT), Avtomat (DHT), Avtomat (Robot), Mexaniki (MT) | 5 | 1600/136, 1600/180, 1600/230, 2000/146 |

#### Stinger (`3389`) — 2 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2017 – 2021 | Liftbek | Benzin, Dizel | Arxa | Avtomat (AT) | 2 | 1998/197, 2199/200 |
| I Restaylinq (44) | 2020 – 2024 | Liftbek | Benzin | Arxa | Avtomat (AT) | 1 | 1998/197 |

#### Stonic (`3744`) — 2 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2017 – 2021 | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 3 | 1582/110, 998/100 |
| I Restaylinq (44) | 2021 – i.z. | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 998/100 |

#### Tasman (`8830`) — 1 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2025 – i.z. | Pikap, ikiqat kabin, Pikap, tək kabin | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 6 | 2151/210, 2151/281, 2497/281 |

#### Telluride (`3606`) — 1 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I Restaylinq (44) | 2023 – i.z. | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1 | 3778/295 |

#### Towner (`5819`) — 1 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (FC) (32) | 1999 – 2002 | Minivan | Benzin, Qaz | Ön | Mexaniki (MT) | 2 | 796/40, 796/43 |

#### Venga (`3526`) — 2 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2009 – 2014 | Kompakt-Van | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 1396/75, 1396/90 |
| I Restaylinq (KH) (44) | 2014 – 2018 | Kompakt-Van | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 1396/90 |

#### Visto (`5820`) — 1 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 1999 – 2004 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 798/54 |

#### X-Trek (`3954`) — 1 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2003 – 2006 | Kompakt-Van | Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 2 | 1991/113 |

#### XCeed (`3880`) — 2 nəsil
| Nəsil (id) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod | Mühərrik (cc/hp) |
|---|---|---|---|---|---|---|---|
| I (32) | 2019 – 2023 | Offroader / SUV, 5 qapı | Benzin, Dizel, Plug-in Hibrid | Ön | Avtomat (Robot), Mexaniki (MT) | 4 | 1580/141, 1598/115, 998/120 |
| I Restaylinq (44) | 2022 – i.z. | Hetçbek, 5 qapı | Benzin, Dizel, Hibrid | Ön | Avtomat (Robot), Mexaniki (MT) | 4 | 1580/141, 1598/136, 998/120 |


## 4. Mənbədən bilərəkdən fərqlər

Yoxdur. Qeyri-adi görünən, amma **mənbənin öz etiketi olan** dəyərlər (dəyişmə — paritet pozular):
- Sorento **II Restaylinq (XM) 2012 – 2021** — real həyatda XM 2014-də bitib, amma mənbənin `yearsLabel`-i məhz belədir
  (2026-10-18 yoxlamasında `yearsLabel` müqayisəsi uyğun çıxdı). III (UM) 2014–2020 ilə üst-üstə düşür; 2015–2020 Sorento üçün picker iki nəsil göstərir — bu, mənbədəki kimidir.
- Sorento I Restaylinq (BL) 2007–2009 Arxa ötürücülü dizellər, Sportage I/I Restaylinq üst-üstə düşən illər (1993–2006 / 1998–2006) — mənbə belədir.
- Forte "I (China Market) 2017 – 2022", K4 "I (China Market) 2014 – 2018" — mənbənin adlarıdır.

## 5. Məlum xüsusiyyətlər, keçmiş xətalar

### 5.1 Eyni nəsil id-li iki nəsil (AÇIQ — kod xətası, bizdə düzəldilə bilməz)
Mənbə eyni modeldə eyni nəsil id-si ilə iki ayrı kart verir (adı/illəri/şəkli fərqli):

| Model | gen id | Kart A | Kart B (DB-də itir) |
|---|---|---|---|
| Forte (5813) | 32 | I, 2008 – 2013 (6 mod) | I (China Market), 2017 – 2022 (4 mod) |
| K3 (3952) | 45 | II (BD), 2018 – 2021 (5) | II (China Market), 2019 – 2022 (4) |
| K4 (5203) | 32 | I (China Market), 2014 – 2018 (2) | **I, 2024 – i.z. (2)** — cari K4! |
| Sportage (121) | 17 | III (SL), 2010 – 2014 (4) | III (CD/China Market), 2018 – 2021 (4) |

Nəticələr:
1. `VehicleCatalogBackfillRunner.backfillGenerationsAndModifications` nəsli `(modelDbId, legacyId)` açarı ilə yazır, DB-də
   `uq_vehicle_generations_model_legacy (model_id, legacy_source_id)` var → Kart B DB-yə düşmür. API: K4 üçün `years` yalnız 2014–2018,
   `?year=2025` boş; Forte 2019, K3 2019–2022, Sportage 2018–2021 üçün China Market nəsli picker-də yoxdur.
2. İmport (`scripts/fetch-external-autocatalog.py` `build_make_shard`) nəsil qutusunu `gen_id:yearsLabel` ilə, aşkarlanan modları isə
   `(model_id, gen_id)` ilə saxlayır → hər iki karta **eyni** modlar düşür (14 təkrar mod id). Hansı modun hansı karta aid olduğunu
   JSON-dan bilmək olmur; canlı yoxlama lazımdır.
3. Yoxlayıcı (`scripts/verify-catalog-vs-external.py` `diff_models`) nəsilləri `{g["id"]: g}` ilə indeksləyir → cütün biri gizlənir, bu fərqi tapa bilmir.

### 5.2 Backfill yalnız əlavə edir (AÇIQ — kod)
`VehicleCatalogBackfillRunner` mövcud nəsil/modifikasiyanı yeniləmir (`existingModificationIds.contains → continue`).
JSON-da edilən düzəlişlər (məs. 2026-10-19 Sorento `seats`) işləyən API-yə (DB) **avtomatik keçmir** — DB-də ayrıca yeniləmə lazımdır.

### 5.3 2012 Sorento Hibrid/Plug-in Hibrid (HƏLL — kod, commit f8cb5211)
`VehicleCatalogService.supplementModificationsFromSpecs` model üzrə specləri hər nəslə yayırdı. İndi API 2012 üçün:
gen 45 → Benzin, Dizel, Qaz; gen 46 → Benzin, Dizel; yalnız il → Benzin, Dizel, Qaz (mənbə ilə eyni). 2026-10-19 yoxlanıldı.

### 5.4 Sorento seats (JSON-da HƏLL 2026-10-19)
Mod 82471, 82470 (I BL), 79812, 80952 (III Restaylinq UM) — `seats null → 5`. Digər `seats: null` modlar (cəmi 43) mənbədə də boşdur — doldurma.

### 5.5 Picker "suggested" siyahısı
`backend/src/main/resources/data/vehicle-picker-suggestions.json` Kia: əlifbanın ilk 20 adı + `Bongo` (bizdə yoxdur). Mənbədə Bongo olub-olmadığı canlı yoxlanmalıdır.

### 5.6 İmport diff (2026-10-19, commit olunmamış)
8.json: HEAD ilə eyni idi (yalnız bu sessiyanın seats düzəlişi). `vehicle-catalog.json` Kia: yalnız `adCount 2833 → 2907`; populyar qruplar və 74 model eynidir.
