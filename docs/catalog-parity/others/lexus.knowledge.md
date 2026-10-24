# Lexus (make id 14) — bilik faylı

_Sahib: `catalog-make-others`. Yenilənib 2026-10-19. Mənbə: shard `vehicle-generations/14.json` (son import 2026-10-17), `vehicle-catalog.json`, DB (`vehicle_*`), localhost API. Mənbə saytına bu sessiya sorğu göndərilməyib._

## Xülasə

- Mənbədə elan sayı (adCount): **449**; bizim elanlar: **4**
- Kataloq modelləri: **102**; nəsil datası olan: **98** (örtük 96%, səviyyə critical)
- Nəsil: 185, modifikasiya: 265
- Uyğunluq (mərkəzi yoxlayıcı): yoxlanmayıb (mərkəzi yoxlayıcı növbəsində)

## Xüsusiyyətlər, məlum problemlər, qərarlar

- Picker yalnız seriya qruplarını göstərir (LX-series, RX-series, ES-series, GX-series populyar; qalanı CT/GS/HS/IS/LBX/LC/LM/LS/NX/RC/RZ/SC/TX/UX-series). Alt modellər (ES 300h, LX 570…) ayrıca seçilmir; qrup profili alt modellərin nəsillərini birləşdirir.
- Mənbənin xüsusiyyəti: hər nəsil adətən yalnız BİR alt modelin altındadır (məs. ES VII 2018–2021 `ES 200`-də, `ES 300h`-də yalnız VII Restaylinq 2 2024+). Alt model səviyyəsində illər boşluqlu görünür (B6), qrup səviyyəsində tamdır. Bizim elanlar `ES 300h 2020/2023` → `ES 300h` modelinin öz profili bu illərdə boşdur; qrup üzərindən düzgün işləyir.
- B7: 97 nəsildə yearFrom/yearTo boş idi (alt modellər: IS 350, GS 430, RX 330…). Bu sessiya JSON-da yearsLabel-dən dolduruldu. DB-də hələ boşdur → saytda bu nəsillər istənilən ildə görünür və il siyahısına düşmür. Repro: `GET /api/vehicle/makes/14/models/1040/profile?year=2005` → `years` siyahısında 2005 yoxdur, amma 15 modifikasiya (bütün nəsillər) qaytarılır.
- Yeni model ES 350h (9536) — import kataloqa əlavə edib, ES-series qrupuna DAXİL EDİLMƏYİB, shard datası yoxdur → picker-də seriyalardan sonra tək `ES 350h` görünür, profil boşdur.
- GX 550 III (J250) və LBX I: JSON-da Hibrid modifikasiyası var, saytda (DB) yoxdur (B2).

## Picker: kurasiya olunmuş populyar sıra və qruplar

1. **LX-series** (qrup id 34: LX 450, LX 450d, LX 470, LX 500d, LX 570, LX 600, LX 700h)
2. **RX-series** (qrup id 32: RX 200t, RX 270, RX 300, RX 330, RX 350, RX 350h, RX 350L, RX 400h, RX 450h, RX 450h+, RX 450hL, RX 500h)
3. **ES-series** (qrup id 30: ES 200, ES 250, ES 300, ES 300h, ES 330, ES 350, ES 350h)
4. **GX-series** (qrup id 33: GX 400, GX 460, GX 470, GX 550)

Adlı qruplar (seriya): `CT-series` (1); `GS-series` (10); `HS-series` (1); `IS-series` (14); `LBX-series` (1); `LC-series` (4); `LM-series` (4); `LS-series` (10); `NX-series` (9); `RC-series` (6); `RZ-series` (2); `SC-series` (3); `TX-series` (3); `UX-series` (4)

## Son importun (işçi ağac vs HEAD) dəyişiklikləri

- kataloqa əlavə: 'ES 350h'
- GX 550 / III (J250): mods 1 -> 2 (+1 -0)
- LBX / I: mods 1 -> 2 (+1 -0)
- şəkil URL-ləri media miqrasiyası ilə yerli açarlara keçirildi (109 nəsil)

## Sayt (DB) ilə JSON fərqi — B2 (sayt DB-dən oxuyur, backfill yalnız insert edir)

- Təsirlənən modellər (2): GX 550, LBX
- Yalnız JSON-da olan modellər (saytda nəsil yoxdur): —
- Yalnız JSON-da olan nəsillər: —
- Yalnız DB-də olan nəsillər: —
- İl fərqi: —
- Modifikasiya: JSON-da olub saytda olmayan 2, saytda olub JSON-da olmayan 0

## B7 — illəri boş olan nəsillər (bu sessiya JSON-da dolduruldu; DB-də hələ boşdur → saytda hər ildə görünür)

- IS 350 (1040) / III Restaylinq 3 (XE30) (gen 629): `2025 – 2026` → yearFrom/yearTo (2025,2026)
- IS 350 (1040) / III Restaylinq 2 (XE30) (gen 296): `2020 – 2026` → yearFrom/yearTo (2020,2026)
- IS 350 (1040) / III Restaylinq (XE30) (gen 281): `2016 – 2020` → yearFrom/yearTo (2016,2020)
- IS 350 (1040) / III (XE30) (gen 17): `2013 – 2016` → yearFrom/yearTo (2013,2016)
- IS 350 (1040) / II Restaylinq 2 (XE20) (gen 449): `2010 – 2013` → yearFrom/yearTo (2010,2013)
- IS 350 (1040) / II (XE20) (gen 45): `2005 – 2008` → yearFrom/yearTo (2005,2008)
- GS 430 (128) / III Restaylinq (S190) (gen 281): `2007 – 2011` → yearFrom/yearTo (2007,2011)
- GS 430 (128) / III (S190) (gen 17): `2004 – 2007` → yearFrom/yearTo (2004,2007)
- GS 430 (128) / II Restaylinq (S160) (gen 46): `2000 – 2004` → yearFrom/yearTo (2000,2004)
- ES 330 (1343) / IV (XV30) (gen 18): `2001 – 2003` → yearFrom/yearTo (2001,2003)
- RX 330 (136) / II (XU30) (gen 45): `2003 – 2006` → yearFrom/yearTo (2003,2006)
- RX 400h (137) / II Restaylinq (XU30) (gen 46): `2003 – 2008` → yearFrom/yearTo (2003,2008)
- IS F (1455) / II Restaylinq 2 (XE20) (gen 449): `2010 – 2013` → yearFrom/yearTo (2010,2013)
- IS F (1455) / II Restaylinq (XE20) (gen 46): `2008 – 2010` → yearFrom/yearTo (2008,2010)
- IS F (1455) / II (XE20) (gen 45): `2005 – 2008` → yearFrom/yearTo (2005,2008)
- GS 460 (1748) / III Restaylinq (S190) (gen 281): `2007 – 2011` → yearFrom/yearTo (2007,2011)
- NX 200t (2435) / I Restaylinq (Z10) (gen 44): `2017 – 2021` → yearFrom/yearTo (2017,2021)
- NX 200t (2435) / I (Z10) (gen 32): `2014 – 2017` → yearFrom/yearTo (2014,2017)
- NX 300h (2436) / I Restaylinq (Z10) (gen 44): `2017 – 2021` → yearFrom/yearTo (2017,2021)
- NX 300h (2436) / I (Z10) (gen 32): `2014 – 2017` → yearFrom/yearTo (2014,2017)
- RX 200t (2928) / IV (AL20) (gen 18): `2015 – 2019` → yearFrom/yearTo (2015,2019)
- GS 200t (3286) / IV Restaylinq (L10) (gen 232): `2015 – 2020` → yearFrom/yearTo (2015,2020)
- NX 300 (3429) / I Restaylinq (Z10) (gen 44): `2017 – 2021` → yearFrom/yearTo (2017,2021)
- RC 350 (3550) / I Restaylinq (gen 44): `2018 – 2026` → yearFrom/yearTo (2018,2026)
- RC 350 (3550) / I (C10) (gen 32): `2014 – 2018` → yearFrom/yearTo (2014,2018)
- UX 250h (4068) / I (gen 32): `2018 – 2026` → yearFrom/yearTo (2018,2026)
- UX 300e (4069) / I (gen 32): `2018 – 2026` → yearFrom/yearTo (2018,2026)
- NX 350 (4264) / II (AZ20) (gen 45): `2021 – 2026` → yearFrom/yearTo (2021,2026)
- LX 500d (4386) / IV (J300) (gen 18): `2021 – 2026` → yearFrom/yearTo (2021,2026)
- NX 350h (4463) / II (AZ20) (gen 45): `2021 – 2026` → yearFrom/yearTo (2021,2026)
- NX 250 (4464) / II (AZ20) (gen 45): `2021 – 2026` → yearFrom/yearTo (2021,2026)
- RX 350h (4848) / V (gen 19): `2022 – 2026` → yearFrom/yearTo (2022,2026)
- RX 500h (4938) / V (gen 19): `2022 – 2026` → yearFrom/yearTo (2022,2026)
- RX 450h+ (5042) / V (gen 19): `2022 – 2026` → yearFrom/yearTo (2022,2026)
- GS 300h (5950) / IV Restaylinq (L10) (gen 232): `2015 – 2020` → yearFrom/yearTo (2015,2020)
- GS 300h (5950) / IV (L10) (gen 18): `2011 – 2015` → yearFrom/yearTo (2011,2015)
- GS F (5951) / IV Restaylinq (L10) (gen 232): `2015 – 2020` → yearFrom/yearTo (2015,2020)
- IS 200d (5954) / II Restaylinq 2 (XE20) (gen 449): `2010 – 2013` → yearFrom/yearTo (2010,2013)
- IS 220d (5956) / II Restaylinq 2 (XE20) (gen 449): `2010 – 2013` → yearFrom/yearTo (2010,2013)
- IS 220d (5956) / II Restaylinq (XE20) (gen 46): `2008 – 2010` → yearFrom/yearTo (2008,2010)
- IS 220d (5956) / II (XE20) (gen 45): `2005 – 2008` → yearFrom/yearTo (2005,2008)
- IS 250h (5958) / III Restaylinq (XE30) (gen 281): `2016 – 2020` → yearFrom/yearTo (2016,2020)
- IS 300C (5959) / II Restaylinq 2 (XE20) (gen 449): `2010 – 2013` → yearFrom/yearTo (2010,2013)
- IS 300C (5959) / II Restaylinq (XE20) (gen 46): `2008 – 2010` → yearFrom/yearTo (2008,2010)
- IS 300h (5960) / III Restaylinq 3 (XE30) (gen 629): `2025 – 2026` → yearFrom/yearTo (2025,2026)
- IS 300h (5960) / III Restaylinq 2 (XE30) (gen 296): `2020 – 2026` → yearFrom/yearTo (2020,2026)
- IS 300h (5960) / III Restaylinq (XE30) (gen 281): `2016 – 2020` → yearFrom/yearTo (2016,2020)
- IS 300h (5960) / III (XE30) (gen 17): `2013 – 2016` → yearFrom/yearTo (2013,2016)
- IS 350C (5961) / II Restaylinq 2 (XE20) (gen 449): `2010 – 2013` → yearFrom/yearTo (2010,2013)
- IS 350C (5961) / II Restaylinq (XE20) (gen 46): `2008 – 2010` → yearFrom/yearTo (2008,2010)
- IS 500 (5962) / III Restaylinq 2 (XE30) (gen 296): `2020 – 2026` → yearFrom/yearTo (2020,2026)
- LC 500h (5964) / I (gen 32): `2017 – 2026` → yearFrom/yearTo (2017,2026)
- LM 300h (5966) / I (gen 32): `2019 – 2026` → yearFrom/yearTo (2019,2026)
- LS 350h (5970) / V (XF50) (gen 19): `2017 – 2021` → yearFrom/yearTo (2017,2021)
- LS 460L (5971) / IV Restaylinq 2 (gen 622): `2012 – 2017` → yearFrom/yearTo (2012,2017)
- LS 460L (5971) / IV (XF40) (gen 18): `2006 – 2009` → yearFrom/yearTo (2006,2009)
- LS 500h (5972) / V Restaylinq (XF50) (gen 234): `2020 – 2026` → yearFrom/yearTo (2020,2026)
- LS 500h (5972) / V (XF50) (gen 19): `2017 – 2021` → yearFrom/yearTo (2017,2021)
- LS 600h L (5973) / IV Restaylinq 2 (XF40) (gen 622): `2012 – 2017` → yearFrom/yearTo (2012,2017)
- LS 600h L (5973) / IV (gen 18): `2006 – 2009` → yearFrom/yearTo (2006,2009)
- LX 450d (5974) / III Restaylinq 2 (J200) (gen 296): `2015 – 2021` → yearFrom/yearTo (2015,2021)
- NX 450h+ (5975) / II (AZ20) (gen 45): `2021 – 2026` → yearFrom/yearTo (2021,2026)
- NX 450h+ PHE (5976) / II (AZ20) (gen 45): `2021 – 2026` → yearFrom/yearTo (2021,2026)
- RC 300h (5978) / I Restaylinq (gen 44): `2018 – 2026` → yearFrom/yearTo (2018,2026)
- RC 300h (5978) / I (C10) (gen 32): `2014 – 2018` → yearFrom/yearTo (2014,2018)
- RC 500 (5979) / I (C10) (gen 32): `2014 – 2018` → yearFrom/yearTo (2014,2018)
- RC F (5980) / I Restaylinq (gen 44): `2018 – 2026` → yearFrom/yearTo (2018,2026)
- RC F (5980) / I (C10) (gen 32): `2014 – 2018` → yearFrom/yearTo (2014,2018)
- RX 450hL (5982) / IV Restaylinq (AL20) (gen 232): `2019 – 2022` → yearFrom/yearTo (2019,2022)
- RX 450hL (5982) / I Restaylinq (gen 44): `2019 – 2022` → yearFrom/yearTo (2019,2022)
- RX 450hL (5982) / I (gen 32): `2017 – 2019` → yearFrom/yearTo (2017,2019)
- RX 450hL (5982) / IV (AL20) (gen 18): `2015 – 2019` → yearFrom/yearTo (2015,2019)
- RZ 300e (5983) / I (gen 32): `2023 – 2026` → yearFrom/yearTo (2023,2026)
- SC 400 (5985) / I Restaylinq (Z30) (gen 44): `1997 – 2001` → yearFrom/yearTo (1997,2001)
- SC 400 (5985) / I (Z30) (gen 32): `1991 – 2000` → yearFrom/yearTo (1991,2000)
- TX 350 (5986) / I (gen 32): `2023 – 2026` → yearFrom/yearTo (2023,2026)
- TX 500h (5987) / I (gen 32): `2023 – 2026` → yearFrom/yearTo (2023,2026)
- TX 550h+ (5988) / I (gen 32): `2023 – 2026` → yearFrom/yearTo (2023,2026)
- GS 400 (612) / II (S160) (gen 45): `1997 – 2000` → yearFrom/yearTo (1997,2000)
- LS 600h (632) / IV Restaylinq 2 (XF40) (gen 622): `2012 – 2017` → yearFrom/yearTo (2012,2017)
- LS 600h (632) / IV Restaylinq (XF40) (gen 232): `2009 – 2012` → yearFrom/yearTo (2009,2012)
- LS 600h (632) / IV (XF40) (gen 18): `2006 – 2009` → yearFrom/yearTo (2006,2009)
- GS 450h (651) / IV Restaylinq (L10) (gen 232): `2015 – 2020` → yearFrom/yearTo (2015,2020)
- GS 450h (651) / IV (L10) (gen 18): `2011 – 2015` → yearFrom/yearTo (2011,2015)
- GS 450h (651) / III Restaylinq (S190) (gen 281): `2007 – 2011` → yearFrom/yearTo (2007,2011)
- GS 450h (651) / III (S190) (gen 17): `2004 – 2007` → yearFrom/yearTo (2004,2007)
- GS 350 (698) / IV Restaylinq (L10) (gen 232): `2015 – 2020` → yearFrom/yearTo (2015,2020)
- GS 350 (698) / IV (L10) (gen 18): `2011 – 2015` → yearFrom/yearTo (2011,2015)
- GS 350 (698) / III Restaylinq (S190) (gen 281): `2007 – 2011` → yearFrom/yearTo (2007,2011)
- GS 350 (698) / III (S190) (gen 17): `2004 – 2007` → yearFrom/yearTo (2004,2007)
- UX 300h (8747) / I (gen 32): `2018 – 2026` → yearFrom/yearTo (2018,2026)
- LX 700h (8839) / IV (J300) (gen 18): `2021 – 2026` → yearFrom/yearTo (2021,2026)
- RX 450h (952) / V (gen 19): `2022 – 2026` → yearFrom/yearTo (2022,2026)
- RX 450h (952) / IV Restaylinq (AL20) (gen 232): `2019 – 2022` → yearFrom/yearTo (2019,2022)
- RX 450h (952) / IV (AL20) (gen 18): `2015 – 2019` → yearFrom/yearTo (2015,2019)
- RX 450h (952) / III Restaylinq (AL10) (gen 281): `2012 – 2015` → yearFrom/yearTo (2012,2015)
- RX 450h (952) / III (AL10) (gen 17): `2008 – 2012` → yearFrom/yearTo (2008,2012)

## B6 — heç bir nəslin örtmədiyi illər (model daxilində)

Çoxu real istehsal fasiləsidir; qrup (seriya) modellərində qrup profili boşluğu örtə bilər. Mənbə ilə canlı yoxlanmalıdır.

- ES 250 (`14:1800`): 1997–2011 (15 il)
- GS 300 (`14:127`): 2012–2014 (3 il)
- IS 300 (`14:131`): 2006–2012,2017–2024 (15 il)
- IS 350 (`14:1040`): 2009 (1 il)
- LS 460L (`14:5971`): 2010–2011 (2 il)
- LS 600h L (`14:5973`): 2010–2011 (2 il)
- LX 570 (`14:674`): 2013–2014 (2 il)
- RX 300 (`14:135`): 2007–2014 (8 il)
- RX 350 (`14:444`): 2009–2021 (13 il)

## Modellər

| Model | ID | Qrup | Bizim elan | Nəsil | İllər | B1 təkrar id |
|---|---|---|---|---|---|---|
| CT 200h | 1921 | CT-series |  | 3 | 2010–2022 |  |
| ES 200 | 3217 | ES-series |  | 3 | 2015–2024 |  |
| ES 250 | 1800 | ES-series |  | 4 | 1989–2015 |  |
| ES 300 | 443 | ES-series |  | 4 | 1996–2006 |  |
| ES 300h | 3920 | ES-series | 2 | 1 | 2024–2026 |  |
| ES 330 | 1343 | ES-series |  | 1 | 2001–2003 |  |
| ES 350 | 471 | ES-series |  | 2 | 2006–2012 |  |
| ES 350h | 9536 | ES-series |  | DATA YOXDUR |  |  |
| GS 200t | 3286 | GS-series |  | 1 | 2015–2020 |  |
| GS 250 | 1456 | GS-series |  | 1 | 2011–2015 |  |
| GS 300 | 127 | GS-series |  | 6 | 1991–2020 |  |
| GS 300h | 5950 | GS-series |  | 2 | 2011–2020 |  |
| GS 350 | 698 | GS-series |  | 4 | 2004–2020 |  |
| GS 400 | 612 | GS-series |  | 1 | 1997–2000 |  |
| GS 430 | 128 | GS-series |  | 3 | 2000–2011 |  |
| GS 450h | 651 | GS-series |  | 4 | 2004–2020 |  |
| GS 460 | 1748 | GS-series |  | 1 | 2007–2011 |  |
| GS F | 5951 | GS-series |  | 1 | 2015–2020 |  |
| GX 400 | 5952 | GX-series |  | 2 | 2009–2019 |  |
| GX 460 | 948 | GX-series |  | 1 | 2019–2023 |  |
| GX 470 | 129 | GX-series |  | 1 | 2002–2009 |  |
| GX 550 | 5953 | GX-series |  | 1 | 2023–2026 |  |
| HS 250h | 1711 | HS-series |  | 2 | 2009–2018 |  |
| IS 200 | 130 | IS-series |  | 2 | 1998–2005 |  |
| IS 200d | 5954 | IS-series |  | 1 | 2010–2013 |  |
| IS 200t | 5955 | IS-series |  | 2 | 2016–2026 |  |
| IS 220d | 5956 | IS-series |  | 3 | 2005–2013 |  |
| IS 250 | 480 | IS-series |  | 3 | 2005–2013 |  |
| IS 250C | 5957 | IS-series |  | 2 | 2008–2013 |  |
| IS 250h | 5958 | IS-series |  | 1 | 2016–2020 |  |
| IS 300 | 131 | IS-series |  | 4 | 1998–2026 |  |
| IS 300C | 5959 | IS-series |  | 2 | 2008–2013 |  |
| IS 300h | 5960 | IS-series |  | 4 | 2013–2026 |  |
| IS 350 | 1040 | IS-series | 1 | 6 | 2005–2026 |  |
| IS 350C | 5961 | IS-series |  | 2 | 2008–2013 |  |
| IS 500 | 5962 | IS-series |  | 1 | 2020–2026 |  |
| IS F | 1455 | IS-series |  | 3 | 2005–2013 |  |
| LBX | 5062 | LBX-series |  | 1 | 2023–2026 |  |
| LC 500 | 4028 | LC-series |  | 1 | 2017–2026 |  |
| LC 500 Conve | 5963 | LC-series |  | 1 | 2017–2026 |  |
| LC 500h | 5964 | LC-series |  | 1 | 2017–2026 |  |
| LFA | 5965 | LC-series |  | DATA YOXDUR |  |  |
| LM 300h | 5966 | LM-series |  | 1 | 2019–2026 |  |
| LM 350 | 5967 | LM-series |  | 1 | 2019–2026 |  |
| LM 350h | 5968 | LM-series |  | DATA YOXDUR |  |  |
| LM 500h | 5969 | LM-series |  | 1 | 2023–2026 |  |
| LS 350 | 3444 | LS-series |  | 1 | 2017–2021 |  |
| LS 350h | 5970 | LS-series |  | 1 | 2017–2021 |  |
| LS 400 | 539 | LS-series |  | 4 | 1989–2000 |  |
| LS 430 | 133 | LS-series |  | 2 | 2000–2006 |  |
| LS 460 | 598 | LS-series |  | 3 | 2006–2017 |  |
| LS 460L | 5971 | LS-series |  | 2 | 2006–2017 |  |
| LS 500 | 3394 | LS-series |  | 1 | 2020–2026 |  |
| LS 500h | 5972 | LS-series |  | 2 | 2017–2026 |  |
| LS 600h | 632 | LS-series |  | 3 | 2006–2017 |  |
| LS 600h L | 5973 | LS-series |  | 2 | 2006–2017 |  |
| LX 450 | 825 | LX-series |  | 1 | 1995–1997 |  |
| LX 450d | 5974 | LX-series |  | 1 | 2015–2021 |  |
| LX 470 | 134 | LX-series |  | 3 | 1998–2007 |  |
| LX 500d | 4386 | LX-series |  | 1 | 2021–2026 |  |
| LX 570 | 674 | LX-series | 1 | 2 | 2007–2021 |  |
| LX 600 | 4245 | LX-series |  | 1 | 2021–2026 |  |
| LX 700h | 8839 | LX-series |  | 1 | 2021–2026 |  |
| NX 200 | 2434 | NX-series |  | 3 | 2014–2026 |  |
| NX 200t | 2435 | NX-series |  | 2 | 2014–2021 |  |
| NX 250 | 4464 | NX-series |  | 1 | 2021–2026 |  |
| NX 300 | 3429 | NX-series |  | 1 | 2017–2021 |  |
| NX 300h | 2436 | NX-series |  | 2 | 2014–2021 |  |
| NX 350 | 4264 | NX-series |  | 1 | 2021–2026 |  |
| NX 350h | 4463 | NX-series |  | 1 | 2021–2026 |  |
| NX 450h+ | 5975 | NX-series |  | 1 | 2021–2026 |  |
| NX 450h+ PHE | 5976 | NX-series |  | 1 | 2021–2026 |  |
| RC 200t | 3473 | RC-series |  | 1 | 2014–2018 |  |
| RC 300 | 5977 | RC-series |  | 1 | 2018–2026 |  |
| RC 300h | 5978 | RC-series |  | 2 | 2014–2026 |  |
| RC 350 | 3550 | RC-series |  | 2 | 2014–2026 |  |
| RC 500 | 5979 | RC-series |  | 1 | 2014–2018 |  |
| RC F | 5980 | RC-series |  | 2 | 2014–2026 |  |
| RX 200t | 2928 | RX-series |  | 1 | 2015–2019 |  |
| RX 270 | 2402 | RX-series |  | 2 | 2008–2015 |  |
| RX 300 | 135 | RX-series |  | 5 | 1997–2022 |  |
| RX 330 | 136 | RX-series |  | 1 | 2003–2006 |  |
| RX 350 | 444 | RX-series |  | 2 | 2003–2026 |  |
| RX 350h | 4848 | RX-series |  | 1 | 2022–2026 |  |
| RX 350L | 5981 | RX-series |  | 2 | 2017–2022 |  |
| RX 400h | 137 | RX-series |  | 1 | 2003–2008 |  |
| RX 450h | 952 | RX-series |  | 5 | 2008–2026 |  |
| RX 450h+ | 5042 | RX-series |  | 1 | 2022–2026 |  |
| RX 450hL | 5982 | RX-series |  | 4 | 2015–2022 |  |
| RX 500h | 4938 | RX-series |  | 1 | 2022–2026 |  |
| RZ 300e | 5983 | RZ-series |  | 1 | 2023–2026 |  |
| RZ 450e AWD | 5984 | RZ-series |  | DATA YOXDUR |  |  |
| SC 300 | 1360 | SC-series |  | 2 | 1991–2001 |  |
| SC 400 | 5985 | SC-series |  | 2 | 1991–2001 |  |
| SC 430 | 2156 | SC-series |  | 2 | 2001–2010 |  |
| TX 350 | 5986 | TX-series |  | 1 | 2023–2026 |  |
| TX 500h | 5987 | TX-series |  | 1 | 2023–2026 |  |
| TX 550h+ | 5988 | TX-series |  | 1 | 2023–2026 |  |
| UX 200 | 3587 | UX-series |  | 1 | 2018–2026 |  |
| UX 250h | 4068 | UX-series |  | 1 | 2018–2026 |  |
| UX 300e | 4069 | UX-series |  | 1 | 2018–2026 |  |
| UX 300h | 8747 | UX-series |  | 1 | 2018–2026 |  |

## Model × nəsil detalları

### CT 200h (id 1921)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2010 – 2014 | 2010–2014 | Hetçbek, 5 qapı | Hibrid | Ön | Avtomat (Variator) | 1798/99 | 1 |
| I Restaylinq | 44 | 2014 – 2018 | 2014–2018 | Hetçbek, 5 qapı | Hibrid | Ön | Avtomat (Variator) | 1798/99 | 1 |
| I Restaylinq 2 | 241 | 2017 – 2022 | 2017–2022 | Hetçbek, 5 qapı | Hibrid | Ön | Avtomat (Variator) | 1798/98 | 1 |

### ES 200 (id 3217)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| VI Restaylinq (XV60) | 21 | 2015 – 2018 | 2015–2018 | Sedan | Benzin | Ön | Avtomat (AT) | 1998/150 | 1 |
| VII (XV70, AXZH10) | 22 | 2018 – 2021 | 2018–2021 | Sedan | Benzin | Ön | Avtomat (AT) | 1998/150 | 1 |
| VII Restaylinq | 23 | 2021 – 2024 | 2021–2024 | Sedan | Benzin | Ön | Avtomat (AT) | 1998/150 | 1 |

### ES 250 (id 1800)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (V20) | 32 | 1989 – 1991 | 1989–1991 | Sedan | Benzin | Ön | Mexaniki (MT) | 2496/156 | 1 |
| II (XV10) | 45 | 1991 – 1994 | 1991–1994 | Sedan | Benzin | Ön | Mexaniki (MT) | 2496/172 | 1 |
| II Restaylinq (XV10) | 46 | 1994 – 1996 | 1994–1996 | Sedan | Benzin | Ön | Mexaniki (MT) | 2496/172 | 1 |
| VI (XV60) | 20 | 2012 – 2015 | 2012–2015 | Sedan | Benzin | Ön | Avtomat (AT) | 2494/184 | 1 |

### ES 300 (id 443)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| III (XV20) | 17 | 1996 – 2001 | 1996–2001 | Sedan | Benzin | Ön | Avtomat (AT) | 2993/200 | 1 |
| III Restaylinq (XV20) | 281 | 1999 – 2001 | 1999–2001 | Sedan | Benzin | Ön | Avtomat (AT) | 2995/220 | 1 |
| IV (XV30) | 18 | 2001 – 2003 | 2001–2003 | Sedan | Benzin | Ön | Avtomat (AT) | 2995/214 | 1 |
| IV Restaylinq (XV30) | 232 | 2003 – 2006 | 2003–2006 | Sedan | Benzin | Ön | Avtomat (AT) | 2995/210 | 1 |

### ES 300h (id 3920)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| VII Restaylinq 2 | 894 | 2024 – i.z. | 2024–2026 | Sedan | Hibrid | Ön | Avtomat (Variator) | 2487/215 | 1 |

### ES 330 (id 1343)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| IV (XV30) | 18 | 2001 – 2003 | 2001–2003 | Sedan | Benzin | Ön | Avtomat (AT) | 3300/225 | 1 |

### ES 350 (id 471)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| V (XV40) | 19 | 2006 – 2009 | 2006–2009 | Sedan | Benzin | Ön | Avtomat (AT) | 3456/268 | 1 |
| V Restaylinq (XV40) | 234 | 2009 – 2012 | 2009–2012 | Sedan | Benzin | Ön | Avtomat (AT) | 3456/277 | 1 |

### GS 200t (id 3286)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| IV Restaylinq (L10) | 232 | 2015 – 2020 | 2015–2020 | Sedan | Benzin | Arxa | Avtomat (AT) | 2000/245 | 1 |

### GS 250 (id 1456)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| IV (L10) | 18 | 2011 – 2015 | 2011–2015 | Sedan | Benzin | Arxa | Avtomat (AT) | 2500/208 | 1 |

### GS 300 (id 127)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (S140) | 32 | 1991 – 1997 | 1991–1997 | Sedan | Benzin | Arxa | Avtomat (AT) | 2997/212 | 1 |
| II (S160) | 45 | 1997 – 2000 | 1997–2000 | Sedan | Benzin | Arxa | Avtomat (AT) | 2997/222 | 1 |
| II Restaylinq (S160) | 46 | 2000 – 2004 | 2000–2004 | Sedan | Benzin | Arxa | Avtomat (AT) | 2997/219 | 1 |
| III (S190) | 17 | 2004 – 2007 | 2004–2007 | Sedan | Benzin | Arxa | Avtomat (AT) | 2995/231 | 1 |
| III Restaylinq (S190) | 281 | 2007 – 2011 | 2007–2011 | Sedan | Benzin | Arxa | Avtomat (AT) | 2995/249 | 1 |
| IV Restaylinq (L10) | 232 | 2015 – 2020 | 2015–2020 | Sedan | Benzin | Arxa | Avtomat (AT) | 1998/245 | 1 |

### GS 300h (id 5950)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| IV Restaylinq (L10) | 232 | 2015 – 2020 | 2015–2020 | Sedan | Hibrid | Arxa | Avtomat (Variator) | 2500/176 | 1 |
| IV (L10) | 18 | 2011 – 2015 | 2011–2015 | Sedan | Hibrid | Arxa | Avtomat (Variator) | 2500/181 | 1 |

### GS 350 (id 698)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| IV Restaylinq (L10) | 232 | 2015 – 2020 | 2015–2020 | Sedan | Benzin | Arxa, Tam | Avtomat (AT) | 3500/311, 3500/316 | 2 |
| IV (L10) | 18 | 2011 – 2015 | 2011–2015 | Sedan | Benzin | Arxa, Tam | Avtomat (AT) | 3500/317 | 2 |
| III Restaylinq (S190) | 281 | 2007 – 2011 | 2007–2011 | Sedan | Benzin | Arxa, Tam | Avtomat (AT) | 3500/305, 3500/307 | 2 |
| III (S190) | 17 | 2004 – 2007 | 2004–2007 | Sedan | Benzin | Arxa, Tam | Avtomat (AT) | 3500/305 | 2 |

### GS 400 (id 612)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II (S160) | 45 | 1997 – 2000 | 1997–2000 | Sedan | Benzin | Arxa | Avtomat (AT) | 4000/294, 4000/304 | 2 |

### GS 430 (id 128)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| III Restaylinq (S190) | 281 | 2007 – 2011 | 2007–2011 | Sedan | Benzin | Arxa | Avtomat (AT) | 4300/279 | 1 |
| III (S190) | 17 | 2004 – 2007 | 2004–2007 | Sedan | Benzin | Arxa | Avtomat (AT) | 4300/279, 4300/300 | 2 |
| II Restaylinq (S160) | 46 | 2000 – 2004 | 2000–2004 | Sedan | Benzin | Arxa | Avtomat (AT) | 4300/283, 4300/294 | 2 |

### GS 450h (id 651)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| IV Restaylinq (L10) | 232 | 2015 – 2020 | 2015–2020 | Sedan | Hibrid | Arxa | Avtomat (Variator) | 3500/292 | 1 |
| IV (L10) | 18 | 2011 – 2015 | 2011–2015 | Sedan | Hibrid | Arxa | Avtomat (Variator) | 3500/345 | 1 |
| III Restaylinq (S190) | 281 | 2007 – 2011 | 2007–2011 | Sedan | Hibrid | Arxa | Avtomat (Variator) | 3500/296 | 1 |
| III (S190) | 17 | 2004 – 2007 | 2004–2007 | Sedan | Hibrid | Arxa | Avtomat (Variator) | 3500/296 | 1 |

### GS 460 (id 1748)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| III Restaylinq (S190) | 281 | 2007 – 2011 | 2007–2011 | Sedan | Benzin | Arxa | Avtomat (AT) | 4600/347 | 1 |

### GS F (id 5951)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| IV Restaylinq (L10) | 232 | 2015 – 2020 | 2015–2020 | Sedan | Benzin | Arxa | Avtomat (AT) | 5000/477 | 1 |

### GX 400 (id 5952)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II (J150) | 45 | 2009 – 2013 | 2009–2013 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 3956/270 | 1 |
| II Restaylinq (J150) | 46 | 2013 – 2019 | 2013–2019 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 3956/270 | 1 |

### GX 460 (id 948)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II Restaylinq 2 (J150) | 449 | 2019 – 2023 | 2019–2023 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 4608/296 | 1 |

### GX 470 (id 129)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (J120) | 32 | 2002 – 2009 | 2002–2009 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 4664/235 | 1 |

### GX 550 (id 5953)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| III (J250) | 17 | 2023 – i.z. | 2023–2026 | Offroader / SUV, 5 qapı | Benzin, Hibrid | Tam | Avtomat (AT) | 2393/330, 3444/349 | 2 |

### HS 250h (id 1711)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (F10) | 32 | 2009 – 2012 | 2009–2012 | Sedan | Hibrid | Ön | Avtomat (Variator) | 2362/147 | 1 |
| I Restaylinq (F10) | 44 | 2013 – 2018 | 2013–2018 | Sedan | Hibrid | Ön | Avtomat (Variator) | 2362/147 | 1 |

### IS 200 (id 130)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (XE10) | 32 | 1998 – 2005 | 1998–2005 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1988/155 | 1 |
| I Restaylinq (XE10/XU10) | 44 | 2000 – 2003 | 2000–2003 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1988/155 | 1 |

### IS 200d (id 5954)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II Restaylinq 2 (XE20) | 449 | 2010 – 2013 | 2010–2013 | Sedan | Dizel | Arxa | Mexaniki (MT) | 2200/150 | 1 |

### IS 200t (id 5955)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| III Restaylinq (XE30) | 281 | 2016 – 2020 | 2016–2020 | Sedan | Benzin | Arxa | Avtomat (AT) | 1998/180 | 1 |
| III Restaylinq 2 (XE30) | 296 | 2020 – i.z. | 2020–2026 | Sedan | Benzin | Arxa | Avtomat (AT) | 1998/244 | 1 |

### IS 220d (id 5956)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II Restaylinq 2 (XE20) | 449 | 2010 – 2013 | 2010–2013 | Sedan | Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 2200/177 | 2 |
| II Restaylinq (XE20) | 46 | 2008 – 2010 | 2008–2010 | Sedan | Dizel | Arxa | Mexaniki (MT) | 2200/177 | 1 |
| II (XE20) | 45 | 2005 – 2008 | 2005–2008 | Sedan | Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 2200/177 | 2 |

### IS 250 (id 480)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II (XE20) | 45 | 2005 – 2008 | 2005–2008 | Sedan | Benzin | Arxa | Mexaniki (MT) | 2499/205 | 1 |
| II Restaylinq (XE20) | 46 | 2008 – 2010 | 2008–2010 | Sedan | Benzin | Arxa | Mexaniki (MT) | 2499/205 | 1 |
| II Restaylinq 2 (XE20) | 449 | 2010 – 2013 | 2010–2013 | Sedan | Benzin | Arxa | Mexaniki (MT) | 2499/205 | 1 |

### IS 250C (id 5957)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II Restaylinq (XE20) | 46 | 2008 – 2010 | 2008–2010 | Kabriolet | Benzin | Arxa | Mexaniki (MT) | 2499/205 | 1 |
| II Restaylinq 2 (XE20) | 449 | 2010 – 2013 | 2010–2013 | Kabriolet | Benzin | Arxa | Avtomat (AT) | 2499/205 | 1 |

### IS 250h (id 5958)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| III Restaylinq (XE30) | 281 | 2016 – 2020 | 2016–2020 | Sedan | Hibrid | Arxa | Avtomat (Variator) | 2500/223 | 1 |

### IS 300 (id 131)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (XE10) | 32 | 1998 – 2005 | 1998–2005 | Universal, 5 qapı | Benzin | Arxa | Mexaniki (MT) | 2997/210 | 1 |
| I Restaylinq (XE10/XU10) | 44 | 2000 – 2003 | 2000–2003 | Universal, 5 qapı | Benzin | Arxa | Avtomat (AT) | 2997/215 | 1 |
| III | 17 | 2013 – 2016 | 2013–2016 | Sedan | Benzin | Arxa | Avtomat (AT) | 1998/245 | 1 |
| III Restaylinq 3 (XE30) | 629 | 2025 – i.z. | 2025–2026 | Sedan | Benzin | Arxa | Avtomat (AT) | 2000/245 | 1 |

### IS 300C (id 5959)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II Restaylinq 2 (XE20) | 449 | 2010 – 2013 | 2010–2013 | Kabriolet | Benzin | Arxa | Avtomat (AT) | 3000/228 | 1 |
| II Restaylinq (XE20) | 46 | 2008 – 2010 | 2008–2010 | Kabriolet | Benzin | Arxa | Avtomat (AT) | 3000/228 | 1 |

### IS 300h (id 5960)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| III Restaylinq 3 (XE30) | 629 | 2025 – 2026 | 2025–2026 | Sedan | Hibrid | Arxa | Avtomat (Variator) | 2000/223 | 1 |
| III Restaylinq 2 (XE30) | 296 | 2020 – 2026 | 2020–2026 | Sedan | Hibrid | Arxa, Tam | Avtomat (Variator) | 2500/178 | 2 |
| III Restaylinq (XE30) | 281 | 2016 – 2020 | 2016–2020 | Sedan | Hibrid | Arxa, Tam | Avtomat (Variator) | 2500/178, 2500/181 | 3 |
| III (XE30) | 17 | 2013 – 2016 | 2013–2016 | Sedan | Hibrid | Arxa, Tam | Avtomat (Variator) | 2500/178, 2500/181 | 3 |

### IS 350 (id 1040)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| III Restaylinq 3 (XE30) | 629 | 2025 – 2026 | 2025–2026 | Sedan | Hibrid | Arxa, Tam | Avtomat (Variator) | 2000/223 | 2 |
| III Restaylinq 2 (XE30) | 296 | 2020 – 2026 | 2020–2026 | Sedan | Benzin | Arxa, Tam | Avtomat (AT) | 3500/262, 3500/311, 3500/318 | 3 |
| III Restaylinq (XE30) | 281 | 2016 – 2020 | 2016–2020 | Sedan | Benzin | Arxa, Tam | Avtomat (AT) | 3500/258, 3500/306 | 3 |
| III (XE30) | 17 | 2013 – 2016 | 2013–2016 | Sedan | Benzin | Arxa, Tam | Avtomat (AT) | 3500/306, 3500/318 | 3 |
| II Restaylinq 2 (XE20) | 449 | 2010 – 2013 | 2010–2013 | Sedan | Benzin | Arxa, Tam | Avtomat (AT) | 3500/306 | 2 |
| II (XE20) | 45 | 2005 – 2008 | 2005–2008 | Sedan | Benzin | Arxa | Avtomat (AT) | 3500/306, 3500/318 | 2 |

### IS 350C (id 5961)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II Restaylinq 2 (XE20) | 449 | 2010 – 2013 | 2010–2013 | Kabriolet | Benzin | Arxa | Avtomat (AT) | 3500/306 | 1 |
| II Restaylinq (XE20) | 46 | 2008 – 2010 | 2008–2010 | Kabriolet | Benzin | Arxa | Avtomat (AT) | 3500/306 | 1 |

### IS 500 (id 5962)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| III Restaylinq 2 (XE30) | 296 | 2020 – 2026 | 2020–2026 | Sedan | Benzin | Arxa | Avtomat (AT) | 5000/472, 5000/481 | 2 |

### IS F (id 1455)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II Restaylinq 2 (XE20) | 449 | 2010 – 2013 | 2010–2013 | Sedan | Benzin | Arxa | Avtomat (AT) | 5000/416, 5000/423, 5000/430 | 3 |
| II Restaylinq (XE20) | 46 | 2008 – 2010 | 2008–2010 | Sedan | Benzin | Arxa | Avtomat (AT) | 5000/416, 5000/423, 5000/430 | 3 |
| II (XE20) | 45 | 2005 – 2008 | 2005–2008 | Sedan | Benzin | Arxa | Avtomat (AT) | 5000/416, 5000/423, 5000/430 | 3 |

### LBX (id 5062)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2023 – i.z. | 2023–2026 | Offroader / SUV, 5 qapı | Benzin, Hibrid | Tam, Ön | Avtomat (Variator), Mexaniki (MT) | 1490/91, 1618/304 | 2 |

### LC 500 (id 4028)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2017 – i.z. | 2017–2026 | Kupe | Benzin | Arxa | Avtomat (AT) | 4969/464 | 1 |

### LC 500 Conve (id 5963)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2017 – i.z. | 2017–2026 | Kabriolet | Benzin | Arxa | Avtomat (AT) | 4969/464 | 1 |

### LC 500h (id 5964)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2017 – 2026 | 2017–2026 | Kupe | Hibrid | Arxa | Avtomat (AT), Avtomat (Variator) | 3500/299, 3500/359 | 2 |

### LM 300h (id 5966)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2019 – 2026 | 2019–2026 | Minivan | Hibrid | Tam | Avtomat (Variator) | 2500/152 | 1 |

### LM 350 (id 5967)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2019 – i.z. | 2019–2026 | Minivan | Benzin | Ön | Avtomat (AT) | 3456/274 | 1 |

### LM 500h (id 5969)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II | 45 | 2023 – i.z. | 2023–2026 | Minivan | Hibrid | Tam | Avtomat (AT) | 2393/270 | 1 |

### LS 350 (id 3444)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| V (XF50) | 19 | 2017 – 2021 | 2017–2021 | Sedan | Benzin | Tam | Avtomat (AT) | 3444/417 | 1 |

### LS 350h (id 5970)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| V (XF50) | 19 | 2017 – 2021 | 2017–2021 | Sedan | Hibrid | Arxa, Tam | Avtomat (AT) | 3500/354 | 2 |

### LS 400 (id 539)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (XF10) | 32 | 1989 – 1992 | 1989–1992 | Sedan | Benzin | Arxa | Avtomat (AT) | 3968/245 | 1 |
| I Restaylinq (XF10) | 44 | 1992 – 1994 | 1992–1994 | Sedan | Benzin | Arxa | Avtomat (AT) | 3968/245 | 1 |
| II (XF20) | 45 | 1994 – 1997 | 1994–1997 | Sedan | Benzin | Arxa | Avtomat (AT) | 3968/260 | 1 |
| II Restaylinq (XF20) | 46 | 1997 – 2000 | 1997–2000 | Sedan | Benzin | Arxa | Avtomat (AT) | 3968/284 | 1 |

### LS 430 (id 133)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| III (XF30) | 17 | 2000 – 2003 | 2000–2003 | Sedan | Benzin | Arxa | Avtomat (AT) | 4292/276 | 1 |
| III Restaylinq (XF30) | 281 | 2003 – 2006 | 2003–2006 | Sedan | Benzin | Arxa | Avtomat (AT) | 4292/276 | 1 |

### LS 460 (id 598)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| IV (XF40) | 18 | 2006 – 2009 | 2006–2009 | Sedan | Benzin | Tam | Avtomat (AT) | 4608/357 | 1 |
| IV Restaylinq (XF40) | 232 | 2009 – 2012 | 2009–2012 | Sedan | Benzin | Tam | Avtomat (AT) | 4608/357 | 1 |
| IV Restaylinq 2 (XF40) | 622 | 2012 – 2017 | 2012–2017 | Sedan | Benzin | Tam | Avtomat (AT) | 4608/357 | 1 |

### LS 460L (id 5971)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| IV Restaylinq 2 | 622 | 2012 – 2017 | 2012–2017 | Sedan | Benzin | Tam | Avtomat (AT) | 4600/370 | 1 |
| IV (XF40) | 18 | 2006 – 2009 | 2006–2009 | Sedan | Benzin | Arxa, Tam | Avtomat (AT), Avtomat (Variator) | 4600/367, 4600/380, 5000/445 | 4 |

### LS 500 (id 3394)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| V Restaylinq (XF50) | 234 | 2020 – i.z. | 2020–2026 | Sedan | Benzin | Arxa | Avtomat (AT) | 3444/422 | 1 |

### LS 500h (id 5972)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| V Restaylinq (XF50) | 234 | 2020 – 2026 | 2020–2026 | Sedan | Hibrid | Arxa, Tam | Avtomat (Variator) | 3500/299 | 2 |
| V (XF50) | 19 | 2017 – 2021 | 2017–2021 | Sedan | Hibrid | Arxa, Tam | Avtomat (Variator) | 3500/299 | 2 |

### LS 600h (id 632)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| IV Restaylinq 2 (XF40) | 622 | 2012 – 2017 | 2012–2017 | Sedan | Hibrid | Tam | Avtomat (Variator) | 5000/394 | 1 |
| IV Restaylinq (XF40) | 232 | 2009 – 2012 | 2009–2012 | Sedan | Hibrid | Tam | Avtomat (Variator) | 5000/394 | 1 |
| IV (XF40) | 18 | 2006 – 2009 | 2006–2009 | Sedan | Hibrid | Tam | Avtomat (Variator) | 5000/394 | 1 |

### LS 600h L (id 5973)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| IV Restaylinq 2 (XF40) | 622 | 2012 – 2017 | 2012–2017 | Sedan | Hibrid | Tam | Avtomat (Variator) | 5000/438 | 1 |
| IV | 18 | 2006 – 2009 | 2006–2009 | Sedan | Benzin, Hibrid | Arxa, Tam, Ön | Avtomat (AT), Avtomat (Variator) | 4600/367, 4600/380, 5000/445 | 4 |

### LX 450 (id 825)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (J80) | 32 | 1995 – 1997 | 1995–1997 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 4476/212 | 1 |

### LX 450d (id 5974)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| III Restaylinq 2 (J200) | 296 | 2015 – 2021 | 2015–2021 | Offroader / SUV, 5 qapı | Dizel | Tam | Avtomat (AT) | 4500/272 | 1 |

### LX 470 (id 134)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II (J100) | 45 | 1998 – 2002 | 1998–2002 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 4664/230 | 1 |
| II Restaylinq (J100) | 46 | 2002 – 2005 | 2002–2005 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 4664/234 | 1 |
| II Restaylinq 2 (J100) | 449 | 2005 – 2007 | 2005–2007 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 4664/234 | 1 |

### LX 500d (id 4386)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| IV (J300) | 18 | 2021 – 2026 | 2021–2026 | Offroader / SUV, 5 qapı | Dizel | Tam | Avtomat (AT) | 3300/299, 3300/315 | 2 |

### LX 570 (id 674)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| III (J200) | 17 | 2007 – 2012 | 2007–2012 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 5663/367 | 1 |
| III Restaylinq 2 (J200) | 296 | 2015 – 2021 | 2015–2021 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 5663/367 | 1 |

### LX 600 (id 4245)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| IV (J300) | 18 | 2021 – i.z. | 2021–2026 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 3445/415 | 1 |

### LX 700h (id 8839)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| IV (J300) | 18 | 2021 – 2026 | 2021–2026 | Offroader / SUV, 5 qapı | Hibrid | Tam | Avtomat (AT) | 3400/409 | 1 |

### NX 200 (id 2434)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (Z10) | 32 | 2014 – 2017 | 2014–2017 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1986/150 | 1 |
| I Restaylinq (Z10) | 44 | 2017 – 2021 | 2017–2021 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1986/150 | 1 |
| II (AZ20) | 45 | 2021 – i.z. | 2021–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1986/150 | 1 |

### NX 200t (id 2435)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I Restaylinq (Z10) | 44 | 2017 – 2021 | 2017–2021 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 2000/238 | 1 |
| I (Z10) | 32 | 2014 – 2017 | 2014–2017 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 2000/238 | 1 |

### NX 250 (id 4464)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II (AZ20) | 45 | 2021 – 2026 | 2021–2026 | Offroader / SUV, 5 qapı | Benzin | Tam, Ön | Avtomat (AT) | 2500/199, 2500/204 | 2 |

### NX 300 (id 3429)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I Restaylinq (Z10) | 44 | 2017 – 2021 | 2017–2021 | Offroader / SUV, 5 qapı | Benzin | Tam, Ön | Avtomat (AT) | 2000/238 | 2 |

### NX 300h (id 2436)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I Restaylinq (Z10) | 44 | 2017 – 2021 | 2017–2021 | Offroader / SUV, 5 qapı | Hibrid | Tam | Avtomat (Variator) | 2500/195 | 1 |
| I (Z10) | 32 | 2014 – 2017 | 2014–2017 | Offroader / SUV, 5 qapı | Hibrid | Tam, Ön | Avtomat (Variator) | 2500/155 | 2 |

### NX 350 (id 4264)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II (AZ20) | 45 | 2021 – 2026 | 2021–2026 | Offroader / SUV, 5 qapı | Benzin | Tam, Ön | Avtomat (AT) | 2400/275, 2400/279 | 2 |

### NX 350h (id 4463)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II (AZ20) | 45 | 2021 – 2026 | 2021–2026 | Offroader / SUV, 5 qapı | Hibrid | Tam, Ön | Avtomat (Variator) | 2500/244 | 2 |

### NX 450h+ (id 5975)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II (AZ20) | 45 | 2021 – 2026 | 2021–2026 | Offroader / SUV, 5 qapı | Benzin, Plug-in Hibrid | Tam, Ön | Avtomat (Variator) | 2000/173, 2500/309 | 2 |

### NX 450h+ PHE (id 5976)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II (AZ20) | 45 | 2021 – 2026 | 2021–2026 | Offroader / SUV, 5 qapı | Plug-in Hibrid | Tam | Avtomat (Variator) | 2500/183 | 1 |

### RC 200t (id 3473)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (C10) | 32 | 2014 – 2018 | 2014–2018 | Kupe | Benzin | Arxa | Avtomat (AT) | 1998/245 | 1 |

### RC 300 (id 5977)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I Restaylinq | 44 | 2018 – i.z. | 2018–2026 | Kupe | Benzin | Arxa | Avtomat (AT) | 1998/245 | 1 |

### RC 300h (id 5978)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I Restaylinq | 44 | 2018 – 2026 | 2018–2026 | Kupe | Hibrid | Arxa | Avtomat (Variator) | 2500/181 | 1 |
| I (C10) | 32 | 2014 – 2018 | 2014–2018 | Kupe | Hibrid | Arxa | Avtomat (Variator) | 2500/181 | 1 |

### RC 350 (id 3550)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I Restaylinq | 44 | 2018 – 2026 | 2018–2026 | Kupe | Benzin | Arxa, Tam | Avtomat (AT) | 3500/316 | 2 |
| I (C10) | 32 | 2014 – 2018 | 2014–2018 | Kupe | Benzin | Arxa, Tam | Avtomat (AT) | 3500/310, 3500/316, 3500/318 | 4 |

### RC 500 (id 5979)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (C10) | 32 | 2014 – 2018 | 2014–2018 | Kupe | Benzin | Arxa | Avtomat (AT) | 5000/464, 5000/474 | 2 |

### RC F (id 5980)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I Restaylinq | 44 | 2018 – 2026 | 2018–2026 | Kupe | Benzin | Arxa | Avtomat (AT) | 5000/464, 5000/474, 5000/481 | 3 |
| I (C10) | 32 | 2014 – 2018 | 2014–2018 | Kupe | Benzin | Arxa | Avtomat (AT) | 5000/477 | 1 |

### RX 200t (id 2928)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| IV (AL20) | 18 | 2015 – 2019 | 2015–2019 | Offroader / SUV, 5 qapı | Benzin | Tam, Ön | Avtomat (AT) | 2000/245 | 2 |

### RX 270 (id 2402)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| III (AL10) | 17 | 2008 – 2012 | 2008–2012 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 2672/188 | 1 |
| III Restaylinq (AL10) | 281 | 2012 – 2015 | 2012–2015 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 2672/188 | 1 |

### RX 300 (id 135)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (XU10) | 32 | 1997 – 2003 | 1997–2003 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 2994/201 | 1 |
| I Restaylinq (XE10/XU10) | 44 | 2000 – 2003 | 2000–2003 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 2994/197 | 1 |
| II (XU30) | 45 | 2003 – 2006 | 2003–2006 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 2995/204 | 1 |
| IV (AL20) | 18 | 2015 – 2019 | 2015–2019 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1998/238 | 1 |
| IV Restaylinq (AL20) | 232 | 2019 – 2022 | 2019–2022 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1998/238 | 1 |

### RX 330 (id 136)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II (XU30) | 45 | 2003 – 2006 | 2003–2006 | Offroader / SUV, 5 qapı | Benzin | Tam, Ön | Avtomat (AT), Avtomat (Variator) | 3300/211, 3300/230 | 4 |

### RX 350 (id 444)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II Restaylinq (XU30) | 46 | 2003 – 2008 | 2003–2008 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 3456/276 | 1 |
| V | 19 | 2022 – i.z. | 2022–2026 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 2393/245 | 1 |

### RX 350h (id 4848)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| V | 19 | 2022 – 2026 | 2022–2026 | Offroader / SUV, 5 qapı | Hibrid | Tam | Avtomat (Variator) | 2500/246 | 1 |

### RX 350L (id 5981)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2017 – 2019 | 2017–2019 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 3456/290 | 1 |
| I Restaylinq | 44 | 2019 – 2022 | 2019–2022 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 3456/290 | 1 |

### RX 400h (id 137)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II Restaylinq (XU30) | 46 | 2003 – 2008 | 2003–2008 | Offroader / SUV, 5 qapı | Hibrid | Tam, Ön | Avtomat (Variator) | 3300/208 | 2 |

### RX 450h (id 952)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| V | 19 | 2022 – 2026 | 2022–2026 | Offroader / SUV, 5 qapı | Plug-in Hibrid | Tam | Avtomat (Variator) | 2500/306 | 1 |
| IV Restaylinq (AL20) | 232 | 2019 – 2022 | 2019–2022 | Offroader / SUV, 5 qapı | Hibrid | Tam, Ön | Avtomat (Variator) | 3500/263 | 2 |
| IV (AL20) | 18 | 2015 – 2019 | 2015–2019 | Offroader / SUV, 5 qapı | Hibrid | Tam, Ön | Avtomat (Variator) | 3500/262, 3500/263 | 3 |
| III Restaylinq (AL10) | 281 | 2012 – 2015 | 2012–2015 | Offroader / SUV, 5 qapı | Hibrid | Tam, Ön | Avtomat (Variator) | 3500/249 | 2 |
| III (AL10) | 17 | 2008 – 2012 | 2008–2012 | Offroader / SUV, 5 qapı | Hibrid | Tam, Ön | Avtomat (Variator) | 3500/249 | 2 |

### RX 450h+ (id 5042)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| V | 19 | 2022 – 2026 | 2022–2026 | Offroader / SUV, 5 qapı | Plug-in Hibrid | Tam, Ön | Avtomat (AT), Avtomat (Variator) | 2500/250, 2500/309, 2500/371 | 4 |

### RX 450hL (id 5982)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| IV Restaylinq (AL20) | 232 | 2019 – 2022 | 2019–2022 | Offroader / SUV, 5 qapı | Hibrid | Tam | Avtomat (Variator) | 3500/262 | 1 |
| I Restaylinq | 44 | 2019 – 2022 | 2019–2022 | Offroader / SUV, 5 qapı | Hibrid | Tam | Avtomat (Variator) | 3500/262, 3500/263 | 2 |
| I | 32 | 2017 – 2019 | 2017–2019 | Offroader / SUV, 5 qapı | Hibrid | Tam | Avtomat (Variator) | 3500/262, 3500/263 | 2 |
| IV (AL20) | 18 | 2015 – 2019 | 2015–2019 | Offroader / SUV, 5 qapı | Hibrid | Tam | Avtomat (Variator) | 3500/262 | 1 |

### RX 500h (id 4938)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| V | 19 | 2022 – 2026 | 2022–2026 | Offroader / SUV, 5 qapı | Hibrid | Tam | Avtomat (Variator) | 2400/371 | 1 |

### RZ 300e (id 5983)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2023 – 2026 | 2023–2026 | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | -/204 | 1 |

### SC 300 (id 1360)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (Z30) | 32 | 1991 – 2000 | 1991–2000 | Kupe | Benzin | Arxa | Mexaniki (MT) | 2997/225 | 1 |
| I Restaylinq (Z30) | 44 | 1997 – 2001 | 1997–2001 | Kupe | Benzin | Arxa | Avtomat (AT) | 2997/225 | 1 |

### SC 400 (id 5985)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I Restaylinq (Z30) | 44 | 1997 – 2001 | 1997–2001 | Kupe | Benzin | Arxa | Avtomat (AT) | 4000/290 | 1 |
| I (Z30) | 32 | 1991 – 2000 | 1991–2000 | Kupe | Benzin | Arxa | Avtomat (AT) | 4000/245, 4000/250, 4000/253, 4000/260, 4000/294 | 5 |

### SC 430 (id 2156)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II (Z40) | 45 | 2001 – 2005 | 2001–2005 | Kabriolet | Benzin | Arxa | Avtomat (AT) | 4292/276 | 1 |
| II Restaylinq | 46 | 2005 – 2010 | 2005–2010 | Kabriolet | Benzin | Arxa | Avtomat (AT) | 4292/280 | 1 |

### TX 350 (id 5986)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2023 – 2026 | 2023–2026 | Offroader / SUV, 5 qapı | Benzin | Tam, Ön | Avtomat (AT) | 2400/275 | 2 |

### TX 500h (id 5987)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2023 – 2026 | 2023–2026 | Offroader / SUV, 5 qapı | Hibrid | Tam | Avtomat (AT) | 2400/366 | 1 |

### TX 550h+ (id 5988)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2023 – 2026 | 2023–2026 | Offroader / SUV, 5 qapı | Plug-in Hibrid | Tam | Avtomat (Variator) | 3500/404 | 1 |

### UX 200 (id 3587)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2018 – i.z. | 2018–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Variator) | 1987/150 | 1 |

### UX 250h (id 4068)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2018 – 2026 | 2018–2026 | Offroader / SUV, 5 qapı | Benzin, Hibrid | Tam, Ön | Avtomat (Variator) | 2000/146, 2000/178 | 4 |

### UX 300e (id 4069)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2018 – 2026 | 2018–2026 | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | -/204 | 1 |

### UX 300h (id 8747)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2018 – 2026 | 2018–2026 | Offroader / SUV, 5 qapı | Hibrid | Tam, Ön | Avtomat (Variator) | 2000/199 | 2 |

## Tarixçə

Bax: [AGENT-LOG.md](AGENT-LOG.md).
