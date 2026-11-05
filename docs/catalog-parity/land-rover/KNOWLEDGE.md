# Land Rover (make id `20`) — bilik bazası

_Sahib: `catalog-make-land-rover`. Son yeniləmə: 2026-10-19. Mənbə: `vehicle-generations/20.json`,
DB (`vehicle_*` cədvəlləri), işləyən API (localhost:8080), `cars` cədvəli. Mənbəyə canlı sorğu bu
sessiyada edilməyib (koordinator qadağası) — mənbə ilə uyğunluq yalnız mərkəzi checker-in
`NOTES.md`-yə yazdığı nəticələrlə təsdiqlənir._

## 1. Bizdə məlumat haradan gəlir (vacib)

- **Servis əvvəlcə DB-dən oxuyur.** `VehicleCatalogService.computeGenerationsForMake` →
  `loadGenerationsFromDatabase(makeId)`; DB-də marka varsa classpath shard-ı (`20.json`) **heç
  oxunmur**. Land Rover DB-dədir (`vehicle_makes.id=222`, `legacy_source_id='20'`).
- Nəticə: **`20.json`-u redaktə etmək işləyən saytı dəyişmir.** `VehicleCatalogBackfillRunner`
  (default söndürülü, `app.vehicle-catalog.run-backfill`) yalnız *olmayan* `legacy_source_id`
  sətirlərini əlavə edir — mövcud nəsil/modifikasiyanı yeniləmir, silmir. Yəni JSON-da il, ad,
  yanacaq düzəlişi DB-yə avtomatik keçmir; ayrıca DB sinxronizasiya addımı lazımdır.
- 2026-10-19 vəziyyəti: **JSON = DB = API**, 41 nəsil, 141 modifikasiya, hər sahə (ban, yanacaq,
  ötürücü, qutu, cc, hp) eyni. Yoxlama skripti: AGENT-LOG 2026-10-19 girişinə bax.
- `vehicle-model-specs.json` Land Rover üçün 10 model-səviyyəli spec saxlayır (Series II-də DIESEL
  də var). f8cb5211-dən sonra bunlar yalnız modifikasiyası **olmayan** nəslə doldurulur; Land
  Roverin bütün 41 nəslində real modifikasiya var → spec heç yerə sızmır (API təsdiqlədi:
  Series II yalnız Benzin göstərir). f8cb5211-dən əvvəlki kodla Series II-yə Dizel spec-i sıza bilərdi (yoxlanmayıb, kod artıq düzəlib).

## 2. Model dəsti, adlar, qruplaşdırma, populyar sıra

Mənbə Range Rover ailəsini **ayrı modellər** kimi verir, "RR " prefiksi ilə: `RR Evoque`,
`RR Sport`, `RR Velar`. Əsas `Range Rover` (L322/L405/L460 və s.) ayrıca modeldir. Adlı qrup
(`modelGroups[].name`) **yoxdur** — heç bir model qrupa bükülməyib, hamısı öz seçimidir.

| # | modelId | Ad (mənbə ilə eyni) | Populyar (sortOrder) | DB id | Nəsil | Mod | Bizim elan (ACTIVE) |
|---|---|---|---|---|---|---|---|
| 1 | 239 | Range Rover | bəli (1) | 2826 | 8 | 26 | 3 |
| 2 | 241 | Discovery | bəli (2) | 2827 | 8 | 24 | 0 |
| 3 | 242 | Defender | bəli (3) | 2828 | 3 | 14 | 0 |
| 4 | 2451 | Discovery Sport | bəli (4) | 2829 | 3 | 10 | 0 |
| 5 | 243 | Freelander | yox | 2830 | 5 | 20 | 0 |
| 6 | 1257 | RR Evoque | yox | 2831 | 4 | 23 | 0 |
| 7 | 240 | RR Sport | yox | 2832 | 5 | 13 | 1 |
| 8 | 3347 | RR Velar | yox | 2833 | 2 | 6 | 2 |
| 9 | 6077 | Series I | yox | 2834 | 1 | 2 | 0 |
| 10 | 6078 | Series II | yox | 2835 | 1 | 1 | 0 |
| 11 | 6079 | Series III | yox | 2836 | 1 | 2 | 0 |

- **Kurasiya olunmuş populyar sıra** (`vehicle-catalog.json` → make 20 `modelGroups`, toxunulmaz):
  Range Rover → Discovery → Defender → Discovery Sport, sonra qalan 7 model əlifba ilə (popular=false,
  sortOrder 0). DB-də də eyni (`vehicle_models.popular/sort_order`). `/picker-models` bu sıranı verir.
- Land Rover `popularMakeIds`-də sonuncudur (`"20"`). Importun `POPULAR_MAKE_ORDER`-də də son →
  mərkəzi checker Land Roverə ən axırda çatır.
- `vehicle-picker-suggestions.json["20"]` bütün 11 modeli sadalayır → `/picker-models`-də 11-nin
  hamısı `suggested:true`. "Təklif olunan" çipi faktiki seçim etmir (Series I/II/III də "suggested").
  Fayl paylaşılandır — dəyişiklik təklifi kimi verilib, edilməyib.

## 3. Nəsillər (dəqiq illər) və seçimlər

Nəsil id-ləri mənbənin **model daxilində** nömrələməsidir (məs. `32` hər modelin ilk nəslidir) —
qlobal unikal deyil; açar həmişə `(modelId, generationId)`. "i.z." = hal-hazırda, `yearTo=2026`.
Ötürücü: Tam = AWD, Ön = FWD. Hamısı mənbədən olduğu kimi; bilərəkdən fərqimiz **yoxdur**.

### Range Rover (239)
| gen | Ad | İllər | Ban | Yanacaq | Qutu | Ötürücü | Modifikasiyalar (cc/hp) |
|---|---|---|---|---|---|---|---|
| 32 | I (LH) | 1970–1996 | SUV 3q, SUV 5q | Benzin, Dizel | MT, AT | Tam | 3528/132,126 B; 2400/112,106 D MT; 2496/113 D AT |
| 45 | II (P38A) | 1994–2002 | SUV 5q | Benzin, Dizel | MT, AT | Tam | 3947/185 B MT; 2496/113 D MT/AT |
| 17 | III (L322) | 2002–2005 | SUV 5q | Benzin, Dizel | AT | Tam | 4398/286 B; 2926/177 D |
| 281 | III Restaylinq (L322) | 2005–2009 | SUV 5q | Benzin, Dizel | AT | Tam | 4196/396 B; 2926/177 D |
| 296 | III Restaylinq 2 (L322) | 2009–2012 | SUV 5q | Benzin, Dizel | AT | Tam | 5000/375 B; 3628/245 D |
| 18 | IV (L405) | 2012–2017 | SUV 5q | Benzin, Dizel, Dizel-Hibrid | AT | Tam | 2995/340 B; 2993/248 D; 2993/292 DH |
| 232 | IV Restaylinq (L405) | 2017–2021 | SUV 3q, SUV 5q | Benzin, Dizel, Dizel-Hibrid, Plug-in Hibrid | AT | Tam | 4999/565 B 3q; 2995/340 B; 2997/249 D; 2997/350 DH; 1997/300 PHEV |
| 19 | V (L460) | 2021–i.z. | SUV 5q | Benzin, Dizel, Plug-in Hibrid | AT | Tam | 2996/360 B "P360 MHEV"; 2997/249 D "D250"; 2996/440 PHEV |

### Discovery (241)
| gen | Ad | İllər | Ban | Yanacaq | Qutu | Ötürücü | Modifikasiyalar |
|---|---|---|---|---|---|---|---|
| 32 | I (LJ) | 1989–1998 | SUV 3q, SUV 5q | B, D | MT, AT | Tam | 1994/134,111 B MT; 2495/113 D MT/AT |
| 45 | II (L318) | 1998–2004 | SUV 5q | B, D | MT, AT | Tam | 3946/185 B MT; 2495/139 D MT/AT |
| 46 | II Restaylinq (L318) | 2002–2004 | SUV 5q | B, D | MT, AT | Tam | eyni 3 mod |
| 17 | III (L319) | 2004–2009 | SUV 5q | B, D | MT, AT | Tam | 4009/218 B AT; 2720/190 D MT/AT |
| 18 | IV (L319) | 2009–2013 | SUV 5q | B, D | MT, AT | Tam | 3950/216 B AT; 2720/190 D MT/AT |
| 232 | IV Restaylinq (L319) | 2013–2017 | SUV 5q | B, D | AT | Tam | 2995/340 B; 2993/211 D |
| 19 | V (L462) | 2016–2021 | SUV 5q | B, D | AT | Tam | 1997/300 B; 1999/180 D |
| 234 | V Restaylinq (L462) | 2020–i.z. | SUV 5q | B, D | AT | Tam | 1997/300 B; 2996/249 D |

### Defender (242)
| gen | Ad | İllər | Ban | Yanacaq | Qutu | Ötürücü | Modifikasiyalar |
|---|---|---|---|---|---|---|---|
| 32 | I | 1983–2007 | SUV 3q, SUV 5q, Pikap ikiqat kabin | B, D | MT | Tam | 2495/83 B; 2495/68 D; 2496/113 D pikap |
| 44 | I Restaylinq | 2007–2016 | SUV 3q, SUV 5q, Pikap ikiqat kabin | D | MT, AT | Tam | 2198/122 D MT; 2401/122 D AT (3q) |
| 45 | II | 2019–i.z. | SUV 3q ("90"), SUV 5q ("110") | B, D, PHEV | AT | Tam | 1998/300 B; 1999/200 D; 1998/404 PHEV (5q) |

**2017–2018 Defender üçün nəsil yoxdur** (istehsal fasiləsi) — API il siyahısında 2017/2018 təklif
etmir, düzgündür.

### Discovery Sport (2451)
| gen | Ad | İllər | Ban | Yanacaq | Qutu | Ötürücü | Modifikasiyalar |
|---|---|---|---|---|---|---|---|
| 32 | I | 2014–2019 | SUV 5q | B, D | AT, MT | Tam, Ön | 1998/240 B AT; 1999/150 D MT Ön; 1999/150 D AT Tam |
| 44 | I Restaylinq | 2019–2023 | SUV 5q | B, D, PHEV | AT, MT | Tam, Ön | 1997/200 B; 1999/150 D MT Ön / AT Tam; 1498/309 PHEV |
| 241 | I Restaylinq 2 | 2023–i.z. | SUV 5q | B, D, PHEV | AT | Tam | 1998/200 "P200"; 1997/163 "D165"; 1498/**200** "P300e" |

### Freelander (243)
| gen | Ad | İllər | Ban | Yanacaq | Qutu | Ötürücü | Modifikasiyalar |
|---|---|---|---|---|---|---|---|
| 32 | I | 1997–2006 | SUV 3q, SUV 5q | B, D | MT, AT | Tam, Ön | 1795/117 B; 1994/98 D MT; 1951/112 D AT; 1950/112 D AT Ön (5q) |
| 44 | I Restaylinq | 2003–2006 | SUV 3q, SUV 5q | B, D | MT, AT | Tam | 1796/117 B; 1951/112 D; 1951/109 D AT (5q) |
| 45 | II | 2006–2010 | SUV 5q | B, D | AT, MT | Tam, Ön | 3192/233 B AT; 2179/150 D Ön MT/AT |
| 46 | II Restaylinq | 2010–2012 | SUV 5q | B, D | AT, MT | Tam, Ön | 3192/233 B; 2179/150 D Ön MT, Tam AT |
| 449 | II Restaylinq 2 | 2012–2014 | SUV 5q | B, D | AT, MT | Tam, Ön | 1999/240 B; 2179/150 D Ön MT, Tam AT |

### RR Evoque (1257)
| gen | Ad | İllər | Ban | Yanacaq | Qutu | Ötürücü | Modifikasiyalar |
|---|---|---|---|---|---|---|---|
| 32 | I | 2011–2015 | SUV 3q, SUV 5q | B, D | AT, MT | Tam, Ön | 1999/240 B AT; 2179/150 D MT Ön / AT Tam |
| 44 | I Restaylinq | 2015–2018 | SUV 3q, SUV 5q, SUV açıq (kabriolet) | B, D | AT, MT | Tam, Ön | 1999(1998)/240 B; 1999/150 D; açıq: 2 mod AT |
| 45 | II | 2018–2023 | SUV 5q | B, D, PHEV | AT, MT | Ön, Tam | 1498/160 B Ön; 1999/150 D MT Ön / AT Tam; 1498/309 PHEV "First Edition" |
| 46 | II Restaylinq | 2023–i.z. | SUV 5q | B, D, Dizel-Hibrid, PHEV | AT, MT | Ön, Tam | 1498/160 B; 1997/163 D; 1997/204 DH; 1498/269 PHEV |

### RR Sport (240)
| gen | Ad | İllər | Ban | Yanacaq | Qutu | Ötürücü | Modifikasiyalar |
|---|---|---|---|---|---|---|---|
| 32 | I | 2005–2009 | SUV 5q | B, D | AT | Tam | 4196/390 B; 2720/190 D |
| 44 | I Restaylinq | 2009–2013 | SUV 5q | B, D | AT | Tam | 5000/375 B; 2993/245 D |
| 45 | II | 2013–2017 | SUV 5q | B, D, PHEV | AT | Tam | 2995/340 B; 2993/249 D; **2993/340 "Plug-in Hibrid"** |
| 46 | II Restaylinq | 2017–2022 | SUV 5q | B, D, PHEV | AT | Tam | 1997/300 B; 1999/240 D; 1997/404 PHEV |
| 17 | III | 2022–i.z. | SUV 5q | B, D, PHEV | AT | Tam | 2996/360 "P360"; 2997/249 "D250"; 2996/440 "P440e" |

### RR Velar (3347)
| gen | Ad | İllər | Ban | Yanacaq | Qutu | Ötürücü | Modifikasiyalar |
|---|---|---|---|---|---|---|---|
| 32 | I | 2017–2021 | SUV Kupe | B, D, PHEV | AT | Tam | 1997/250 "P250"; 1999/180 D "**P180**"; 1997/404 PHEV |
| 44 | I Restaylinq | 2021–i.z. | SUV Kupe | B, D, PHEV | AT | Tam | 1997/249 "P250"; 1997/199 "D200 MHEV"; 1997/**313** "P400e PHEV" |

### Series I (6077), Series II (6078), Series III (6079)
| Model | gen | Ad | İllər | Ban | Yanacaq | Qutu | Mod |
|---|---|---|---|---|---|---|---|
| Series I | 32 | I | 1948–1956 | SUV 3q, SUV açıq | B | MT | 1595/50 (2 ban) |
| Series II | 32 | I | 1958–1971 | Pikap, tək kabin | B | MT | 1997/52 |
| Series III | 32 | I | 1971–1985 | SUV 5q | B, D | MT | 2250/69 B; 2300/63 D |

## 4. Bizim elanlar və SEO səhifələri (təsir sahəsi)

- `cars` (2026-10-19): 6 ACTIVE elan — Range Rover 3 (2015 B, 2018 B, 2020 PHEV), RR Velar 2
  (2018 B, 2018 D), RR Sport 1 (2016 D). **Hamısında `generation_id` və `modification_id` boşdur**
  → nəsil/modifikasiya id dəyişikliyi elanları qırmır; elan modelə **ad sətri** ilə bağlıdır
  (`cars.model`). Model adının dəyişməsi/silinməsi bu elanları kataloqdan qoparar.
- SEO hub-lar (`/api/seo/landings`): `/elanlar/marka/land-rover`, `/…/range-rover`, `/…/rr-velar`,
  `/…/rr-sport`, il səhifələri (rr-velar/2018, rr-sport/2016, range-rover/2015|2018|2020), şəhər
  səhifələri (baki/… 3 model, berde/range-rover). Slug model adından yaranır (`RR Sport` →
  `rr-sport`) — ad dəyişikliyi URL-i dəyişir, köhnə URL indeksdən düşür.
- **Riskli dəyişikliklər:** `Range Rover`, `RR Velar`, `RR Sport` adlarını dəyişmək/silmək,
  bu modellərin populyarlıq sırasını dəyişmək, "RR " prefiksli modelləri "Range Rover" qrupuna
  bükmək (adlı qrup yaratmaq) — picker-də ayrıca seçim itər, checker həmin modelləri yoxlamağı
  dayandırar (`grouped_model_ids`). Bunu etsək problem olar.

## 5. Bilinən xüsusiyyətlər / şübhəli yerlər (mənbə ilə canlı təsdiq gözləyir)

1. Nəsil illərinin üst-üstə düşməsi mənbədəndir, bug deyil: Discovery II Restaylinq (2002–2004)
   II-nin (1998–2004) içindədir; Freelander I Restaylinq (2003–2006) I-in içindədir; Discovery V
   (–2021) / V Restaylinq (2020–); Range Rover I (–1996) / II (1994–). Belə illərdə API iki nəsil
   təklif edir (məs. Discovery 2020).
2. RR Sport II (gen 45) mod 26187: "Plug-in Hibrid 2993cc 340hp" — real avtomobil SDV6 Hybrid
   (dizel-hibrid) idi; mənbənin özü belə yazırsa saxlanılır.
3. Discovery Sport I Restaylinq 2 mod 72551: "P300e" adı, amma 200 hp.
4. RR Velar I mod 26220: dizel, amma adı "P180"; Velar I Restaylinq mod 26237 "P400e PHEV" 313 hp.
5. Hər nəsildə modifikasiya azdır (1–8): import hər (ban × yanacaq × qutu) kombinasiyası üçün
   tapılan modifikasiyaları saxlayır. Checker eyni discovery-dən istifadə edir — mənbədə nəsil
   başına daha çox mod varsa, bunu yalnız tam siyahı müqayisəsi göstərər.
6. Defender II PHEV (79829), RR IV Restaylinq PHEV, Range Rover V PHEV-də `optionName` boşdur;
   başqalarında "90"/"110"/"P360 MHEV" kimi trim adları var — mənbədən belədir.

## 5a. Koordinatorun ümumi tapıntıları (B1/B2/B5/B6) — Land Rover üzrə, 2026-10-19

- **B1 (eyni model daxilində təkrar generation id):** Land Roverdə **yoxdur** — 11 modelin heç
  birində təkrar id yoxdur (cari 20.json və 3 tarixi commit; hər birində 41 nəsil). DB-də 41 nəsil,
  JSON ilə 1:1. Təsir: yoxdur.
- **B2 (API DB-dən oxuyur, backfill yalnız əlavə edir):** bax bölmə 1. 20.json-da edilən hər
  düzəliş DB resync olmadan sayta çatmır — "düzəldildi" yalnız API-də təsdiqdən sonra demək olar.
- **B5 (import hər ban×yanacaq×qutu üçün tək modifikasiya tapır):** bizim 6 elandan 2-si
  kataloqda olmayan mühərriklə yerləşdirilib:
  - RR Sport 2016 Dizel 3.0 **306 hp** (elan 117) — kataloqda RR Sport II-də yalnız 2993cc/249 hp dizel.
  - RR Velar 2018 Dizel 2.0 **240 hp** (elan 153) — kataloqda Velar I-də yalnız 1999cc/180 hp dizel.
  - Qalan 4 elan uyğundur (Range Rover 2015/2018 3.0 340 hp Benzin, 2020 PHEV, Velar 2018 P250).
  Real avtomobildə bu nəsillərdə daha çox mühərrik var (Velar D180/D240/D300/P250/P300/P380;
  RR Sport II TDV6/SDV6/SDV8/V8 S/C/SVR) — mənbə tam siyahını göstərirsə, import onları itirib.
  Mənbə ilə müqayisə olmadan əlavə etmirik (mənbə id-ləri bilinmir, uydurma olmaz).
- **B6 (heç bir nəslin örtmədiyi illər):** yalnız **Defender 2017–2018** (I Restaylinq 2016-da
  bitir, II 2019-da başlayır). Real istehsal fasiləsidir; API həmin illəri təklif etmir. Mənbədə də
  eyni olması canlı yoxlamada təsdiqlənməlidir. Digər 10 modeldə daxili boşluq yoxdur.

## 6. Tarixçə

- 2026-07-12…07-20: 20.json üç commit-də yaradılıb/yenilənib (4a7b1d15, 3477fe46, 3de05503).
- 2026-10-18: gecə checker quruldu; f8cb5211 spec sızmasını düzəltdi (Land Roverə təsir: yalnız
  nəzəri — bütün nəsillərdə real mod var idi). AGENT-LOG 2026-10-18.
- 2026-10-19: ilk sahib sessiyası — JSON/DB/API tam eynidir, import diff-i yalnız `adCount`.
  AGENT-LOG 2026-10-19.
