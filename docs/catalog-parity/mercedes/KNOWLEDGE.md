# Mercedes (make id `4`) — bilik bazası

_Sahibi: `catalog-make-mercedes`. Son tam yeniləmə: 2026-10-19. Bölmə 2–4 yerli datadan skriptlə yaradılıb
(`vehicle-catalog.json`, `vehicle-generations/4.json`, `vehicle-picker-suggestions.json`, `cars` cədvəli);
bölmə 1, 5, 6 əl ilə yazılıb. Mənbəyə sorğu atılmayıb._

## 1. Mənbə Mercedes-i necə qurur və biz necə saxlayırıq

- **Model = trim.** Mənbə hər mühərrik/trim variantını ayrıca model kimi verir ("E 200", "E 220 d 4MATIC",
  "300 TE", "G 550 4MATİC "). Bizim `models[]`-də 726 belə model var.
- **Qruplar = sinif seriyaları.** `modelGroups` 69 adlı qrup + 1 adsız psevdo-qrup (43 qrupsuz model).
  Adlı qrup üzvləri picker-də ayrıca seçilmir — istifadəçi yalnız qrupu (`group-<id>`) görür; profil
  `VehicleCatalogService.buildGroupProfile` ilə üzvlərin nəsilləri birləşdirilərək qurulur.
  AMG/Coupe/Brabus versiyaları ayrıca qrupdur: "E-Class" ≠ "E-Class AMG", "GLC-Class" ≠ "GLC-Class Coupe" ≠
  "GLC-Class Coupe AMG", "G-Class" ≠ "G-Class AMG" ≠ "G-Class Brabus" (419, bu idxalda yeni).
- **Köhnə adlandırma E/S/SL qruplarındadır:** W124-dən əvvəlki "200 E", "230 CE", "300 TD" → E-Class;
  "280 SE", "380 SEC", "560 SEL" → S-Class; "190 SL", "280 SL" → SL-Class. "W110" ayrıca qrupdur (190 D, 230).
  Klassik şassi adları (W100, W111, W123 ...) qrupsuz ayrıca modeldir.
- **Nəsil datası azdır:** 726 modeldən yalnız 198-də shard-da nəsil var. Mənbənin avtokataloqu hər nəsli
  adətən bir "nümayəndə" trimə bağlayır (məs. E-Class-ın 1993–2026 bütün nəsilləri `E 200`-dədir, C-Class-ın
  çoxu `C 180`-dədir). Qrup profili bunları birləşdirdiyi üçün qrup səviyyəsində illər tam görünür, amma
  modifikasiya siyahısı yalnız həmin nümayəndə trimlərindən gəlir (məs. E-Class 2018-də yalnız E 200 modları).
- **Nəsil id-ləri qlobal deyil.** Mənbənin generation id-si model daxilində sıra nömrəsidir: `32` = "I",
  `44/45/46` = sonrakılar və s. Eyni id fərqli modellərdə tamamilə fərqli nəsildir (`32` = 300 D 1957–1962
  və 200 E W124 1984–1995). Bax: bölmə 5, bug B1.
- **"i.z." (indiyə qədər)** → `yearTo = 2026`. Bu konvensiyadır, xəta deyil.
- **Mənbə adlarında qəribəliklər (olduğu kimi saxlanır, mənbə ilə eyni olmalıdır):** `"G 550 4MATİC "`
  (türk İ + son boşluq), `"CLS 450 "`, `"GL 450 CDI 4MATIC "`, `"GLE 580 4MATIC "`, `"E 350 e 4MATİC"`;
  nəsil adlarında səhv şassilər: CLE 180/200 "I (W463)", AMG GT 43/63 "II (X254/C254)", G 63 AMG 6x6
  "I (W176)", B 160 "II Restaylinq (С218 ...)" (kiril С), SLC 180 "I (R172/X253/C253)". Bunlar mənbədən
  gəlir; düzəltmək paritetini pozar.
- **Opsiya paylanması (505 mod):** yanacaq Benzin 381, Dizel 95, Elektro 14, Hibrid 6, Plug-in Hibrid 4,
  Qaz 3; qutu AT 238, MT 201, Robot 49, Reduktor 14, Variator 1; ötürücü Arxa 304, Tam 114, Ön 85.

## 1a. Servis datanı haradan oxuyur (vacib)

`VehicleCatalogService.computeGenerationsForMake` **əvvəl DB-ni** (`vehicle_generations`/`vehicle_modifications`)
oxuyur, yalnız DB-də data olmadıqda classpath JSON-a düşür. DB-ni `VehicleCatalogBackfillRunner` doldurur və o
**yalnız əlavə edir** (mövcud legacy id-ləri ötür; silmir, yeniləmir, model qrupunu dəyişmir). Nəticə:
`4.json`-dakı hər düzəliş (silinmə, yeni nəsil, qrup köçürməsi) DB yenidən sinxronlaşdırılmadan API-də görünmür.
2026-10-19 vəziyyəti: DB = HEAD shard (191 model / 290 nəsil / 493 mod) + idxaldan gələn 8 yeni model adı (nəsilsiz).
## 2. Picker sırası (kurasiya — toxunma)

**Populyar qruplar (`popular=true`, `sortOrder`):** 1. E-Class (`group-7`), 2. C-Class (`group-6`), 3. Vito (`group-106`), 4. S-Class (`group-21`), 5. ML-Class (`group-19`)

**"Təklif olunan" çiplər (`vehicle-picker-suggestions.json` → "4", sırası ilə):** E-Class, C-Class, Vito, S-Class, 190, ML-Class, GL-Class, Viano, G-Class AMG, B-Class, GLS-Class, GLE-Class, A-Class, V-Class, CLA-Class, G-Class, CLS-Class, GLC-Class, GLC-Class Coupe, AMG GT

Cəmi: 726 model `models[]`-də, 69 adlı qrup + 1 qrupsuz psevdo-qrup (43 model). Shard-da nəsil datası olan model: 198.

## 3. Qruplar və modellər (hər qrup: üzvlər, nəsillər, elan sayı)

### E-Class — `group-7` — populyar #1
- Üzvlər (88): 200 CE, 200 D, 200 E, 200 T, 200 TD, 200 TE, 220 CE, 220 E, 220 TE, 230 CE, 230 E, 230 TE, 240 D, 250, 250 C, 250 D, 250 TD, 260 E, 260 E 4MATIC, 260 TE, 280 E, 280 TE, 300 CE, 300 D, 300 D 4MATIC, 300 E, 300 E 4MATIC, 300 TD, 300 TD 4MATIC, 300 TE, 300 TE 4MATIC, 320 CE, 320 E, 320 E 4MATIC, 320 TE, 400 E, 500 E, E 180, E 200, E 200 4MATIC, E 200 d, E 220 [2 elan], E 220 4MATIC, E 220 d, E 220 d 4MATIC, E 230, E 240 [1 elan], E 240 4MATIC, E 250, E 250 4MATIC, E 260, E 270, E 270 4MATIC, E 280, E 280 4MATIC, E 290, E 300 [1 elan], E 300 4MATIC [1 elan], E 300 d, E 300 d 4MATIC, E 300 de, E 300 de 4MATIC, E 300 e [1 elan], E 300 e 4MATIC, E 300 TD, E 320 [2 elan], E 320 4MATIC, E 350, E 350 4MATIC, E 350 d, E 350 d 4MATIC, E 350 e, E 350 e 4MATİC, E 400, E 400 4MATIC, E 400 d 4MATIC, E 400 e 4MATIC, E 420, E 430, E 430 4MATIC, E 450 4MATIC, E 450 d, E 450 d 4MATIC, E 500, E 500 4MATIC, E 550, E 550 4MATIC, E 63 S 4MATIC+
- Nəsil datası olan üzvlər: 9/88; bizim elanlar (cars.model adı ilə): 8

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| 200 CE (`516`) | `32` I (W124) | 1984 – 1995 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1: 1996 cc, 122 hp |
| 200 E (`5347`) | `32` I (W124) | 1984 – 1995 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1: 1996 cc, 105 hp |
| 200 T (`5348`) | `32` I (W124) | 1984 – 1995 | Universal, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 1: 1996 cc, 105 hp |
| 260 E (`5360`) | `32` I (W124) | 1984 – 1995 | Limuzin | Benzin | Arxa | Mexaniki (MT) | 1: 2597 cc, 160 hp |
| 280 E (`3948`) | `44` I Restaylinq (W124) | 1993 – 1997 | Limuzin | Benzin | Arxa | Mexaniki (MT) | 1: 2799 cc, 193 hp |
| 300 D (`3462`) | `32` I | 1957 – 1962 | Sedan | Dizel | Arxa | Avtomat (AT) | 1: 2996 cc, 160 hp |
| 300 E (`5366`) | `32` I (W124) | 1984 – 1995 | Kabriolet | Benzin | Arxa | Mexaniki (MT) | 1: 2960 cc, 220 hp |
| E 200 (`171`) | `44` I Restaylinq (W124) | 1993 – 1997 | Kabriolet, Kupe, Sedan, Universal, 5 qapı | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 6: 1997/1998 cc, 75/136 hp |
| E 200 (`171`) | `45` II (W210, S210) | 1995 – 1999 | Sedan, Universal, 5 qapı | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 4: 1997/1998 cc, 88/136 hp |
| E 200 (`171`) | `46` II Restaylinq (W210, S210) | 1999 – 2003 | Sedan, Universal, 5 qapı | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 4: 1796/1997/1998/2148 cc, 88/114/136/163 hp |
| E 200 (`171`) | `17` III (W211, S211) | 2002 – 2006 | Sedan, Universal, 5 qapı | Benzin, Qaz | Arxa | Avtomat (AT), Mexaniki (MT) | 3: 1796 cc, 163 hp |
| E 200 (`171`) | `281` III Restaylinq (W211, S211) | 2006 – 2009 | Sedan, Universal, 5 qapı | Benzin, Dizel, Qaz | Arxa | Avtomat (AT), Mexaniki (MT) | 7: 1796/2148 cc, 136/161/181/184 hp |
| E 200 (`171`) | `18` IV (W212, S212, C207) | 2009 – 2013 | Kabriolet, Kupe, Sedan, Universal, 5 qapı | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 8: 1796/2143 cc, 136/163/184 hp |
| E 200 (`171`) | `232` IV Restaylinq (W212, S212, C207) | 2013 – 2016 | Kabriolet, Kupe, Sedan, Universal, 5 qapı | Benzin, Dizel, Qaz | Arxa | Avtomat (AT), Mexaniki (MT) | 9: 1991/2143 cc, 136/156/184 hp |
| E 200 (`171`) | `19` V (W213, S213, C238) | 2016 – 2020 | Kabriolet, Kupe, Sedan, Universal, 5 qapı | Benzin | Arxa | Avtomat (AT), Mexaniki (MT) | 4: 1991 cc, 184 hp |
| E 200 (`171`) | `234` V Restaylinq (W213, S213, C238) | 2020 – 2023 | Kupe, Sedan, Universal, 5 qapı | Benzin | Arxa | Avtomat (AT) | 3: 1497/1991 cc, 184/197 hp |
| E 200 (`171`) | `20` VI (W214, S214) | 2023 – i.z. | Sedan, Universal, 5 qapı | Benzin | Arxa | Avtomat (AT) | 2: 1496/1999 cc, 170/204 hp |
| E 300 (`180`) | `234` V Restaylinq (W213, S213, C238) | 2020 – 2023 | Kabriolet | Benzin, Dizel | Arxa | Avtomat (AT) | 2: 1950/1991 cc, 194/197 hp |

### C-Class — `group-6` — populyar #2
- Üzvlər (34): C 160, C 180, C 180 d, C 200 [3 elan], C 200 4MATIC, C 200 d, C 220, C 220 4MATIC, C 220 d, C 220 d 4MATIC, C 230, C 240, C 240 4MATIC, C 250 [1 elan], C 250 4MATIC, C 250 d, C 250 d 4MATIC, C 260 L, C 270, C 280, C 280 4MATIC, C 300 [1 elan], C 300 4MATIC, C 300 d, C 300 d 4MATIC, C 300 de, C 300 e, C 320, C 320 4MATIC, C 350, C 350 4MATIC, C 350 e, C 400, C 400 4MATIC
- Nəsil datası olan üzvlər: 3/34; bizim elanlar (cars.model adı ilə): 5

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| C 160 (`3168`) | `18` IV (W205) | 2014 – 2018 | Sedan, Universal, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 2: 1595 cc, 129 hp |
| C 180 (`149`) | `32` I (W202) | 1993 – 1997 | Sedan, Universal, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 2: 1799 cc, 122 hp |
| C 180 (`149`) | `44` I Restaylinq (W202) | 1997 – 2001 | Sedan, Universal, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 2: 1799 cc, 122 hp |
| C 180 (`149`) | `45` II (W203) | 2000 – 2004 | Hetçbek, 3 qapı, Sedan, Universal, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 3: 1796 cc, 143 hp |
| C 180 (`149`) | `46` II Restaylinq (W203) | 2004 – 2008 | Sedan, Universal, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 2: 1796 cc, 143 hp |
| C 180 (`149`) | `17` III (W204) | 2006 – 2011 | Sedan, Universal, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 2: 1597 cc, 156 hp |
| C 180 (`149`) | `281` III Restaylinq (W204) | 2011 – 2015 | Kupe, Sedan, Universal, 5 qapı | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 7: 1595/2143 cc, 120/156 hp |
| C 180 (`149`) | `18` IV (W205) | 2014 – 2018 | Kabriolet, Kupe | Benzin | Arxa | Mexaniki (MT) | 2: 1595 cc, 154 hp |
| C 180 (`149`) | `232` IV Restaylinq (W205) | 2018 – 2021 | Kupe, Universal, 5 qapı | Benzin, Dizel | Arxa | Avtomat (AT) | 3: 1497/1598 cc, 150/154/160 hp |
| C 180 (`149`) | `19` V (W206) | 2021 – i.z. | Sedan, Universal, 5 qapı | Benzin | Arxa | Avtomat (AT) | 2: 1496 cc, 170 hp |
| C 200 (`150`) | `232` IV Restaylinq (W205) | 2018 – 2021 | Kabriolet, Sedan | Benzin | Arxa | Avtomat (AT) | 2: 1497 cc, 184 hp |

### Vito — `group-106` — populyar #3
- Üzvlər (22): Vito 108 CDI, Vito 108 D, Vito 109 CDI, Vito 110 CDI, Vito 110 D, Vito 111 CDI, Vito 112 CDI, Vito 113, Vito 113 CDI, Vito 114, Vito 114 CDI, Vito 115 CDI [1 elan], Vito 116 CDI, Vito 119, Vito 119 CDI, Vito 120 CDI, Vito 121, Vito 122, Vito 122 CDI, Vito 123, Vito 124, Vito 124 CDI
- Nəsil datası olan üzvlər: 4/22; bizim elanlar (cars.model adı ilə): 1

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| Vito 113 (`3194`) | `32` I (W638) | 1996 – 2003 | Minivan | Benzin | Ön | Mexaniki (MT) | 1: 1998 cc, 129 hp |
| Vito 119 (`3198`) | `45` II (W639) | 2003 – 2010 | Minivan | Benzin | Arxa | Mexaniki (MT) | 1: 3199 cc, 190 hp |
| Vito 121 (`5630`) | `17` III (W447) | 2014 – 2019 | Minivan | Benzin | Arxa | Avtomat (AT) | 1: 1991 cc, 211 hp |
| Vito 124 (`8956`) | `296` III Restaylinq 2 (W447) | 2023 – i.z. | Minivan | Benzin | Arxa | Avtomat (AT) | 1: 1950 cc, 231 hp |

### S-Class — `group-21` — populyar #4
- Üzvlər (69): 220 S, 250 S, 260 SE, 270 SEL, 280 S, 280 SE, 280 SEL, 300 SD, 300 SE, 300 SEL, 350 SD, 350 SE, 380 SE, 380 SEC, 380 SEL, 400 SEL, 420, 420 SE, 420 SEC, 420 SEL, 450 SE, 450 SEL, 500 SE, 500 SEC, 500 SEL, 560 SE, 560 SEC, 560 SEL, 600 SEL, S 250, S 280, S 300, S 300 h, S 320, S 320 4MATIC, S 350, S 350 4MATIC, S 350 d, S 350 d 4MATIC, S 400, S 400 4MATIC, S 400 Coupe, S 400 d, S 400 d 4MATIC, S 420, S 430, S 430 4MATIC, S 450, S 450 4MATIC, S 450 Coupe, S 450 d 4MATIC, S 450 e, S 450 e 4MATIC, S 500, S 500 4MATIC, S 500 Coupe, S 500 e, S 550, S 550 4MATIC, S 550 e, S 560, S 560 4MATIC, S 560 Coupe, S 560 e, S 580, S 580 4MATIC, S 580 e 4MATIC, S 600, S580 4MATIC
- Nəsil datası olan üzvlər: 17/69; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| 220 S (`5353`) | `4716` W180 | 1954 – 1959 | Kabriolet, Kupe, Sedan | Benzin | Arxa | Mexaniki (MT) | 3: 2195 cc, 84/99 hp |
| 250 S (`3204`) | `591` W108 | 1965 – 1972 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1: 2496 cc, 130 hp |
| 260 SE (`854`) | `46` II Restaylinq (W126) | 1985 – 1991 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1: 2597 cc, 160 hp |
| 280 SE (`1000`) | `32` I (W116) | 1972 – 1980 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1: 2746 cc, 156 hp |
| 280 SE (`1000`) | `45` II (W126) | 1979 – 1985 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1: 2746 cc, 156 hp |
| 380 SEC (`5380`) | `45` II (W126) | 1979 – 1985 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1: 3800 cc, 204 hp |
| 420 SEC (`949`) | `46` II Restaylinq (W126) | 1985 – 1991 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1: 4200 cc, 204 hp |
| S 280 (`421`) | `17` III (W140) | 1991 – 1998 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1: 2799 cc, 193 hp |
| S 280 (`421`) | `281` III Restaylinq (W140) | 1994 – 1999 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1: 2799 cc, 193 hp |
| S 280 (`421`) | `18` IV (W220) | 1998 – 2005 | Sedan | Benzin | Arxa | Avtomat (AT) | 1: 2799 cc, 204 hp |
| S 280 (`421`) | `232` IV Restaylinq (W220) | 2002 – 2005 | Sedan | Benzin | Arxa | Avtomat (AT) | 1: 2799 cc, 204 hp |
| S 300 (`198`) | `234` V Restaylinq (W221) | 2009 – 2013 | Sedan | Benzin | Arxa | Avtomat (AT) | 1: 2996 cc, 231 hp |
| S 320 (`199`) | `19` V (W221) | 2005 – 2009 | Sedan | Benzin, Dizel | Arxa | Avtomat (AT) | 2: 2987/2996 cc, 231/235 hp |
| S 320 (`199`) | `234` V Restaylinq (W221) | 2009 – 2013 | Sedan | Benzin | Arxa | Avtomat (AT) | 1: 2996 cc, 231 hp |
| S 320 (`199`) | `20` VI (W222, C217) | 2013 – 2017 | Sedan | Benzin | Arxa | Avtomat (AT) | 1: 2996 cc, 272 hp |
| S 350 (`200`) | `21` VI Restaylinq (W222, C217) | 2017 – 2020 | Sedan | Benzin | Arxa | Avtomat (AT) | 1: 2925 cc, 367 hp |
| S 400 (`416`) | `22` VII (W223) | 2020 – i.z. | Sedan | Benzin | Tam | Avtomat (AT) | 1: 2498 cc, 313 hp |
| S 400 Coupe (`3716`) | `20` VI (W222, C217) | 2013 – 2017 | Kupe | Benzin | Tam | Avtomat (AT) | 1: 2996 cc, 367 hp |
| S 420 (`201`) | `17` III (W140) | 1991 – 1998 | Kupe | Benzin | Arxa | Avtomat (AT) | 1: 4196 cc, 279 hp |
| S 450 4MATIC (`3928`) | `21` VI Restaylinq (W222, C217) | 2017 – 2020 | Kupe | Benzin | Tam | Avtomat (AT) | 1: 2996 cc, 367 hp |
| S 450 4MATIC (`3928`) | `23` VII Restaylinq | 2026 – i.z. | Sedan | Benzin | Tam | Avtomat (AT) | 1: 2999 cc, 381 hp |
| S 500 (`203`) | `18` IV (W220) | 1998 – 2005 | Limuzin | Benzin | Arxa | Avtomat (AT) | 1: 4966 cc, 306 hp |
| S 500 (`203`) | `20` VI (W222, C217) | 2013 – 2017 | Kabriolet | Benzin | Arxa | Avtomat (AT) | 1: 4663 cc, 455 hp |
| S 560 (`5606`) | `21` VI Restaylinq (W222, C217) | 2017 – 2020 | Kabriolet | Benzin | Arxa | Avtomat (AT) | 1: 3982 cc, 469 hp |
| S 600 (`205`) | `281` III Restaylinq (W140) | 1994 – 1999 | Limuzin | Benzin | Arxa | Avtomat (AT) | 1: 5987 cc, 394 hp |
| S 600 (`205`) | `19` V (W221) | 2005 – 2009 | Limuzin | Benzin | Arxa | Avtomat (AT) | 1: 6208 cc, 525 hp |
| S 600 (`205`) | `234` V Restaylinq (W221) | 2009 – 2013 | Limuzin | Benzin | Arxa | Avtomat (AT) | 1: 5513 cc, 517 hp |

### ML-Class — `group-19` — populyar #5
- Üzvlər (22): ML 230, ML 230 4MATIC, ML 250, ML 250 4MATIC, ML 270, ML 270 4MATIC, ML 280 4MATIC, ML 300, ML 300 4MATIC, ML 320, ML 320 4MATIC, ML 350, ML 350 4MATIC, ML 400, ML 400 4MATIC, ML 420, ML 420 4MATIC, ML 430, ML 430 4MATIC, ML 500, ML 500 4MATIC, ML 550
- Nəsil datası olan üzvlər: 4/22; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| ML 230 (`1395`) | `32` I (W168/W163) | 1997 – 2001 | Offroader / SUV, 5 qapı | Benzin | Tam | Mexaniki (MT) | 1: 2295 cc, 150 hp |
| ML 320 (`191`) | `44` I Restaylinq (W163) | 2001 – 2005 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1: 3199 cc, 218 hp |
| ML 350 4MATIC (`5592`) | `45` II (W164) | 2005 – 2008 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1: 3498 cc, 272 hp |
| ML 350 4MATIC (`5592`) | `46` II Restaylinq (R171/W164) | 2008 – 2011 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1: 3498 cc, 272 hp |
| ML 400 4MATIC (`5593`) | `17` III (W166) | 2011 – 2015 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1: 2996 cc, 333 hp |

### A-Class — `group-5`
- Üzvlər (13): A 140, A 150, A 160 [1 elan], A 170, A 180, A 190, A 200, A 210, A 220, A 220 4MATIC, A 250, A 250 4MATIC, A 250 e
- Nəsil datası olan üzvlər: 4/13; bizim elanlar (cars.model adı ilə): 1

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| A 140 (`140`) | `32` I (W168/W163) | 1997 – 2001 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1: 1397 cc, 82 hp |
| A 140 (`140`) | `44` I Restaylinq (W168) | 2001 – 2004 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1: 1397 cc, 82 hp |
| A 150 (`141`) | `45` II (W169/R171) | 2004 – 2008 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 2: 1498 cc, 95 hp |
| A 150 (`141`) | `46` II Restaylinq (W169) | 2008 – 2012 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1: 1498 cc, 95 hp |
| A 160 (`142`) | `46` II Restaylinq (W169) | 2008 – 2012 | Hetçbek, 5 qapı | Benzin, Dizel | Ön | Avtomat (Variator), Mexaniki (MT) | 3: 1498/1991 cc, 82/95 hp |
| A 160 (`142`) | `281` III Restaylinq (W176) | 2015 – 2018 | Hetçbek, 5 qapı | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 3: 1461/1595 cc, 90/102 hp |
| A 160 (`142`) | `18` IV (W177) | 2018 – 2022 | Hetçbek, 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 2: 1332/1461 cc, 95/109 hp |
| A 180 (`145`) | `17` III (W176) | 2012 – 2015 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1: 1595 cc, 122 hp |
| A 180 (`145`) | `18` IV (W177) | 2018 – 2022 | Sedan | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 2: 1332/1461 cc, 116/136 hp |
| A 180 (`145`) | `232` IV Restaylinq (W177) | 2022 – i.z. | Hetçbek, 5 qapı, Sedan | Benzin, Dizel, Hibrid | Ön | Avtomat (Robot) | 6: 1332/1950 cc, 116/136/218 hp |

### A-Class AMG — `group-227`
- Üzvlər (4): A 35 AMG 4MATIC, A 45 AMG, A 45 AMG 4MATIC, A 45 S AMG 4MATIC
- Nəsil datası olan üzvlər: 3/4; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| A 35 AMG 4MATIC (`3759`) | `45` II (W177) | 2019 – 2022 | Hetçbek, 5 qapı, Sedan | Benzin | Tam | Avtomat (Robot) | 2: 1991 cc, 306 hp |
| A 35 AMG 4MATIC (`3759`) | `46` II Restaylinq (W177) | 2022 – i.z. | Sedan | Benzin | Tam | Avtomat (Robot) | 1: 1991 cc, 306 hp |
| A 45 AMG (`2118`) | `32` I (W176) | 2013 – 2015 | Hetçbek, 5 qapı | Benzin | Tam | Avtomat (Robot) | 1: 1991 cc, 360 hp |
| A 45 AMG 4MATIC (`5398`) | `44` I Restaylinq (W176) | 2015 – 2018 | Hetçbek, 5 qapı | Benzin | Tam | Avtomat (Robot) | 1: 1991 cc, 381 hp |
| A 45 AMG 4MATIC (`5398`) | `46` II Restaylinq (W177) | 2022 – i.z. | Hetçbek, 5 qapı | Benzin | Tam | Avtomat (Robot) | 1: 1991 cc, 306 hp |

### AMG GT — `group-152`
- Üzvlər (14): AMG GT, AMG GT 43, AMG GT 43 4MATIC+, AMG GT 53 4MATIC+, AMG GT 55 Coupe, AMG GT 63, AMG GT 63 4MATIC+, AMG GT 63 Coupe, AMG GT 63 S, AMG GT 63 S 4MATIC+, AMG GT 63 S E-Performance, AMG GT C, AMG GT R, AMG GT S
- Nəsil datası olan üzvlər: 5/14; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| AMG GT (`2454`) | `32` I | 2014 – 2017 | Kupe, Rodster | Benzin | Arxa | Avtomat (Robot) | 2: 3982 cc, 462/476 hp |
| AMG GT (`2454`) | `44` I Restaylinq | 2017 – 2021 | Kupe, Rodster | Benzin | Arxa | Avtomat (Robot) | 2: 3982 cc, 476 hp |
| AMG GT 43 (`3677`) | `45` II (X254/C254) | 2023 – i.z. | Kupe | Benzin | Arxa | Avtomat (AT) | 1: 1991 cc, 421 hp |
| AMG GT 43 4MATIC+ (`5401`) | `44` I Restaylinq | 2017 – i.z. | Liftbek | Benzin | Tam | Avtomat (Robot) | 1: 2999 cc, 367 hp |
| AMG GT 55 Coupe (`9566`) | `45` II | 2026 – i.z. | Liftbek | Elektro | Tam | Avtomat (Reduktor) | 1: — cc, 816 hp |
| AMG GT 63 (`3760`) | `45` II (X254/C254) | 2023 – i.z. | Kupe | Hibrid | Tam | Avtomat (AT) | 1: 3982 cc, 816 hp |

### B-Class — `group-14`
- Üzvlər (10): B 150, B 160, B 170, B 180, B 200, B 200 4MATIC, B 220, B 220 4MATIC, B 250, B 250 4MATIC
- Nəsil datası olan üzvlər: 4/10; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| B 150 (`1307`) | `32` I (W245) | 2005 – 2009 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1: 1498 cc, 95 hp |
| B 160 (`3167`) | `44` I Restaylinq (W245) | 2008 – 2011 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1: 1498 cc, 95 hp |
| B 160 (`3167`) | `46` II Restaylinq (С218, X218/W246) | 2014 – 2018 | Hetçbek, 5 qapı | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 3: 1461/1595 cc, 90/102 hp |
| B 160 (`3167`) | `17` III (W247) | 2019 – 2022 | Hetçbek, 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 2: 1332/1461 cc, 95/109 hp |
| B 180 (`2132`) | `45` II (C218, X218/W246) | 2011 – 2014 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1: 1595 cc, 122 hp |
| B 250 (`3403`) | `281` III Restaylinq (W247) | 2022 – i.z. | Hetçbek, 5 qapı | Benzin, Dizel, Hibrid | Ön | Avtomat (Robot) | 3: 1332/1950 cc, 116/136/218 hp |

### C-Class AMG — `group-228`
- Üzvlər (10): C 30 AMG, C 32 AMG, C 36 AMG, C 43 AMG, C 43 AMG 4MATIC, C 55 AMG, C 63 AMG, C 63 AMG 4MATIC, C 63 AMG S E Performance, C 63 S AMG
- Nəsil datası olan üzvlər: 7/10; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| C 32 AMG (`158`) | `45` II (W203) | 2001 – 2005 | Hetçbek, 3 qapı, Sedan, Universal, 5 qapı | Benzin | Arxa | Avtomat (AT) | 3: 3199 cc, 349/354 hp |
| C 36 AMG (`160`) | `32` I (W202) | 1995 – 2000 | Sedan | Benzin | Arxa | Avtomat (AT) | 1: 3606 cc, 280 hp |
| C 43 AMG (`161`) | `44` I Restaylinq (W202) | 1997 – 2000 | Sedan, Universal, 5 qapı | Benzin | Arxa | Avtomat (AT) | 2: 4266 cc, 306 hp |
| C 43 AMG 4MATIC (`5431`) | `232` IV Restaylinq (W205) | 2018 – 2022 | Kabriolet, Kupe, Sedan, Universal, 5 qapı | Benzin | Tam | Avtomat (AT) | 4: 2996 cc, 367/390 hp |
| C 55 AMG (`162`) | `46` II Restaylinq (W203) | 2004 – 2007 | Sedan, Universal, 5 qapı | Benzin | Arxa | Avtomat (AT) | 2: 5439 cc, 362 hp |
| C 63 AMG (`1080`) | `17` III (W204) | 2008 – 2015 | Sedan, Universal, 5 qapı | Benzin | Arxa | Avtomat (AT) | 2: 6208 cc, 457 hp |
| C 63 AMG 4MATIC (`5432`) | `19` V (W206) | 2022 – i.z. | Sedan, Universal, 5 qapı | Benzin, Plug-in Hibrid | Tam | Avtomat (AT) | 3: 1991/2000 cc, 408/449/679 hp |

### CL-Class — `group-15`
- Üzvlər (12): CL 160, CL 180, CL 200, CL 220, CL 230, CL 320, CL 350, CL 420, CL 500, CL 500 4MATIC, CL 550, CL 600
- Nəsil datası olan üzvlər: 3/12; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| CL 160 (`5433`) | `46` II Restaylinq (W203) | 2004 – 2008 | Hetçbek, 3 qapı | Benzin | Arxa | Mexaniki (MT) | 1: 1796 cc, 122 hp |
| CL 420 (`1334`) | `32` I (C140) | 1992 – 2000 | Kupe | Benzin | Arxa | Avtomat (AT) | 1: 4196 cc, 279 hp |
| CL 500 (`535`) | `45` II (C215) | 1999 – 2002 | Kupe | Benzin | Arxa | Avtomat (AT) | 1: 4966 cc, 306 hp |
| CL 500 (`535`) | `46` II Restaylinq (C215) | 2002 – 2006 | Kupe | Benzin | Arxa | Avtomat (AT) | 1: 4966 cc, 306 hp |
| CL 500 (`535`) | `17` III (C216) | 2006 – 2010 | Kupe | Benzin | Arxa | Avtomat (AT) | 1: 5461 cc, 388 hp |
| CL 500 (`535`) | `281` III Restaylinq (C216) | 2010 – 2014 | Kupe | Benzin | Arxa | Avtomat (AT) | 1: 4663 cc, 435 hp |

### CL-Class AMG — `group-251`
- Üzvlər (4): CL 30 AMG, CL 55 AMG, CL 63 AMG, CL 65 AMG
- Nəsil datası olan üzvlər: 3/4; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| CL 55 AMG (`495`) | `32` I (C215) | 2000 – 2002 | Kupe | Benzin | Arxa | Avtomat (AT) | 1: 5439 cc, 360 hp |
| CL 55 AMG (`495`) | `44` I Restaylinq (C215) | 2002 – 2006 | Kupe | Benzin | Arxa | Avtomat (AT) | 1: 5439 cc, 500 hp |
| CL 63 AMG (`802`) | `46` II Restaylinq (C216/W639) | 2010 – 2014 | Kupe | Benzin | Arxa | Avtomat (AT) | 1: 5461 cc, 544 hp |
| CL 65 AMG (`880`) | `45` II (C216) | 2006 – 2010 | Kupe | Benzin | Arxa | Avtomat (AT) | 1: 5980 cc, 612 hp |

### CLA-Class — `group-42`
- Üzvlər (8): CLA 180, CLA 200, CLA 200 4MATIC, CLA 220, CLA 220 4MATIC, CLA 250, CLA 250 4MATIC, CLA 250 e
- Nəsil datası olan üzvlər: 2/8; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| CLA 180 (`1488`) | `32` I (C117, X117) | 2013 – 2016 | Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 6: 1461/1595 cc, 109/122 hp |
| CLA 180 (`1488`) | `44` I Restaylinq (C117, X117) | 2016 – 2019 | Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 6: 1461/1595 cc, 109/122 hp |
| CLA 180 (`1488`) | `45` II (C118, X118/X167/C167) | 2019 – 2023 | Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 6: 1332/1461 cc, 116/136 hp |
| CLA 250 (`1487`) | `46` II Restaylinq (C118, X118/H247/V167) | 2023 – i.z. | Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (Robot) | 4: 1332/1950 cc, 116/136 hp |

### CLA-Class AMG — `group-229`
- Üzvlər (5): CLA 35 AMG, CLA 35 AMG 4MATIC, CLA 45 AMG 4MATIC, CLA 45 S AMG, CLA 45 S AMG 4MATIC
- Nəsil datası olan üzvlər: 0/5; bizim elanlar (cars.model adı ilə): 0

_Shard-da nəsil datası yoxdur — profil boş/legacy qaytarır._

### CLC-Class — `group-222`
- Üzvlər (4): CLC 180, CLC 200, CLC 230, CLC 350
- Nəsil datası olan üzvlər: 1/4; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| CLC 180 (`5448`) | `32` I (CL203) | 2008 – 2011 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1: 1796 cc, 143 hp |

### CLE-Class — `group-223`
- Üzvlər (9): CLE 180, CLE 200, CLE 200 4MATIC, CLE 220 d, CLE 300, CLE 300 4MATIC, CLE 450, CLE 450 4MATIC, CLE 53 4MATIC+ Coupe
- Nəsil datası olan üzvlər: 3/9; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| CLE 180 (`9491`) | `32` I (W463) | 2023 – i.z. | Kabriolet, Kupe | Benzin | Arxa | Avtomat (AT) | 2: 1496 cc, 170 hp |
| CLE 200 (`5153`) | `32` I (W463) | 2023 – i.z. | Kabriolet | Benzin | Arxa | Avtomat (AT) | 1: 1999 cc, 204 hp |
| CLE 200 4MATIC (`5452`) | `32` I (W463) | 2023 – i.z. | Kupe | Benzin | Tam | Avtomat (AT) | 1: 1999 cc, 204 hp |

### CLE-Class AMG — `group-339`
- Üzvlər (1): CLE 53 AMG 4MATIC+
- Nəsil datası olan üzvlər: 0/1; bizim elanlar (cars.model adı ilə): 0

_Shard-da nəsil datası yoxdur — profil boş/legacy qaytarır._

### CLK-Class — `group-27`
- Üzvlər (10): CLK 200, CLK 220, CLK 230, CLK 240, CLK 270, CLK 280, CLK 320, CLK 350, CLK 430, CLK 500
- Nəsil datası olan üzvlər: 1/10; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| CLK 200 (`463`) | `32` I (W208) | 1997 – 2000 | Kabriolet, Kupe | Benzin | Arxa | Mexaniki (MT) | 2: 1998 cc, 136 hp |
| CLK 200 (`463`) | `44` I Restaylinq (W208) | 1999 – 2003 | Kabriolet, Kupe | Benzin | Arxa | Mexaniki (MT) | 2: 1998 cc, 136 hp |
| CLK 200 (`463`) | `45` II (W209) | 2002 – 2005 | Kabriolet, Kupe | Benzin | Arxa | Mexaniki (MT) | 2: 1796 cc, 163 hp |
| CLK 200 (`463`) | `46` II Restaylinq (W209) | 2005 – 2010 | Kabriolet, Kupe | Benzin | Arxa | Mexaniki (MT) | 2: 1796 cc, 163 hp |

### CLK-Class AMG — `group-230`
- Üzvlər (3): CLK 55 AMG, CLK 63 AMG, CLK AMG
- Nəsil datası olan üzvlər: 1/3; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| CLK 55 AMG (`1143`) | `32` I (W208) | 1999 – 2000 | Kabriolet, Kupe | Benzin | Arxa | Avtomat (AT) | 2: 5439 cc, 347 hp |

### CLS-Class — `group-16`
- Üzvlər (20): CLS 220, CLS 250, CLS 250 4MATIC, CLS 250 CDI, CLS 300, CLS 300 4MATIC, CLS 320, CLS 350, CLS 350 4MATIC, CLS 350 CDI, CLS 400, CLS 400 4MATIC, CLS 450 [1 elan], CLS 450 4MATIC, CLS 450 Coupe, CLS 500, CLS 500 4MATIC, CLS 53 4MATIC+, CLS 550, CLS 550 4MATIC
- Nəsil datası olan üzvlər: 3/20; bizim elanlar (cars.model adı ilə): 1

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| CLS 300 (`3908`) | `44` I Restaylinq (C219) | 2008 – 2010 | Sedan | Benzin | Arxa | Avtomat (AT) | 1: 2996 cc, 231 hp |
| CLS 350 (`540`) | `32` I (C219) | 2004 – 2008 | Sedan | Benzin | Arxa | Avtomat (AT) | 1: 3498 cc, 272 hp |
| CLS 350 (`540`) | `45` II (C218) | 2010 – 2014 | Sedan, Universal, 5 qapı | Benzin | Arxa | Avtomat (AT) | 2: 3498 cc, 306 hp |
| CLS 350 (`540`) | `17` III (C257) | 2017 – 2021 | Sedan | Benzin | Arxa | Avtomat (AT) | 1: 1497 cc, 184 hp |
| CLS 350 (`540`) | `281` III Restaylinq (C257) | 2021 – i.z. | Sedan | Benzin | Arxa | Avtomat (AT) | 1: 1991 cc, 299 hp |
| CLS 400 (`2888`) | `46` II Restaylinq (C218) | 2014 – 2017 | Sedan, Universal, 5 qapı | Benzin | Arxa | Avtomat (AT) | 2: 2996 cc, 333 hp |

### CLS-Class AMG — `group-231`
- Üzvlər (6): CLS 53 AMG, CLS 53 AMG 4MATIC+, CLS 55 AMG, CLS 63 AMG, CLS 63 AMG 4MATIC, CLS 63 S AMG 4MATIC
- Nəsil datası olan üzvlər: 4/6; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| CLS 53 AMG 4MATIC+ (`5467`) | `17` III (C257) | 2018 – 2021 | Sedan | Benzin | Tam | Avtomat (AT) | 1: 2999 cc, 435 hp |
| CLS 55 AMG (`735`) | `32` I (C219) | 2005 – 2008 | Sedan | Benzin | Arxa | Avtomat (AT) | 1: 5439 cc, 476 hp |
| CLS 63 AMG (`739`) | `45` II (C218, X218/W246) | 2011 – 2014 | Sedan, Universal, 5 qapı | Benzin | Arxa | Avtomat (AT) | 2: 5461 cc, 525 hp |
| CLS 63 AMG (`739`) | `46` II Restaylinq (С218, X218/W246) | 2014 – 2018 | Sedan | Benzin | Arxa | Avtomat (AT) | 1: 5461 cc, 557 hp |
| CLS 63 AMG 4MATIC (`5469`) | `46` II Restaylinq (С218, X218/W246) | 2014 – 2018 | Universal, 5 qapı | Benzin | Tam | Avtomat (AT) | 1: 5461 cc, 557 hp |

### E-Class AMG — `group-232`
- Üzvlər (13): E 36 AMG, E 43 AMG 4MATIC, E 50 AMG, E 53 AMG 4MATIC, E 53 AMG 4MATIC+, E 55 AMG, E 55 AMG 4MATIC, E 60 AMG, E 63 AMG, E 63 AMG 4MATIC, E 63 AMG 4MATIC+, E 63 S AMG 4MATIC, E 63 S AMG 4MATIC+
- Nəsil datası olan üzvlər: 4/13; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| E 36 AMG (`182`) | `32` I (W124) | 1994 – 1996 | Kabriolet, Kupe, Sedan, Universal, 5 qapı | Benzin | Arxa | Avtomat (AT) | 4: 3604/3606 cc, 265/272 hp |
| E 36 AMG (`182`) | `45` II (W210, S210) | 1996 – 1999 | Sedan | Benzin | Arxa | Avtomat (AT) | 1: 3598 cc, 279 hp |
| E 36 AMG (`182`) | `46` II Restaylinq (W210, S210) | 1999 – 2002 | Sedan | Benzin | Arxa | Avtomat (AT) | 1: 3598 cc, 279 hp |
| E 50 AMG (`5493`) | `45` II (W210, S210) | 1996 – 1999 | Universal, 5 qapı | Benzin | Arxa | Avtomat (AT) | 1: 4973 cc, 347 hp |
| E 53 AMG 4MATIC+ (`5496`) | `234` V Restaylinq (W213) | 2020 – i.z. | Kabriolet, Kupe, Sedan, Universal, 5 qapı | Benzin | Tam | Avtomat (AT) | 4: 2999 cc, 435 hp |
| E 53 AMG 4MATIC+ (`5496`) | `20` VI (W214) | 2024 – i.z. | Sedan, Universal, 5 qapı | Plug-in Hibrid | Tam | Avtomat (AT) | 2: 2999 cc, 585 hp |
| E 55 AMG (`186`) | `46` II Restaylinq (W210, S210) | 1999 – 2002 | Universal, 5 qapı | Benzin | Arxa | Avtomat (AT) | 1: 5439 cc, 354 hp |

### EQ CLA-Class — `group-412`
- Üzvlər (3): EQ CLA 200, EQ CLA 250, EQ CLA 350 4MATIC
- Nəsil datası olan üzvlər: 1/3; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| EQ CLA 200 (`9205`) | `17` III | 2025 – i.z. | Sedan | Elektro | Arxa | Avtomat (Reduktor) | 1: — cc, 224 hp |

### EQ GLC-Class — `group-410`
- Üzvlər (1): EQ GLC 400 4MATIC
- Nəsil datası olan üzvlər: 1/1; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| EQ GLC 400 4MATIC (`9179`) | `32` I | 2025 – i.z. | Offroader / SUV, 5 qapı | Elektro | Tam | Avtomat (Reduktor) | 1: — cc, 489 hp |

### EQA — `group-157`
- Üzvlər (6): EQA 250, EQA 250+, EQA 260, EQA 300 4MATIC, EQA 350 4MATIC, EQA 350 4MATIC+
- Nəsil datası olan üzvlər: 1/6; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| EQA 250 (`4594`) | `32` I | 2021 – 2023 | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | 1: — cc, 188 hp |

### EQB — `group-181`
- Üzvlər (4): EQB 250, EQB 260, EQB 300 4MATIC, EQB 350 4MATIC
- Nəsil datası olan üzvlər: 1/4; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| EQB 250 (`4598`) | `32` I | 2021 – 2024 | Offroader / SUV, 5 qapı | Elektro | Tam | Avtomat (Reduktor) | 1: — cc, 188 hp |

### EQC — `group-155`
- Üzvlər (1): EQC 400 4MATIC
- Nəsil datası olan üzvlər: 1/1; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| EQC 400 4MATIC (`4026`) | `32` I (N293) | 2019 – i.z. | Offroader / SUV, 5 qapı | Elektro | Tam | Avtomat (Reduktor) | 1: — cc, 408 hp |

### EQE — `group-179`
- Üzvlər (5): EQE 300, EQE 350, EQE 350 4MATIC, EQE 350+, EQE 500 4MATIC
- Nəsil datası olan üzvlər: 1/5; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| EQE 350 (`4587`) | `32` I (V295) | 2022 – i.z. | Liftbek | Elektro | Arxa | Avtomat (Reduktor) | 1: — cc, 245 hp |

### EQE AMG — `group-233`
- Üzvlər (4): AMG EQE 43 4MATIC, AMG EQE 53 4MATIC, EQE 43 AMG, EQE 53 AMG
- Nəsil datası olan üzvlər: 1/4; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| EQE 43 AMG (`5504`) | `32` I (V295) | 2022 – i.z. | Sedan | Elektro | Tam | Avtomat (Reduktor) | 1: — cc, 476 hp |

### EQE SUV — `group-180`
- Üzvlər (5): EQE 350 4MATIC SUV, EQE 350+ SUV, EQE 500 4MATIC SUV, EQE SUV, EQS 450+ SUV
- Nəsil datası olan üzvlər: 2/5; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| EQE 350+ SUV (`4591`) | `32` I (V295) | 2022 – i.z. | Offroader / SUV, 5 qapı | Elektro | Arxa | Avtomat (Reduktor) | 1: — cc, 288 hp |
| EQS 450+ SUV (`5160`) | `32` I (V297) | 2021 – i.z. | Offroader / SUV, 5 qapı | Elektro | Arxa | Avtomat (Reduktor) | 1: — cc, 360 hp |

### EQE SUV AMG — `group-234`
- Üzvlər (1): EQE SUV AMG
- Nəsil datası olan üzvlər: 0/1; bizim elanlar (cars.model adı ilə): 0

_Shard-da nəsil datası yoxdur — profil boş/legacy qaytarır._

### EQG — `group-268`
- Üzvlər (1): EQG 560 4MATIC
- Nəsil datası olan üzvlər: 1/1; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| EQG 560 4MATIC (`7935`) | `32` I (W463) | 2023 – i.z. | Offroader / SUV, 5 qapı | Elektro | Tam | Avtomat (Reduktor) | 1: — cc, 516 hp |

### EQS — `group-156`
- Üzvlər (8): EQS 350, EQS 450, EQS 450 4MATIC, EQS 450 4MATIC SUV, EQS 450+, EQS 500 4MATIC, EQS 580 4MATIC, EQS 580 4MATIC SUV
- Nəsil datası olan üzvlər: 1/8; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| EQS 350 (`4601`) | `32` I (V297) | 2021 – i.z. | Liftbek | Elektro | Arxa | Avtomat (Reduktor) | 1: — cc, 292 hp |

### EQS AMG — `group-235`
- Üzvlər (1): EQS 53 AMG 4MATIC+
- Nəsil datası olan üzvlər: 0/1; bizim elanlar (cars.model adı ilə): 0

_Shard-da nəsil datası yoxdur — profil boş/legacy qaytarır._

### EQV — `group-158`
- Üzvlər (1): EQV 300
- Nəsil datası olan üzvlər: 1/1; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| EQV 300 (`4701`) | `32` I (V297) | 2021 – i.z. | Minivan | Elektro | Arxa | Avtomat (Reduktor) | 1: — cc, 201 hp |

### G-Class — `group-8`
- Üzvlər (15): G 200, G 230, G 240, G 250, G 270, G 280, G 290, G 300, G 320, G 350, G 400, G 450 d, G 500, G 550 4MATİC, G 580
- Nəsil datası olan üzvlər: 6/15; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| G 200 (`5512`) | `32` I (W460, W461) | 1979 – 2009 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı, Offroader / SUV, açıq | Benzin | Tam | Mexaniki (MT) | 3: 1997 cc, 109 hp |
| G 230 (`807`) | `45` II (W463) | 1989 – 1994 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı, Offroader / SUV, açıq | Benzin | Tam | Mexaniki (MT) | 3: 2298 cc, 125 hp |
| G 300 (`551`) | `46` II Restaylinq (W463) | 1994 – 1998 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı, Offroader / SUV, açıq | Benzin, Dizel | Tam | Avtomat (AT) | 6: 2996/3199 cc, 177/210 hp |
| G 300 (`551`) | `32` I (W461) | 2010 – 2013 | Offroader / SUV, 5 qapı | Dizel | Tam | Avtomat (AT) | 1: 2987 cc, 184 hp |
| G 320 (`572`) | `449` II Restaylinq 2 (W463) | 1998 – 2002 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı, Offroader / SUV, açıq | Benzin | Tam | Avtomat (AT) | 3: 3199 cc, 215 hp |
| G 320 (`572`) | `8188` II Restaylinq 3 (W463) | 2002 – 2006 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı, Offroader / SUV, açıq | Benzin | Tam | Avtomat (AT) | 3: 3199 cc, 215 hp |
| G 320 (`572`) | `10691` II Restaylinq 4 (W463) | 2006 – 2008 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı, Offroader / SUV, açıq | Benzin, Dizel | Tam | Avtomat (AT) | 5: 2987/3199 cc, 215/224 hp |
| G 500 (`448`) | `10692` II Restaylinq 5 (W463) | 2008 – 2012 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı, Offroader / SUV, açıq | Benzin | Tam | Avtomat (AT) | 3: 4966/5461 cc, 296/388 hp |
| G 500 (`448`) | `10693` II Restaylinq 6 (W463) | 2012 – 2015 | Offroader / SUV, 5 qapı, Offroader / SUV, açıq | Benzin | Tam | Avtomat (AT) | 2: 5461 cc, 388 hp |
| G 500 (`448`) | `10694` II Restaylinq 7 (W463) | 2015 – 2018 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1: 3982 cc, 422 hp |
| G 500 (`448`) | `281` III Restaylinq (W465) | 2024 – i.z. | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1: 2999 cc, 449 hp |
| G 550 4MATİC  (`8964`) | `17` III (W463) | 2018 – 2024 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1: 3982 cc, 416 hp |

### G-Class AMG — `group-236`
- Üzvlər (5): G 36 AMG, G 360 AMG, G 55 AMG [1 elan], G 63 AMG, G 65 AMG
- Nəsil datası olan üzvlər: 3/5; bizim elanlar (cars.model adı ilə): 1

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| G 36 AMG (`5515`) | `32` I (W463) | 1994 – 2008 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1: 3598 cc, 279 hp |
| G 55 AMG (`189`) | `44` I Restaylinq (W463) | 2008 – 2012 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1: 5439 cc, 507 hp |
| G 63 AMG (`1352`) | `241` I Restaylinq 2 (W463) | 2012 – 2015 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1: 5461 cc, 544 hp |
| G 63 AMG (`1352`) | `32` I (W176) | 2013 – 2015 | Pikap, ikiqat kabin | Benzin | Tam | Avtomat (AT) | 1: 5461 cc, 544 hp |
| G 63 AMG (`1352`) | `292` I Restaylinq 3 (W463) | 2015 – 2017 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1: 5461 cc, 571 hp |
| G 63 AMG (`1352`) | `45` II (W463) | 2018 – 2024 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1: 3982 cc, 585 hp |
| G 63 AMG (`1352`) | `46` II Restaylinq (W465) | 2024 – i.z. | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1: 3982 cc, 585 hp |

### G-Class Brabus — `group-419`
- Üzvlər (2): G 55 Brabus K8, G 800 Brabus
- Nəsil datası olan üzvlər: 1/2; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| G 55 Brabus K8 (`3536`) | `10693` II Restaylinq 6 | 2012 – 2015 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1: 5500 cc, 800 hp |

### GL-Class — `group-17`
- Üzvlər (15): GL 320, GL 320 4MATIC, GL 320 CDI 4MATIC, GL 350 4MATIC, GL 400, GL 400 4MATIC, GL 420, GL 420 4MATIC, GL 420 CDI 4MATIC, GL 450, GL 450 4MATIC, GL 450 CDI 4MATIC, GL 500 4MATIC, GL 550, GL 550 4MATIC
- Nəsil datası olan üzvlər: 2/15; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| GL 400 4MATIC (`5518`) | `45` II (X166) | 2012 – 2016 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1: 2996 cc, 333 hp |
| GL 450 4MATIC (`5520`) | `32` I (X164) | 2006 – 2009 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1: 4663 cc, 340 hp |
| GL 450 4MATIC (`5520`) | `44` I Restaylinq (X164) | 2009 – 2012 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1: 4663 cc, 340 hp |

### GL-Class AMG — `group-237`
- Üzvlər (2): GL 63 AMG, GL 63 AMG 4MATIC
- Nəsil datası olan üzvlər: 1/2; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| GL 63 AMG (`1442`) | `32` I (X166) | 2012 – 2016 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1: 5461 cc, 557 hp |

### GLA-Class — `group-63`
- Üzvlər (9): GLA, GLA 180, GLA 200, GLA 200 4MATIC, GLA 220, GLA 220 4MATIC, GLA 250, GLA 250 4MATIC, GLA 250 e
- Nəsil datası olan üzvlər: 1/9; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| GLA 180 (`4645`) | `32` I (X156) | 2013 – 2017 | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 3: 1461/1595 cc, 109/122 hp |
| GLA 180 (`4645`) | `44` I Restaylinq (X156) | 2017 – 2020 | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 3: 1461/1595 cc, 109/122 hp |
| GLA 180 (`4645`) | `45` II (H247) | 2020 – 2023 | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | Avtomat (Robot) | 2: 1332/1950 cc, 116/136 hp |
| GLA 180 (`4645`) | `46` II Restaylinq (C118, X118/H247/V167) | 2023 – i.z. | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | Avtomat (Robot) | 2: 1332/1950 cc, 116/136 hp |

### GLA-Class AMG — `group-238`
- Üzvlər (4): GLA 35 AMG 4MATIC, GLA 45 AMG, GLA 45 AMG 4MATIC, GLA 45 S AMG 4MATIC
- Nəsil datası olan üzvlər: 1/4; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| GLA 45 AMG 4MATIC (`5528`) | `44` I Restaylinq (X156) | 2017 – 2019 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (Robot) | 1: 1991 cc, 381 hp |

### GLB-Class — `group-153`
- Üzvlər (7): GLB 180, GLB 200, GLB 200 4MATIC, GLB 220, GLB 220 4MATIC, GLB 250, GLB 250 4MATIC
- Nəsil datası olan üzvlər: 1/7; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| GLB 200 (`3765`) | `32` I (X247) | 2019 – 2023 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1: 1332 cc, 136 hp |
| GLB 200 (`3765`) | `44` I Restaylinq (X247) | 2023 – i.z. | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | Avtomat (Robot) | 2: 1332/1950 cc, 116/136 hp |

### GLB-Class AMG — `group-252`
- Üzvlər (2): GLB 35 AMG, GLB 35 AMG 4MATIC
- Nəsil datası olan üzvlər: 0/2; bizim elanlar (cars.model adı ilə): 0

_Shard-da nəsil datası yoxdur — profil boş/legacy qaytarır._

### GLC-Class — `group-99`
- Üzvlər (15): GLC 200 4MATIC, GLC 220, GLC 220 4MATIC, GLC 250, GLC 250 4MATIC, GLC 300, GLC 300 4MATIC, GLC 300 de, GLC 300 de 4MATIC, GLC 300 e 4MATIC, GLC 350, GLC 350 4MATIC, GLC 350 e 4MATIC, GLC 400, GLC 400 e 4MATIC
- Nəsil datası olan üzvlər: 2/15; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| GLC 200 4MATIC (`3594`) | `44` I Restaylinq (X253) | 2019 – 2022 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT) | 2: 1950/1991 cc, 163/197 hp |
| GLC 200 4MATIC (`3594`) | `45` II (X254) | 2022 – i.z. | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1: 1999 cc, 204 hp |
| GLC 250 4MATIC (`5536`) | `32` I (X253/C292) | 2015 – 2019 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1: 1991 cc, 211 hp |

### GLC-Class AMG — `group-239`
- Üzvlər (6): GLC 43 AMG, GLC 43 AMG 4MATIC, GLC 63 AMG 4MATIC, GLC 63 AMG 4MATIC+, GLC 63 S AMG, GLC 63 S AMG 4MATIC+
- Nəsil datası olan üzvlər: 1/6; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| GLC 43 AMG 4MATIC (`5542`) | `32` I (R172/X253/C253) | 2016 – 2019 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1: 2996 cc, 367 hp |
| GLC 43 AMG 4MATIC (`5542`) | `44` I Restaylinq (X253/C253) | 2019 – 2023 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (Robot) | 1: 2996 cc, 367 hp |
| GLC 43 AMG 4MATIC (`5542`) | `45` II (X254/C254) | 2023 – i.z. | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1: 1991 cc, 421 hp |

### GLC-Class Coupe — `group-341`
- Üzvlər (14): GLC 200 4MATIC Coupe, GLC 200 Coupe, GLC 220 d 4MATIC Coupe, GLC 250 4MATIC Coupe, GLC 250 Coupe, GLC 300 4MATIC Coupe, GLC 300 Coupe, GLC 300 de 4MATIC+ Coupe, GLC 300 e 4MATIC Coupe, GLC 300d 4MATIC Coupe, GLC 350 4MATIC Coupe, GLC 350 e 4MATIC Coupe, GLC 400 e 4MATIC Coupe, GLC Coupe
- Nəsil datası olan üzvlər: 2/14; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| GLC 200 4MATIC Coupe (`3591`) | `45` II (X254/C254) | 2023 – i.z. | SUV Kupe | Benzin | Tam | Avtomat (AT) | 1: 1999 cc, 204 hp |
| GLC 250 4MATIC Coupe (`5537`) | `32` I (R172/X253/C253) | 2016 – 2019 | SUV Kupe | Benzin | Tam | Avtomat (AT) | 1: 1991 cc, 211 hp |
| GLC 250 4MATIC Coupe (`5537`) | `44` I Restaylinq (X253/C253) | 2019 – 2023 | SUV Kupe | Benzin | Arxa | Avtomat (AT) | 1: 1991 cc, 197 hp |

### GLC-Class Coupe AMG — `group-340`
- Üzvlər (5): GLC 43 AMG 4MATIC Coupe, GLC 63 AMG 4MATIC Coupe, GLC 63 AMG 4MATIC+ Coupe, GLC 63 S AMG 4MATIC Coupe, GLC 63 S AMG 4MATIC+ Coupe
- Nəsil datası olan üzvlər: 0/5; bizim elanlar (cars.model adı ilə): 0

_Shard-da nəsil datası yoxdur — profil boş/legacy qaytarır._

### GLE-Class — `group-98`
- Üzvlər (23): GLE 250, GLE 250 4MATIC, GLE 300, GLE 300 4MATIC, GLE 300d 4MATIC, GLE 320 4MATIC, GLE 350, GLE 350 4MATIC, GLE 350 de 4MATIC, GLE 350 e 4MATIC, GLE 400 4MATIC, GLE 400 e 4MATIC, GLE 43 4MATIC, GLE 450, GLE 450 4MATIC, GLE 450 d 4MATIC Coupe, GLE 450 e 4MATIC, GLE 450d 4MATIC, GLE 500, GLE 500 4MATIC, GLE 580 4MATIC, GLE 63 4MATIC, GLE 63 S 4MATIC
- Nəsil datası olan üzvlər: 2/23; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| GLE 320 4MATIC (`8947`) | `32` I (W166) | 2015 – 2020 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1: 2996 cc, 272 hp |
| GLE 350 (`2550`) | `45` II (V167) | 2018 – 2023 | Offroader / SUV, 5 qapı | Benzin | Arxa | Avtomat (AT) | 1: 1991 cc, 258 hp |

### GLE-Class AMG — `group-241`
- Üzvlər (8): AMG 53 Hybrid 4MATIC+, GLE 43 AMG, GLE 450 AMG 4MATIC, GLE 53 AMG 4MATIC+, GLE 63 4MATIC+, GLE 63 AMG, GLE 63 AMG S, GLE 63 S 4MATIC+
- Nəsil datası olan üzvlər: 0/8; bizim elanlar (cars.model adı ilə): 0

_Shard-da nəsil datası yoxdur — profil boş/legacy qaytarır._

### GLE-Class Coupe — `group-240`
- Üzvlər (10): GLE 350 4MATIC Coupe, GLE 350 de 4MATIC Coupe, GLE 350 e 4MATIC Coupe, GLE 400 4MATIC Coupe, GLE 400 Coupe, GLE 400 e 4MATIC Coupe, GLE 450 4MATIC Coupe, GLE 450 4MATIC+ Coupe, GLE 450 Coupe, GLE 500 4MATIC Coupe
- Nəsil datası olan üzvlər: 3/10; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| GLE 350 4MATIC Coupe (`5555`) | `46` II Restaylinq (C118, X118/H247/V167) | 2023 – i.z. | SUV Kupe | Benzin | Tam | Avtomat (AT) | 1: 1991 cc, 258 hp |
| GLE 400 4MATIC Coupe (`5557`) | `32` I (X253/C292) | 2015 – 2019 | SUV Kupe | Benzin | Tam | Avtomat (AT) | 1: 2996 cc, 333 hp |
| GLE 450 4MATIC Coupe (`5561`) | `45` II (C118, X118/X167/C167) | 2019 – 2023 | SUV Kupe | Benzin | Tam | Avtomat (AT) | 1: 2999 cc, 367 hp |

### GLE-Class Coupe AMG — `group-242`
- Üzvlər (9): AMG 43 4MATIC Coupe, GLE 43 AMG 4MATIC Coupe, GLE 43 AMG Coupe, GLE 450 AMG 4MATIC Coupe, GLE 53 AMG 4MATIC+ Coupe, GLE 63 AMG 4MATIC Coupe, GLE 63 AMG Coupe, GLE 63 S AMG 4MATIC Coupe, GLE 63 S AMG 4MATIC+ Coupe
- Nəsil datası olan üzvlər: 0/9; bizim elanlar (cars.model adı ilə): 0

_Shard-da nəsil datası yoxdur — profil boş/legacy qaytarır._

### GLK-Class — `group-18`
- Üzvlər (12): GLK 200, GLK 220, GLK 220 4MATIC, GLK 250, GLK 250 4MATIC, GLK 280, GLK 300, GLK 300 4MATIC, GLK 320 4MATIC, GLK 320 CDI, GLK 350, GLK 350 4MATIC
- Nəsil datası olan üzvlər: 2/12; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| GLK 200 (`3180`) | `44` I Restaylinq (X204) | 2012 – 2015 | Offroader / SUV, 5 qapı | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3: 1991/2143 cc, 143/184 hp |
| GLK 300 4MATIC (`5578`) | `32` I (X204) | 2008 – 2012 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1: 2996 cc, 231 hp |

### GLS-Class — `group-101`
- Üzvlər (9): GLS 350, GLS 350 4MATIC, GLS 400 4MATIC, GLS 450, GLS 450 4MATIC, GLS 500, GLS 500 4MATIC, GLS 580, GLS 580 4MATIC
- Nəsil datası olan üzvlər: 2/9; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| GLS 400 4MATIC (`5581`) | `32` I (X166) | 2012 – 2019 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1: 2996 cc, 333 hp |
| GLS 450 4MATIC (`5582`) | `45` II (C118, X118/X167/C167) | 2019 – 2023 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1: 2999 cc, 367 hp |

### GLS-Class AMG — `group-243`
- Üzvlər (2): GLS 63 AMG 4MATIC, GLS 63 AMG 4MATIC+
- Nəsil datası olan üzvlər: 0/2; bizim elanlar (cars.model adı ilə): 0

_Shard-da nəsil datası yoxdur — profil boş/legacy qaytarır._

### ML-Class AMG — `group-244`
- Üzvlər (2): ML 55 AMG, ML 63 AMG
- Nəsil datası olan üzvlər: 2/2; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| ML 55 AMG (`194`) | `32` I (W163) | 2000 – 2001 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1: 5439 cc, 347 hp |
| ML 63 AMG (`724`) | `45` II (W164) | 2006 – 2008 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1: 6208 cc, 510 hp |

### R-Class — `group-20`
- Üzvlər (10): R 280, R 280 4MATIC, R 300, R 300 4MATIC, R 320, R 320 4MATIC, R 350, R 350 4MATIC, R 500, R 500 4MATIC
- Nəsil datası olan üzvlər: 2/10; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| R 300 (`3182`) | `44` I Restaylinq | 2007 – 2010 | Minivan | Benzin, Dizel | Arxa | Avtomat (AT) | 2: 2987/2996 cc, 190/231 hp |
| R 300 (`3182`) | `241` I Restaylinq 2 | 2010 – 2017 | Minivan | Benzin, Dizel | Arxa | Avtomat (AT) | 2: 2987/2996 cc, 190/231 hp |
| R 350 4MATIC (`5600`) | `32` I | 2005 – 2007 | Minivan | Benzin | Tam | Avtomat (AT) | 1: 3498 cc, 272 hp |

### R-Class AMG — `group-245`
- Üzvlər (1): R 63 AMG 4MATIC
- Nəsil datası olan üzvlər: 1/1; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| R 63 AMG 4MATIC (`4521`) | `32` I | 2006 – 2007 | Minivan | Benzin | Tam | Avtomat (AT) | 1: 6208 cc, 510 hp |

### S-Class AMG — `group-246`
- Üzvlər (10): AMG S 63 4MATIC Coupe, S 55 AMG, S 63 4MATIC+ Coupe, S 63 AMG, S 63 AMG 4MATIC, S 63 AMG 4MATIC+, S 63 AMG Coupe, S 63 AMG Coupe 4MATIC+, S 65 AMG, S 65 AMG Coupe
- Nəsil datası olan üzvlər: 7/10; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| S 55 AMG (`1042`) | `32` I (W220) | 1999 – 2002 | Sedan | Benzin | Arxa | Avtomat (AT) | 1: 5439 cc, 360 hp |
| S 55 AMG (`1042`) | `44` I Restaylinq (W220) | 2002 – 2005 | Sedan | Benzin | Arxa | Avtomat (AT) | 1: 5439 cc, 500 hp |
| S 63 AMG (`773`) | `46` II Restaylinq (W221) | 2009 – 2013 | Sedan | Benzin | Arxa | Avtomat (AT) | 1: 5461 cc, 544 hp |
| S 63 AMG (`773`) | `17` III (W222, C217) | 2013 – 2017 | Sedan | Benzin | Arxa | Avtomat (AT) | 1: 5461 cc, 585 hp |
| S 63 AMG (`773`) | `18` IV (W223) | 2022 – i.z. | Sedan | Hibrid | Tam | Avtomat (AT) | 1: 3982 cc, 802 hp |
| S 63 AMG 4MATIC (`5608`) | `17` III (W222, C217) | 2013 – 2017 | Kabriolet | Benzin | Tam | Avtomat (AT) | 1: 5461 cc, 585 hp |
| S 63 AMG 4MATIC+ (`5609`) | `281` III Restaylinq (W222, C217) | 2017 – 2020 | Kabriolet, Sedan | Benzin | Tam | Avtomat (AT) | 2: 3982 cc, 612 hp |
| S 63 AMG Coupe (`3401`) | `17` III (W222, C217) | 2013 – 2017 | Kupe | Benzin | Arxa | Avtomat (AT) | 1: 5461 cc, 585 hp |
| S 63 AMG Coupe 4MATIC+ (`8950`) | `281` III Restaylinq (W222, C217) | 2017 – 2020 | Kupe | Benzin | Tam | Avtomat (AT) | 1: 3982 cc, 612 hp |
| S 65 AMG (`206`) | `45` II (W221) | 2006 – 2009 | Sedan | Benzin | Arxa | Avtomat (AT) | 1: 5980 cc, 612 hp |

### SL-Class — `group-22`
- Üzvlər (20): 190 SL, 230 SL, 250 SL, 280 SL, 300 SL, 350 SL, 380 SL, 420 SL, 450 SL, 500 SL, 560 SL, SL 280, SL 300, SL 320, SL 350, SL 400, SL 500, SL 55 4MATIC+, SL 600, SL 63 4MATIC+
- Nəsil datası olan üzvlər: 8/20; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| 190 SL (`5346`) | `32` I (R121) | 1955 – 1963 | Rodster | Benzin | Arxa | Mexaniki (MT) | 1: 1897 cc, 105 hp |
| 230 SL (`5355`) | `45` II (W113) | 1963 – 1971 | Rodster | Benzin | Arxa | Mexaniki (MT) | 1: 2306 cc, 150 hp |
| 230 SL (`5355`) | `46` II Restaylinq (W113) | 1967 – 1971 | Rodster | Benzin | Arxa | Mexaniki (MT) | 1: 2306 cc, 150 hp |
| 280 SL (`5363`) | `17` III (R107) | 1971 – 1989 | Kupe, Rodster | Benzin | Arxa | Mexaniki (MT) | 2: 2746 cc, 177 hp |
| 300 SL (`5369`) | `4759` W194 | 1952 – 1953 | Rodster | Benzin | Arxa | Mexaniki (MT) | 1: 2996 cc, 225 hp |
| 300 SL (`5369`) | `4760` W198 | 1954 – 1963 | Kupe, Rodster | Benzin | Arxa | Mexaniki (MT) | 2: 2996 cc, 215 hp |
| 300 SL (`5369`) | `281` III Restaylinq (R107) | 1985 – 1989 | Rodster | Benzin | Arxa | Mexaniki (MT) | 1: 2962 cc, 180 hp |
| SL 280 (`5610`) | `18` IV (R129) | 1989 – 1995 | Rodster | Benzin | Arxa | Mexaniki (MT) | 1: 2799 cc, 193 hp |
| SL 280 (`5610`) | `232` IV Restaylinq (R129) | 1995 – 1998 | Rodster | Benzin | Arxa | Mexaniki (MT) | 1: 2799 cc, 193 hp |
| SL 280 (`5610`) | `622` IV Restaylinq 2 (R129) | 1998 – 2001 | Rodster | Benzin | Arxa | Mexaniki (MT) | 1: 2799 cc, 204 hp |
| SL 300 (`1333`) | `264` V Restaylinq 2 (R230) | 2007 – 2011 | Rodster | Benzin | Arxa | Avtomat (AT) | 1: 2996 cc, 231 hp |
| SL 350 (`3183`) | `19` V (R230) | 2001 – 2006 | Rodster | Benzin | Arxa | Mexaniki (MT) | 1: 3724 cc, 245 hp |
| SL 350 (`3183`) | `234` V Restaylinq (R230) | 2006 – 2008 | Rodster | Benzin | Arxa | Avtomat (AT) | 1: 3498 cc, 272 hp |
| SL 400 (`5611`) | `20` VI (R231) | 2012 – 2020 | Rodster | Benzin | Arxa | Avtomat (AT) | 1: 2996 cc, 333 hp |
| SL 400 (`5611`) | `21` VI Restaylinq (R231) | 2016 – 2020 | Rodster | Benzin | Arxa | Avtomat (AT) | 1: 2996 cc, 367 hp |

### SL-Class AMG — `group-247`
- Üzvlər (8): AMG SL 63 S E Performance, SL 43 AMG, SL 55 AMG, SL 60 AMG, SL 63 AMG, SL 65 AMG, SL 70 AMG, SL 73 AMG
- Nəsil datası olan üzvlər: 5/8; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| SL 43 AMG (`8619`) | `18` IV (R232) | 2021 – i.z. | Rodster | Benzin | Arxa | Avtomat (AT) | 1: 1991 cc, 381 hp |
| SL 55 AMG (`592`) | `44` I Restaylinq (R129) | 1998 – 2000 | Rodster | Benzin | Arxa | Avtomat (AT) | 1: 5439 cc, 354 hp |
| SL 55 AMG (`592`) | `45` II (R230) | 2002 – 2006 | Rodster | Benzin | Arxa | Avtomat (AT) | 1: 5439 cc, 476 hp |
| SL 55 AMG (`592`) | `46` II Restaylinq (R230) | 2006 – 2008 | Rodster | Benzin | Arxa | Avtomat (AT) | 1: 5439 cc, 517 hp |
| SL 60 AMG (`5613`) | `32` I (R129) | 1993 – 1998 | Rodster | Benzin | Arxa | Avtomat (AT) | 1: 5956 cc, 381 hp |
| SL 63 AMG (`938`) | `17` III (R231) | 2012 – 2019 | Rodster | Benzin | Arxa | Avtomat (AT) | 1: 5461 cc, 537 hp |
| SL 63 AMG (`938`) | `281` III Restaylinq (R231) | 2016 – 2019 | Rodster | Benzin | Arxa | Avtomat (AT) | 1: 5461 cc, 571 hp |
| SL 65 AMG (`898`) | `449` II Restaylinq 2 (R230) | 2008 – 2011 | Rodster | Benzin | Arxa | Avtomat (AT) | 1: 5980 cc, 612 hp |

### SLC-Class — `group-224`
- Üzvlər (4): SLC 180, SLC 200, SLC 250, SLC 300
- Nəsil datası olan üzvlər: 1/4; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| SLC 180 (`5617`) | `32` I (R172/X253/C253) | 2016 – 2019 | Rodster | Benzin | Arxa | Mexaniki (MT) | 1: 1595 cc, 156 hp |

### SLC-Class AMG — `group-225`
- Üzvlər (1): SLC 43 AMG
- Nəsil datası olan üzvlər: 0/1; bizim elanlar (cars.model adı ilə): 0

_Shard-da nəsil datası yoxdur — profil boş/legacy qaytarır._

### SLK-Class — `group-23`
- Üzvlər (7): SLK 200, SLK 230, SLK 250, SLK 280, SLK 300, SLK 320, SLK 350
- Nəsil datası olan üzvlər: 1/7; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| SLK 200 (`732`) | `32` I (R170) | 1996 – 2000 | Rodster | Benzin | Arxa | Mexaniki (MT) | 1: 1998 cc, 136 hp |
| SLK 200 (`732`) | `44` I Restaylinq (R170) | 2000 – 2004 | Rodster | Benzin | Arxa | Mexaniki (MT) | 1: 1998 cc, 163 hp |
| SLK 200 (`732`) | `45` II (W169/R171) | 2004 – 2008 | Rodster | Benzin | Arxa | Mexaniki (MT) | 1: 1796 cc, 163 hp |
| SLK 200 (`732`) | `46` II Restaylinq (R171/W164) | 2008 – 2011 | Rodster | Benzin | Arxa | Mexaniki (MT) | 1: 1796 cc, 184 hp |
| SLK 200 (`732`) | `17` III (R172) | 2011 – 2016 | Rodster | Benzin | Arxa | Mexaniki (MT) | 1: 1796 cc, 184 hp |

### SLK-Class AMG — `group-248`
- Üzvlər (2): SLK 32 AMG, SLK 55 AMG
- Nəsil datası olan üzvlər: 2/2; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| SLK 32 AMG (`5622`) | `32` I (R170) | 2001 – 2004 | Rodster | Benzin | Arxa | Avtomat (AT) | 1: 3199 cc, 354 hp |
| SLK 55 AMG (`5623`) | `17` III (R172) | 2012 – 2016 | Rodster | Benzin | Arxa | Avtomat (AT) | 1: 5461 cc, 421 hp |

### SLS-Class AMG — `group-24`
- Üzvlər (2): SLS AMG, SLS AMG GT
- Nəsil datası olan üzvlər: 1/2; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| SLS AMG (`1189`) | `32` I (C197) | 2010 – 2014 | Kupe, Rodster | Benzin | Arxa | Avtomat (Robot) | 2: 6208 cc, 571 hp |

### V-Class — `group-25`
- Üzvlər (12): V 200, V 220, V 220 4MATIC, V 220d, V 220d 4MATIC, V 230, V 250, V 260 L, V 280, V 300, V 300 d, V 350
- Nəsil datası olan üzvlər: 3/12; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| V 200 (`3187`) | `32` I (W638) | 1996 – 2003 | Minivan | Benzin | Ön | Mexaniki (MT) | 1: 1998 cc, 129 hp |
| V 250 (`2730`) | `17` III (W447) | 2014 – 2020 | Minivan | Benzin, Dizel | Arxa | Avtomat (AT) | 2: 1991 cc, 211 hp |
| V 250 (`2730`) | `281` III Restaylinq (W447) | 2019 – 2023 | Minivan | Benzin | Arxa | Avtomat (AT) | 1: 1991 cc, 211 hp |
| V 350 (`8878`) | `45` II (W639) | 2003 – 2011 | Minivan | Benzin | Arxa | Avtomat (AT) | 1: 3498 cc, 258 hp |

### W110 — `group-409`
- Üzvlər (2): 190 D, 230
- Nəsil datası olan üzvlər: 0/2; bizim elanlar (cars.model adı ilə): 0

_Shard-da nəsil datası yoxdur — profil boş/legacy qaytarır._

### X-Class — `group-107`
- Üzvlər (6): X 220D, X 220D 4MATIC, X 250D, X 250D 4MATIC, X 350D, X 350D 4MATIC
- Nəsil datası olan üzvlər: 1/6; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| X 220D (`5646`) | `32` I | 2017 – 2020 | Pikap, ikiqat kabin | Dizel | Arxa | Mexaniki (MT) | 1: 2298 cc, 163 hp |

### Qrupsuz modellər (picker-də ayrıca görünür)
- Üzvlər (43): 170 S, 170 V, 190, 200, 220 (W187), 300, 300 SLR, 500 K, 540K Replica, AMG One, Brabus 7.3 S, Brabus Crawler, Brabus E V12, Brabus M V12, Brabus ML 63 Biturbo, Brabus Rocket GTS, Brabus SV12, EQXX, Gazelle, GL Brabus Widestar, GLE 300 de 4MATIC, Simplex, SLR McLaren, SSK, T 160, T 180, V 300 d 4MATIC, Vaneo, Viano, W100, W105, W111, W114, W115, W120, W121, W123, W128, W136, W142, W180, W186, W188
- Nəsil datası olan üzvlər: 35/43; bizim elanlar (cars.model adı ilə): 0

| Model | Nəsil (`id`) | İllər | Kuzov | Yanacaq | Ötürücü | Qutu | Mod: cc / hp |
|---|---|---|---|---|---|---|---|
| 170 S (`5345`) | `32` I (W191) | 1949 – 1952 | Kabriolet, Sedan | Benzin | Arxa | Mexaniki (MT) | 2: 1767 cc, 52 hp |
| 190 (`170`) | `4671` First Series | 1961 – 1965 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1: 1897 cc, 80 hp |
| 190 (`170`) | `32` I | 1982 – 1993 | Sedan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3: 1997 cc, 72/90 hp |
| 190 (`170`) | `44` I Restaylinq | 1988 – 1994 | Sedan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3: 1797/1997 cc, 72/107 hp |
| 200 (`2333`) | `3519` Second Series | 1965 – 1968 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1: 2000 cc, 95 hp |
| 200 (`2333`) | `32` I | 1976 – 1985 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1: 1997 cc, 90 hp |
| 220 (W187) (`5351`) | `32` I | 1951 – 1955 | Kabriolet, Kupe, Sedan | Benzin | Arxa | Mexaniki (MT) | 3: 2195 cc, 80 hp |
| 300 (`3539`) | `32` I | 1951 – 1959 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1: 2996 cc, 115 hp |
| 300 SLR (`8292`) | `32` I | 1954 – 1955 | Spidster | Benzin | Arxa | Mexaniki (MT) | 1: 2982 cc, 310 hp |
| 500 K (`5390`) | `32` I | 1934 – 1936 | Kabriolet | Benzin | Arxa | Mexaniki (MT) | 1: 5018 cc, 100 hp |
| Brabus 7.3 S (`5409`) | `32` I | 1991 – 1998 | Sedan | Benzin | Arxa | Avtomat (AT) | 1: 7291 cc, 582 hp |
| Brabus Crawler (`8753`) | `32` I | 2022 – 2024 | Offroader / SUV, açıq | Benzin | Tam | Avtomat (AT) | 1: 4407 cc, 900 hp |
| Brabus E V12 (`8035`) | `32` I (W210, S210) | 1996 – 1999 | Sedan, Universal, 5 qapı | Benzin | Arxa | Avtomat (AT) | 2: 7255 cc, 537 hp |
| Brabus E V12 (`8035`) | `45` II (W212, C207, A207) | 2009 – 2013 | Kabriolet, Kupe, Sedan | Benzin | Arxa | Avtomat (AT) | 3: 6233 cc, 800 hp |
| Brabus M V12 (`5410`) | `32` I | 1997 – 2001 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1: 7300 cc, 582 hp |
| Brabus ML 63 Biturbo (`5411`) | `32` I | 2009 – 2011 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1: 6208 cc, 650 hp |
| Brabus Rocket GTS (`8754`) | `32` I | 2024 – i.z. | Hetçbek, 3 qapı | Hibrid | Tam | Avtomat (AT) | 1: 4407 cc, 1000 hp |
| Brabus SV12 (`5412`) | `32` I | 2009 – 2013 | Sedan | Benzin | Arxa | Avtomat (AT) | 1: 6233 cc, 750 hp |
| EQXX (`5511`) | `32` I (W463) | 2023 – i.z. | Liftbek | Elektro | Arxa | Avtomat (Reduktor) | 1: — cc, 201 hp |
| Simplex (`5626`) | `32` I | 1904 – 1909 | Kabriolet | Benzin | Arxa | Mexaniki (MT) | 1: 5322 cc, 32 hp |
| SLR McLaren (`5624`) | `32` I (C199) | 2003 – 2009 | Kupe, Rodster | Benzin | Arxa | Avtomat (AT) | 2: 5439 cc, 626 hp |
| T 160 (`5627`) | `32` I (V295) | 2022 – i.z. | Minivan | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 3: 1332/1461 cc, 95/102 hp |
| T 180 (`5628`) | `32` I | 2022 – 2026 | Minivan | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 4: 1300/1500 cc, 116/130/131 hp |
| V 300 d 4MATIC (`9552`) | `281` III Restaylinq | 2023 – i.z. | Minivan | Dizel | Tam | Avtomat (AT) | 1: 1950 cc, 237 hp |
| Vaneo (`613`) | `32` I (W414) | 2001 – 2005 | Kompakt-Van | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3: 1598/1689 cc, 75/82 hp |
| Viano (`428`) | `17` III (W447) | 2014 – 2019 | Minivan | Benzin | Arxa | Avtomat (AT) | 1: 1991 cc, 211 hp |
| W100 (`5632`) | `32` I | 1964 – 1981 | Sedan | Benzin | Arxa | Avtomat (AT) | 1: 6332 cc, 250 hp |
| W105 (`5633`) | `32` I | 1956 – 1959 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1: 2195 cc, 85 hp |
| W111 (`5635`) | `32` I | 1959 – 1971 | Kabriolet, Kupe, Sedan | Benzin | Arxa | Mexaniki (MT) | 3: 2195 cc, 95/120 hp |
| W114 (`5636`) | `32` I | 1968 – 1977 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1: 2500 cc, 114 hp |
| W115 (`5637`) | `32` I | 1968 – 1977 | Sedan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3: 1988/2404 cc, 55/64/86 hp |
| W120 (`5638`) | `32` I | 1953 – 1962 | Sedan | Benzin, Dizel | Arxa | Mexaniki (MT) | 2: 1767 cc, 39/59 hp |
| W121 (`5639`) | `32` I | 1959 – 1961 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1: 1897 cc, 75 hp |
| W123 (`5640`) | `32` I | 1975 – 1986 | Kupe, Limuzin, Sedan, Universal, 5 qapı | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 11: 1988/2307/2404/2525/2998 cc, 54/65/84/101/109/129 hp |
| W128 (`5641`) | `32` I | 1958 – 1960 | Kabriolet, Kupe, Sedan | Benzin | Arxa | Mexaniki (MT) | 3: 2195 cc, 115/120 hp |
| W136 (`5642`) | `32` I | 1936 – 1955 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1: 1697 cc, 38 hp |
| W142 (`5643`) | `32` I | 1937 – 1942 | Kabriolet, Limuzin, Sedan | Benzin | Arxa | Mexaniki (MT) | 3: 3208 cc, 78 hp |
| W180 (`8087`) | `32` I | 1954 – 1956 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1: 2195 cc, 85 hp |
| W180 (`8087`) | `45` II | 1956 – 1959 | Kabriolet, Kupe, Sedan | Benzin | Arxa | Mexaniki (MT) | 3: 2195 cc, 100 hp |
| W188 (`5645`) | `32` I | 1951 – 1958 | Kabriolet, Kupe, Rodster | Benzin | Arxa | Mexaniki (MT) | 3: 2996 cc, 150 hp |

### Shard-da olub kataloqda (`models[]`) olmayanlar — picker-də görünmür
- Citan (`3366`) — I (W415) 2012 – 2021; II 2021 – i.z.
- Vito 126 (`3201`) — II Restaylinq (C216/W639) 2010 – 2014

## 4. Elanlar (`cars`, make='Mercedes') — model adı → say → kataloqda harada

| cars.model | Elan | Kataloq qrupu |
|---|---|---|
| C 200 | 3 | C-Class |
| Vito | 2 | qrup adı ilə saxlanıb |
| E 320 | 2 | E-Class |
| E 220 | 2 | E-Class |
| C 250 | 1 | C-Class |
| E 240 | 1 | E-Class |
| A 160 | 1 | A-Class |
| E 300 4MATIC | 1 | E-Class |
| Vito 115 CDI | 1 | Vito |
| Atego 816 | 1 | KATALOQDA YOXDUR |
| E 300 e | 1 | E-Class |
| E 300 | 1 | E-Class |
| G 55 AMG | 1 | G-Class AMG |
| C 300 | 1 | C-Class |
| CLS 450 | 1 | CLS-Class |

## 5. Məlum problemlər, keçmiş buglar, qəribəliklər

**B1 — qrup profilində nəsil id toqquşması (kod, AÇIQ).** `VehicleCatalogService.mergeGenerationsById`
(~sətir 814) qrup üzvlərinin nəsillərini yalnız `generation.id` ilə birləşdirir; mənbənin id-ləri model
daxilindədir (backfill runner-in öz şərhi də bunu deyir: "generation legacy ids are only unique within a model").
Mercedes-də toqquşan qruplar və canlı API nəticəsi (2026-10-19):
- E-Class `32`: 300 D "I 1957–1962" → 200 CE "I (W124) 1984–1995"-ə qarışır. 1957–1962 illəri E-Class-da yoxdur;
  1990/W124 seçiləndə 300 D-nin 1957 dizel modu (2996cc/160hp) təklif olunur.
  `GET /api/vehicle/makes/4/models/group-7/profile?year=1990&generationId=32`
- G-Class `32`: G 300 "I (W461) 2010–2013" (Dizel) → G 200 "I (W460, W461) 1979–2009"-a qarışır; 2011-də G 300
  dizel təklif olunmur, 1985-də isə 2010-cu il dizel modu (2987cc/184hp) çıxır.
  `.../group-8/profile?year=1985&generationId=32`, `.../group-8/profile?year=2011`
- CL-Class `46`: CL 500 "II Restaylinq (C215) 2002–2006" → CL 160 "II Restaylinq (W203) 2004–2008"; 2003-cü il
  seçiləndə heç bir nəsil yoxdur. `.../group-15/profile?year=2003`
- EQE SUV `32`: EQS 450+ SUV "I (V297) 2021" → EQE 350+ SUV "I (V295) 2022"; 2021 yoxdur. `.../group-180/profile?year=2021`
- G-Class AMG `32`: G 63 AMG 6x6 "I (W176) 2013–2015 Pikap" ↔ G 36 AMG "I (W463) 1994–2008".
- AMG GT `44`/`45`: "I Restaylinq 2017–2021" vs "2017 – i.z."; "II (X254/C254) 2023" vs AMG GT 55 Coupe "II 2026"
  (Elektro) — qrup üzvü olandan sonra (catalog dəyişikliyi DB-yə düşəndə) 55 Coupe itəcək.
Təklif olunan düzəliş: birləşdirmə açarı `id + name + yearsLabel` olsun (eyni ad/illər → birləşdir, fərqli →
ayrı nəsil); picker-ə gedən `generationId` toqquşan halda sintetik olmalıdır (məs. `<modelId>:<genId>`) və
`filterModsByGeneration` buna uyğun süzməlidir. `cars.generation_id` saxlanılan dəyərləri dəyişməsin deyə
toqquşmayan nəsillər köhnə id ilə qalmalıdır. Mobil/API kontraktı: `generationId` string-dir, format dəyişsə
mobil tətbiq onu şəffaf ötürür, amma köhnə elanların redaktəsində geri uyğunluq yoxlanmalıdır.

**B2 — DB köhnədir, backfill yalnız əlavə edir (kod/proses, AÇIQ).** Bax 1a. Nəticələr: API Viano üçün
HEAD-dəki 3 nəsli verir (JSON-da yalnız "III (W447) 2014–2019"), V 300 d 4MATIC / Vito 124 / Vito 113 /
CLE 180 / AMG GT 55 Coupe / AMG GT 43 nəsilsizdir, Metris picker-də hələ görünür, CLE 180, AMG GT 55/63 Coupe,
V 220d, V 260 L, V 300 d 4MATIC, G 55 Brabus K8 qrupsuz görünür. Mərkəzi yoxlayıcının Viano və V 300 d 4MATIC
`SAYT` sətirləri məhz budur — JSON mənbə ilə uyğundur, DB deyil.

**B3 — mərkəzi yoxlayıcı qruplaşdırılmış modelləri yoxlamır (struktur kor nöqtə).**
`verify-catalog-vs-external.py::build_priority_list` adlı qrup üzvlərini ötürür. Mercedes-də 726 modelin 683-ü
adlı qrupdadır → yalnız 43 qrupsuz model yoxlanılır. E-Class/C-Class/Vito/S-Class/ML-Class heç vaxt NOTES.md-yə
düşməyəcək. Qrup səviyyəsində paritet üçün ayrıca yoxlama lazımdır (qrup üzvlərinin hamısını çəkib birləşdirib
API `group-<id>` profili ilə müqayisə).

**B4 — eyni model daxilində təkrarlanan nəsil id-si (Kia agentinin tapıntısı) — Mercedes-də YOXDUR.**
2026-10-19 yoxlandı: HEAD-də və iş ağacında heç bir modeldə iki nəsil eyni id-ni paylaşmır (0 hal), ona görə
DB unikal açarı `(model_id, legacy_source_id)` Mercedes nəsillərini atmır. Mercedes-də id toqquşması yalnız
**fərqli modellər arasında, eyni qrup daxilində** olur (B1). Oxşar risk modifikasiyalarda: `vehicle_modifications.legacy_source_id`
qlobal unikaldır — eyni mod id iki modeldə olsa ikincisi DB-yə düşmür (75698 belə idi, 2026-10-19 silindi; indi dublikat mod id 0).

**Keçmiş düzəlişlər:**
- 2026-10-18, f8cb5211: `supplementModificationsFromSpecs` model-geniş spec yanacaqlarını hər nəslə yayırdı → yalnız
  modu olmayan nəsillərə.
- 2026-10-18/19 idxal: Metris (3861) və "S580 e 4MATIC" (9183) kataloqdan çıxarıldı (mənbədə yoxdur, 0 elan);
  populyar qruplar bərpa edildi. 2026-10-19: Metris shard-dan da silindi; AMG GT 63-dəki dublikat mod 75698 silindi
  (AGENT-LOG 2026-10-19).
- Elanlarda kataloqda olmayan ad: `Atego 816` (yük maşını, 1 elan) — minik kataloqunda olmamalıdır, toxunma.
- `Vito` (2 elan) model adı kimi qrup adını saxlayır (qrup seçilib, trim yox) — SEO hub `/elanlar/mercedes/vito`
  `cars.model` sətrindən qurulur, kataloqdan asılı deyil.

## 6. Dəyişiklikdən əvvəl yoxlama siyahısı (Mercedes)

1. Toxunulan model adı `cars.model`-də varmı (bölmə 4)? SEO hub-lar (`SeoService`) `cars.model`-dən qurulur —
   kataloq dəyişikliyi hub-u silmir, amma elanın redaktəsində picker həmin modeli/nəsli tapmaya bilər.
2. Model adlı qrupdadırmı? Qrup üzvünün nəslini silmək qrup profilindən il/nəsil itirə bilər; qrup üzvləri arasında
   eyni nəsil id-si varsa (B1) yeni nəsil başqa nəslə qarışa bilər.
3. Populyar sıra (E, C, Vito, S, ML) və suggestion çipləri dəyişməməlidir.
4. JSON düzəlişi API-də yalnız DB sinxronundan sonra görünür (B2) — API ilə yoxlayanda bunu nəzərə al.
5. Mənbəyə sorğu yalnız mərkəzi yoxlayıcı vasitəsilə (koordinatorun 2026-10-19 qaydası).
