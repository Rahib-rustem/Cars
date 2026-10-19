# Volkswagen (make id 24) — bilik faylı

_Sahib: `catalog-make-others`. Yenilənib 2026-10-19. Mənbə: shard `vehicle-generations/24.json` (son import 2026-10-18), `vehicle-catalog.json`, DB (`vehicle_*`), localhost API. Mənbə saytına bu sessiya sorğu göndərilməyib._

## Xülasə

- Mənbədə elan sayı (adCount): **682**; bizim elanlar: **0**
- Kataloq modelləri: **94**; nəsil datası olan: **94** (örtük 99%, səviyyə critical)
- Nəsil: 277, modifikasiya: 854
- Uyğunluq (mərkəzi yoxlayıcı): yoxlanmayıb (mərkəzi yoxlayıcı növbəsində)

## Xüsusiyyətlər, məlum problemlər, qərarlar

- Ən çox dəyişən marka: son import 144 nəsil dəyişikliyi gətirdi (əsasən əlavə modifikasiyalar: Amarok, Arteon, Beetle, Bora… əvvəllər hər nəsildə 1–2 modifikasiya idi, indi 5–6). Sayt (DB) hələ köhnə datanı verir: 43 modeldə 394 modifikasiya JSON-da var, saytda yoxdur (B2). Repro: `GET /api/vehicle/makes/24/models/1153/profile?year=2010&generationId=32` → yalnız `Mexaniki (MT)`, JSON-da AT də var.
- Kurasiya populyar sıra (dəyişməyib): Passat(289) → Touareg(290) → Jetta(418) → Polo(286) → Golf(288).
- Silinən nəsil: Caravelle / T5 Restaylinq 2009–2015 (import onu Caravelle-dən çıxartdı; Transporter T5 Restaylinq-ə Minivan ban növü əlavə olundu — mənbə bu ban növünü Transporter altına köçürüb). DB-də hələ var. Bizdə Caravelle elanı yoxdur.
- Yeni model: Speedster (9563) — kataloqda və shard-da, DB-də yoxdur (picker-də var, profil boş).
- B1: Passat (North America) gen id 45 iki dəfə — `II (China Market) 2018–2022` və `II 2019–2022`; DB yalnız birincini saxlayıb, ikincinin modifikasiyaları birinciyə qarışır.
- Caddy (861): JSON-da nəsil var, DB-də yoxdur → saytda Caddy üçün nəsil/modifikasiya seçimi yoxdur.

## Picker: kurasiya olunmuş populyar sıra və qruplar

1. **Passat** (model id 289)
2. **Touareg** (model id 290)
3. **Jetta** (model id 418)
4. **Polo** (model id 286)
5. **Golf** (model id 288)

## Son importun (işçi ağac vs HEAD) dəyişiklikləri

- kataloqa əlavə: 'Speedster'
- shard-a əlavə: 'Speedster'
- Jetta / Mk6: mods 2 -> 7 (+5 -0)
- Jetta / Mk4: mods 2 -> 5 (+3 -0)
- Jetta / Mk1 (Typ 16): mods 2 -> 5 (+3 -0)
- Jetta / Mk2 Restaylinq (16E): mods 1 -> 3 (+2 -0)
- Jetta / Mk2 (Typ 16E): mods 1 -> 3 (+2 -0)
- Jetta / Mk5: mods 2 -> 6 (+4 -0)
- Jetta / Mk6 Restaylinq: mods 1 -> 4 (+3 -0)
- Jetta / Mk2 Restaylinq 2 (16E): mods 2 -> 6 (+4 -0)
- Jetta / Mk3: mods 1 -> 3 (+2 -0)
- Jetta / Mk4 Restaylinq: mods 1 -> 3 (+2 -0)
- Santana / I: mods 1 -> 2 (+1 -0)
- Bora / I (A4): mods 2 -> 6 (+4 -0)
- up! / I: mods 2 -> 5 (+3 -0)
- up! / I Restaylinq: mods 2 -> 5 (+3 -0)
- Phideon / I: mods 1 -> 2 (+1 -0)
- Vento / I: mods 1 -> 3 (+2 -0)
- Touareg / II Restaylinq: mods 1 -> 3 (+2 -0)
- Touareg / I: mods 1 -> 2 (+1 -0)
- Touareg / I Restaylinq: mods 1 -> 3 (+2 -0)
- Touareg / II: mods 1 -> 3 (+2 -0)
- Touareg / III Restaylinq: mods 1 -> 3 (+2 -0)
- Touareg / III: mods 1 -> 3 (+2 -0)
- Caravelle: nəsil silindi T5 Restaylinq 2009 – 2015
- Caravelle / T4: mods 1 -> 3 (+2 -0)
- Caravelle / T3: mods 1 -> 3 (+2 -0)
- Caravelle / T6: mods 1 -> 3 (+2 -0)
- Polo / IV: mods 3 -> 6 (+3 -0)
- Polo / II Restaylinq: mods 2 -> 4 (+2 -0)
- Polo / Mk 6 Restaylinq: mods 2 -> 3 (+1 -0)
- Polo / V: mods 3 -> 6 (+3 -0)
- Polo / I: mods 2 -> 3 (+1 -0)
- Polo / II: mods 4 -> 7 (+3 -0)
- Polo / IV Restaylinq: mods 3 -> 8 (+5 -0)
- Polo / VI: mods 2 -> 4 (+2 -0)
- Polo / V Restaylinq: mods 3 -> 7 (+4 -0)
- Polo / III Restaylinq: mods 2 -> 4 (+2 -0)
- Polo / III: mods 4 -> 8 (+4 -0)
- Iltis / I: mods 1 -> 2 (+1 -0)
- California: nəsil əlavə T6 2015 – 2019 (2 mod)
- California / T7: mods 1 -> 2 (+1 -0)
- California / T6.1 (Рестайлинг): mods 1 -> 2 (+1 -0)
- California / T5 Restaylinq: mods 1 -> 3 (+2 -0)
- Golf Sportsvan / I: mods 1 -> 3 (+2 -0)
- Golf Sportsvan / I Restaylinq: mods 1 -> 3 (+2 -0)
- Golf: nəsil əlavə Mk1 Restaylinq 3 1987 – 1993 (1 mod)
- Golf / Mk7: mods 3 -> 14 (+11 -0)
- Golf / Mk6: mods 4 -> 12 (+8 -0)
- Golf / Mk4: mods 4 -> 12 (+8 -0)
- Golf / Mk1 Restaylinq 2: mods 2 -> 6 (+4 -0)
- Golf / Mk3: mods 4 -> 11 (+7 -0)
- Golf / Mk1: mods 3 -> 7 (+4 -0)
- Golf / Mk2 Restaylinq: mods 3 -> 7 (+4 -0)
- Golf / VIII Restaylinq: mods 2 -> 7 (+5 -0)
- Golf / Mk1 Restaylinq: mods 3 -> 5 (+2 -0)
- Golf / Mk2: mods 2 -> 6 (+4 -0)
- Golf / Mk5: mods 3 -> 10 (+7 -0)
- Golf / Mk7 Restaylinq: mods 3 -> 15 (+12 -0)
- Golf / Mk8: mods 2 -> 9 (+7 -0)
- Passat / B3: mods 2 -> 4 (+2 -0)
- Passat / B8: mods 2 -> 8 (+6 -0)
- Passat / B6: mods 2 -> 12 (+10 -0)
- Passat / B5: mods 2 -> 6 (+4 -0)
- Passat / B5 Restaylinq: mods 2 -> 6 (+4 -0)
- Passat / B1 Restaylinq: mods 3 -> 6 (+3 -0)
- Passat / IX: mods 1 -> 3 (+2 -0)
- Passat / B8 Restaylinq: mods 2 -> 8 (+6 -0)
- Passat / B2: mods 4 -> 8 (+4 -0)
- Passat / B1: mods 3 -> 6 (+3 -0)
- Passat / B7: mods 2 -> 10 (+8 -0)
- Passat / B4: mods 2 -> 6 (+4 -0)
- Scirocco / III Restaylinq: mods 1 -> 3 (+2 -0)
- Scirocco / III: mods 1 -> 3 (+2 -0)
- Passat CC / I Restaylinq: mods 1 -> 3 (+2 -0)
- Phaeton / I: mods 1 -> 2 (+1 -0)
- Phaeton / I Restaylinq: mods 1 -> 2 (+1 -0)
- Phaeton / I Restaylinq 2: mods 1 -> 2 (+2 -1)
- Caddy / IV (2K, 2KJ): mods 2 -> 8 (+6 -0)
- Caddy / V: mods 2 -> 6 (+4 -0)
- Caddy / I: mods 1 -> 2 (+1 -0)
- Caddy / II (9U7, 9KV, 9K9A): mods 3 -> 6 (+3 -0)
- Caddy / III Restaylinq (2K): mods 2 -> 8 (+6 -0)
- Caddy / III (2K): mods 2 -> 8 (+6 -0)
- Magotan / II Restaylinq: mods 1 -> 2 (+1 -0)
- Tiguan / II Restaylinq: mods 1 -> 4 (+3 -0)
- Tiguan / III: mods 1 -> 4 (+3 -0)
- Tiguan / I: mods 1 -> 4 (+3 -0)
- Tiguan / I Restaylinq: mods 1 -> 4 (+3 -0)
- Tiguan / II: mods 1 -> 3 (+2 -0)
- Tiguan / II (China Market): mods 1 -> 2 (+1 -0)
- Tayron / I: mods 2 -> 3 (+1 -0)
- Tayron / I Restaylinq: mods 1 -> 2 (+1 -0)
- Tayron / II (EU Market): mods 1 -> 3 (+2 -0)
- Transporter / T6 Restaylinq: mods 4 -> 8 (+4 -0)
- Transporter / T4: mods 4 -> 12 (+8 -0)
- Transporter / T6: cats ['Furqon', 'Minivan', 'Pikap, ikiqat kabin', 'Pikap, tək kabin'] -> ['Furqon', 'Pikap, ikiqat kabin', 'Pikap, tək kabin']
- Transporter / T6: mods 4 -> 9 (+6 -1)
- Transporter / T3: mods 2 -> 4 (+2 -0)
- Transporter / T5 Restaylinq: cats ['Furqon', 'Pikap, ikiqat kabin', 'Pikap, tək kabin'] -> ['Furqon', 'Minivan', 'Pikap, ikiqat kabin', 'Pikap, tək kabin']
- Transporter / T5 Restaylinq: mods 3 -> 11 (+8 -0)
- Transporter / T3 Restaylinq: mods 1 -> 2 (+1 -0)
- Transporter / T5: mods 4 -> 12 (+8 -0)
- Transporter / T7: mods 1 -> 2 (+1 -0)
- Amarok / I (2H): mods 2 -> 5 (+3 -0)
- Amarok / I Restaylinq: mods 1 -> 2 (+1 -0)
- Amarok / II: mods 1 -> 2 (+1 -0)
- Tharu / I: mods 1 -> 2 (+1 -0)
- Golf GTD / II Restaylinq: mods 3 -> 5 (+2 -0)
- Golf GTD / II: mods 3 -> 6 (+3 -0)
- Eos / I: mods 1 -> 3 (+2 -0)
- Eos / I Restaylinq: mods 1 -> 3 (+2 -0)
- Multivan / T7: mods 1 -> 3 (+2 -0)
- Multivan / T4: mods 1 -> 3 (+2 -0)
- Multivan / T3: mods 1 -> 2 (+1 -0)
- Multivan / T6 Restaylinq: mods 1 -> 2 (+1 -0)
- Touran / I: mods 1 -> 3 (+2 -0)
- Touran / I Restaylinq: mods 1 -> 5 (+4 -0)
- Touran / II: mods 1 -> 5 (+4 -0)
- Touran / III: mods 1 -> 3 (+2 -0)
- ID.7 / I: mods 2 -> 3 (+1 -0)
- Arteon / I: mods 1 -> 3 (+2 -0)
- Arteon / I Restaylinq: mods 2 -> 6 (+4 -0)
- ID.3 / I Restaylinq: mods 1 -> 2 (+1 -0)
- EuroVan / T4: mods 1 -> 2 (+1 -0)
- EuroVan / T4 Restaylinq: mods 1 -> 2 (+1 -0)
- Lupo / I (A4): mods 1 -> 2 (+1 -0)
- T-Roc / I: mods 2 -> 4 (+2 -0)
- Fox / II: mods 1 -> 2 (+1 -0)
- T-Cross / I: mods 1 -> 3 (+2 -0)
- Sharan / II Restaylinq: mods 1 -> 3 (+2 -0)
- Sharan / I: mods 1 -> 3 (+2 -0)
- Sharan / I Restaylinq: mods 1 -> 3 (+2 -0)
- Sharan / II: mods 1 -> 4 (+3 -0)
- Sharan / I Restaylinq 2: mods 1 -> 3 (+2 -0)
- Taro / I: mods 3 -> 6 (+3 -0)
- Beetle / II Restaylinq (China Market/A5): mods 2 -> 6 (+4 -0)
- Beetle / I (A4): mods 2 -> 5 (+3 -0)
- Beetle / I Restaylinq (A4): mods 2 -> 5 (+3 -0)
- Beetle / II (A5): mods 2 -> 6 (+4 -0)
- ID.Era 9X / I: mods 1 -> 2 (+1 -0)
- Passat (North America) / II Restaylinq (China Market): mods 1 -> 2 (+1 -0)
- Passat (North America) / I: mods 1 -> 3 (+2 -0)
- Passat (North America) / II: mods 1 -> 3 (+2 -0)
- Golf Plus / II: mods 1 -> 3 (+2 -0)
- Golf Plus / Mk5: mods 1 -> 4 (+3 -0)
- şəkil URL-ləri media miqrasiyası ilə yerli açarlara keçirildi (20 nəsil)

## Sayt (DB) ilə JSON fərqi — B2 (sayt DB-dən oxuyur, backfill yalnız insert edir)

- Təsirlənən modellər (43): Amarok, Arteon, Beetle, Bora, Caddy, California, Caravelle, Eos, EuroVan, Fox, Golf, Golf GTD, Golf Plus, Golf Sportsvan, ID.3, ID.7, ID.Era 9X, Iltis, Jetta, Lupo, Magotan, Multivan, Passat, Passat (North America), Passat CC, Phaeton, Phideon, Polo, Santana, Scirocco, Sharan, Speedster, T-Cross, T-Roc, Taro, Tayron, Tharu, Tiguan, Touareg, Touran, Transporter, Vento, up!
- Yalnız JSON-da olan modellər (saytda nəsil yoxdur): Caddy (861), Speedster (9563)
- Yalnız JSON-da olan nəsillər: California / T6 2015 – 2019; Golf / Mk1 Restaylinq 3 1987 – 1993; Passat (North America) / II 2019 – 2022
- Yalnız DB-də olan nəsillər: Caravelle / T5 Restaylinq 2009 – 2015
- İl fərqi: —
- Modifikasiya: JSON-da olub saytda olmayan 394, saytda olub JSON-da olmayan 2

## B6 — heç bir nəslin örtmədiyi illər (model daxilində)

Çoxu real istehsal fasiləsidir; qrup (seriya) modellərində qrup profili boşluğu örtə bilər. Mənbə ilə canlı yoxlanmalıdır.

- Amarok (`24:1153`): 2021 (1 il)
- Caravelle (`24:571`): 2004–2014 (11 il)
- Fox (`24:2899`): 1994–2002 (9 il)
- Multivan (`24:669`): 2004–2018 (15 il)
- Quantum (`24:6248`): 1989–1997 (9 il)
- Santana (`24:878`): 1989–1994 (6 il)
- Scirocco (`24:808`): 1993–2007 (15 il)
- Transporter (`24:291`): 1971–1978 (8 il)

## Modellər

| Model | ID | Qrup | Bizim elan | Nəsil | İllər | B1 təkrar id |
|---|---|---|---|---|---|---|
| 181 | 6228 |  |  | 1 | 1969–1979 |  |
| Amarok | 1153 |  |  | 3 | 2010–2026 |  |
| Arteon | 3512 |  |  | 2 | 2017–2026 |  |
| Atlas | 3472 |  |  | 3 | 2017–2026 |  |
| Beetle | 293 |  |  | 4 | 1997–2019 |  |
| Bora | 285 |  |  | 6 | 1998–2026 |  |
| C-Trek | 6229 |  |  | 1 | 2016–2020 |  |
| California | 6230 |  |  | 5 | 2003–2026 |  |
| Caravelle | 571 |  |  | 3 | 1980–2020 |  |
| Corrado | 863 |  |  | 1 | 1988–1995 |  |
| Derby | 6231 |  |  | 2 | 1977–1984 |  |
| e-Bora | 4165 |  |  | 1 | 2018–2022 |  |
| e-Lavida | 4093 |  |  | 1 | 2018–2022 |  |
| Eos | 1357 |  |  | 2 | 2006–2015 |  |
| EuroVan | 6232 |  |  | 2 | 1992–2003 |  |
| Fox | 2899 |  |  | 4 | 1987–2011 |  |
| Gol | 6233 |  |  | 4 | 1980–2013 |  |
| Golf | 288 |  |  | 14 | 1974–2026 |  |
| Golf GTD | 5035 |  |  | 3 | 2008–2020 |  |
| Golf GTE | 5034 |  |  | 1 | 2012–2017 |  |
| Golf GTI | 3431 |  |  | 9 | 1976–2024 |  |
| Golf Plus | 1146 |  |  | 2 | 2004–2014 |  |
| Golf R | 3508 |  |  | 4 | 2009–2024 |  |
| Golf R32 | 8105 |  |  | 2 | 2002–2008 |  |
| Golf Sportsvan | 8183 |  |  | 2 | 2014–2020 |  |
| ID. Buzz | 6234 |  |  | 1 | 2022–2026 |  |
| ID.3 | 4241 |  |  | 2 | 2019–2026 |  |
| ID.4 | 4242 |  |  | 1 | 2020–2026 |  |
| ID.4 Crozz | 6235 |  |  | 1 | 2020–2026 |  |
| ID.4 X | 6236 |  |  | 1 | 2020–2026 |  |
| ID.5 | 4926 |  |  | 1 | 2021–2026 |  |
| ID.6 | 4243 |  |  | DATA YOXDUR |  |  |
| ID.6 Crozz | 6237 |  |  | 1 | 2021–2026 |  |
| ID.6 X | 6238 |  |  | 1 | 2021–2026 |  |
| ID.7 | 4927 |  |  | 1 | 2023–2026 |  |
| ID.Era 9X | 9331 |  |  | 1 | 2026–2026 |  |
| ID.UNYX | 8257 |  |  | 1 | 2024–2026 |  |
| Iltis | 6239 |  |  | 1 | 1978–1988 |  |
| Jetta | 418 |  |  | 15 | 1978–2026 |  |
| K70 | 6240 |  |  | 1 | 1970–1974 |  |
| Kaefer | 6241 |  |  | 6 | 1938–1985 |  |
| Karmann-Ghia | 6242 |  |  | 2 | 1955–1974 |  |
| Lamando | 8106 |  |  | 3 | 2014–2026 |  |
| Lavida | 6243 |  |  | 4 | 2008–2026 |  |
| Lupo | 1445 |  |  | 1 | 1998–2005 |  |
| Lupo GTI | 6244 |  |  | 1 | 2000–2005 |  |
| Magotan | 6245 |  |  | 3 | 2016–2026 |  |
| Multivan | 669 |  |  | 4 | 1984–2026 |  |
| Parati | 777 |  |  | 1 | 2005–2012 |  |
| Passat | 289 |  |  | 12 | 1973–2026 |  |
| Passat (North America) | 6246 |  |  | 6 | 2011–2026 | 45 |
| Passat CC | 799 |  |  | 3 | 2012–2026 |  |
| Passat R36 | 3368 |  |  | 1 | 2005–2010 |  |
| Phaeton | 292 |  |  | 3 | 2002–2016 |  |
| Phideon | 8107 |  |  | 2 | 2016–2023 |  |
| Pointer | 358 |  |  | 1 | 2003–2006 |  |
| Polo | 286 |  |  | 12 | 1975–2026 |  |
| Polo GTI | 8184 |  |  | 5 | 2005–2026 |  |
| Polo R WRC | 6247 |  |  | 1 | 2013–2016 |  |
| Quantum | 6248 |  |  | 2 | 1985–2003 |  |
| Rabbit | 3595 |  |  | 1 | 2005–2009 |  |
| Routan | 6249 |  |  | 1 | 2008–2012 |  |
| Sagitar | 8108 |  |  | 2 | 2019–2026 |  |
| Santana | 878 |  |  | 5 | 1981–2022 |  |
| Saveiro | 1125 |  |  | 8 | 1982–2022 |  |
| Scirocco | 808 |  |  | 4 | 1974–2017 |  |
| Scirocco R | 8109 |  |  | 2 | 2009–2017 |  |
| Sharan | 666 |  |  | 5 | 1995–2022 |  |
| SpaceFox | 8110 |  |  | 1 | 2006–2018 |  |
| Speedster | 9563 |  |  | 1 | 1960–1970 |  |
| T-Cross | 6250 |  |  | 2 | 2018–2026 |  |
| T-Roc | 6251 |  |  | 1 | 2017–2021 |  |
| T-Roc R | 6252 |  |  | 2 | 2019–2026 |  |
| Taigo | 6253 |  |  | 1 | 2021–2026 |  |
| Talagon | 5063 |  |  | 1 | 2021–2026 |  |
| Taos | 4077 |  |  | 1 | 2020–2024 |  |
| Taro | 6254 |  |  | 1 | 1989–1997 |  |
| Tavendor | 6255 |  |  | 1 | 2022–2026 |  |
| Tayron | 4395 |  |  | 3 | 2018–2026 |  |
| Teramont | 4928 |  |  | 2 | 2021–2026 |  |
| Tharu | 6256 |  |  | 1 | 2018–2023 |  |
| Tiguan | 741 |  |  | 7 | 2007–2026 |  |
| Touareg | 290 |  |  | 6 | 2002–2026 |  |
| Touran | 821 |  |  | 4 | 2003–2026 |  |
| Transporter | 291 |  |  | 11 | 1950–2026 |  |
| Type 1 | 6257 |  |  | 1 | 1938–2003 |  |
| Type 166 | 6258 |  |  | 1 | 1942–1944 |  |
| Type 2 | 6259 |  |  | 2 | 1950–1979 |  |
| Type 3 | 6260 |  |  | 1 | 1961–1973 |  |
| Type 4 | 6261 |  |  | 2 | 1968–1975 |  |
| up! | 6264 |  |  | 2 | 2012–2021 |  |
| Vento | 533 |  |  | 1 | 1991–1998 |  |
| Viloran | 6262 |  |  | 2 | 2019–2026 |  |
| XL1 | 6263 |  |  | 1 | 2013–2015 |  |

## Model × nəsil detalları

### 181 (id 6228)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1969 – 1979 | 1969–1979 | Kabriolet | Benzin | Arxa | Mexaniki (MT) | 1500/44 | 1 |

### Amarok (id 1153)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (2H) | 32 | 2010 – 2016 | 2010–2016 | Pikap, ikiqat kabin, Pikap, tək kabin | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 1968/122, 1968/180, 1984/160 | 5 |
| I Restaylinq | 44 | 2016 – 2020 | 2016–2020 | Pikap, ikiqat kabin | Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 1968/140, 1968/180 | 2 |
| II | 45 | 2022 – i.z. | 2022–2026 | Pikap, ikiqat kabin | Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 1996/170, 1996/205 | 2 |

### Arteon (id 3512)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2017 – 2020 | 2017–2020 | Liftbek | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1498/150, 1968/150 | 3 |
| I Restaylinq | 44 | 2020 – i.z. | 2020–2026 | Liftbek, Universal, 5 qapı | Benzin, Dizel, Hibrid | Tam, Ön | Avtomat (Robot) | 1395/218, 1968/150, 1984/280 | 6 |

### Atlas (id 3472)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2017 – 2020 | 2017–2020 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1984/238 | 1 |
| I Restaylinq | 44 | 2020 – i.z. | 2020–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1984/235 | 1 |
| I Restaylinq 2 | 241 | 2023 – i.z. | 2023–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1984/273 | 1 |

### Beetle (id 293)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (A4) | 32 | 1997 – 2005 | 1997–2005 | Hetçbek, 3 qapı, Kabriolet | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1390/75, 1896/101, 1896/90 | 5 |
| I Restaylinq (A4) | 44 | 2005 – 2010 | 2005–2010 | Hetçbek, 3 qapı, Kabriolet | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1390/75, 1896/101, 1896/105 | 5 |
| II (A5) | 45 | 2011 – 2019 | 2011–2019 | Hetçbek, 3 qapı, Kabriolet | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1197/105, 1598/105 | 6 |
| II Restaylinq (China Market/A5) | 46 | 2016 – 2019 | 2016–2019 | Hetçbek, 3 qapı, Kabriolet | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1197/105, 1598/110 | 6 |

### Bora (id 285)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (A4) | 32 | 1998 – 2005 | 1998–2005 | Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1390/75, 1595/100, 1896/101, 1896/68, 1896/90 | 6 |
| II (China Market) | 45 | 2006 – 2012 | 2006–2012 | Sedan | Benzin | Ön | Mexaniki (MT) | 1390/131 | 1 |
| II Restaylinq (China Market) | 10750 | 2012 – 2015 | 2012–2015 | Sedan | Benzin | Ön | Mexaniki (MT) | 1390/131 | 1 |
| III | 17 | 2015 – 2018 | 2015–2018 | Sedan | Benzin | Ön | Mexaniki (MT) | 1395/131 | 1 |
| IV | 18 | 2018 – 2022 | 2018–2022 | Sedan | Benzin | Ön | Avtomat (Robot) | 1395/150 | 1 |
| IV Restaylinq (China Market) | 10747 | 2022 – i.z. | 2022–2026 | Sedan | Benzin | Ön | Mexaniki (MT) | 1197/116 | 1 |

### C-Trek (id 6229)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2016 – 2020 | 2016–2020 | Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1395/131 | 1 |

### Caddy (id 861)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1979 – 1995 | 1979–1995 | Pikap, tək kabin | Benzin, Dizel | Ön | Mexaniki (MT) | 1457/70, 1588/54 | 2 |
| II (9U7, 9KV, 9K9A) | 45 | 1995 – 2004 | 1995–2004 | Furqon, Kompakt-Van, Pikap, tək kabin | Benzin, Dizel | Ön | Mexaniki (MT) | 1390/60, 1391/60, 1716/57, 1896/64 | 6 |
| III (2K) | 17 | 2004 – 2010 | 2004–2010 | Furqon, Kompakt-Van | Benzin, Dizel, Qaz | Ön | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 1197/105, 1390/75, 1896/105, 1896/75, 1984/109 | 8 |
| III Restaylinq (2K) | 281 | 2010 – 2015 | 2010–2015 | Furqon, Kompakt-Van | Benzin, Dizel, Qaz | Ön | Avtomat (Robot), Mexaniki (MT) | 1197/86, 1598/102, 1598/75, 1984/109 | 8 |
| IV (2K, 2KJ) | 18 | 2015 – 2020 | 2015–2020 | Furqon, Kompakt-Van | Benzin, Dizel, Qaz | Ön | Avtomat (Robot), Mexaniki (MT) | 1395/110, 1598/102, 1598/75, 999/102 | 8 |
| V | 19 | 2020 – i.z. | 2020–2026 | Furqon, Kompakt-Van | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1498/114, 1968/122, 1968/75 | 6 |

### California (id 6230)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| T5 | 995 | 2003 – 2015 | 2003–2015 | Minivan | Dizel | Ön | Avtomat (AT) | 2460/174 | 1 |
| T5 Restaylinq | 996 | 2003 – 2015 | 2003–2015 | Minivan | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1896/105, 1968/140, 1984/150 | 3 |
| T6 | 997 | 2015 – 2019 | 2015–2019 | Minivan | Benzin, Dizel | Ön | Mexaniki (MT) | 1968/84, 1984/150 | 2 |
| T6.1 (Рестайлинг) | 10705 | 2019 – i.z. | 2019–2026 | Minivan | Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1968/110, 1968/150 | 2 |
| T7 | 1973 | 2024 – i.z. | 2024–2026 | Minivan | Benzin, Dizel | Ön | Avtomat (Robot) | 1968/150, 1984/204 | 2 |

### Caravelle (id 571)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| T3 | 992 | 1980 – 1991 | 1980–1991 | Minivan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 1584/50, 1588/50, 1715/57 | 3 |
| T4 | 994 | 1991 – 2003 | 1991–2003 | Minivan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1896/60, 1968/84, 2370/78 | 3 |
| T6 | 997 | 2015 – 2020 | 2015–2020 | Minivan | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1968/140, 1968/84, 1984/150 | 3 |

### Corrado (id 863)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1988 – 1995 | 1988–1995 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1781/136 | 1 |

### Derby (id 6231)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1977 – 1981 | 1977–1981 | Kupe | Benzin | Ön | Mexaniki (MT) | 895/40 | 1 |
| II | 45 | 1981 – 1984 | 1981–1984 | Kupe | Benzin | Ön | Mexaniki (MT) | 1000/40 | 1 |

### e-Bora (id 4165)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2018 – 2022 | 2018–2022 | Sedan | Elektro | Ön | Avtomat (Reduktor) | -/134 | 1 |

### e-Lavida (id 4093)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| III | 17 | 2018 – 2022 | 2018–2022 | Sedan | Elektro | Ön | Avtomat (Reduktor) | -/136 | 1 |

### Eos (id 1357)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2006 – 2011 | 2006–2011 | Kabriolet | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1390/122, 1968/140 | 3 |
| I Restaylinq | 44 | 2010 – 2015 | 2010–2015 | Kabriolet | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1390/122, 1968/140 | 3 |

### EuroVan (id 6232)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| T4 | 994 | 1992 – 1997 | 1992–1997 | Minivan | Benzin, Dizel | Ön | Mexaniki (MT) | 2446/77, 2461/109 | 2 |
| T4 Restaylinq | 5824 | 1997 – 2003 | 1997–2003 | Minivan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 2461/88, 2792/140 | 2 |

### Fox (id 2899)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1987 – 1991 | 1987–1991 | Hetçbek, 3 qapı, Kupe, Sedan | Benzin | Ön | Mexaniki (MT) | 1781/81 | 3 |
| I Restaylinq | 44 | 1991 – 1993 | 1991–1993 | Sedan | Benzin | Ön | Mexaniki (MT) | 1781/81 | 1 |
| II | 45 | 2003 – 2009 | 2003–2009 | Hetçbek, 3 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 1422/70, 999/72 | 2 |
| II Restaylinq | 46 | 2009 – 2011 | 2009–2011 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1598/101, 999/72 | 2 |

### Gol (id 6233)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1980 – 1994 | 1980–1994 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1285/41 | 1 |
| II | 45 | 1994 – 1999 | 1994–1999 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 999/76 | 1 |
| II Restaylinq | 46 | 1999 – 2013 | 1999–2013 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 999/76 | 2 |
| III | 17 | 2008 – 2012 | 2008–2012 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 999/72 | 1 |

### Golf (id 288)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| Mk1 | 266 | 1974 – 1983 | 1974–1983 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kabriolet | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1093/50, 1289/54, 1500/50 | 7 |
| Mk1 Restaylinq | 963 | 1978 – 1987 | 1978–1987 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kabriolet | Benzin, Dizel | Ön | Mexaniki (MT) | 1093/50, 1457/70, 1471/50 | 5 |
| Mk1 Restaylinq 2 | 964 | 1980 – 1983 | 1980–1983 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1093/50, 1471/50, 1588/54 | 6 |
| Mk2 | 267 | 1983 – 1992 | 1983–1992 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1000/45, 1043/45, 1588/54 | 6 |
| Mk1 Restaylinq 3 | 10754 | 1987 – 1993 | 1987–1993 | Kabriolet | Benzin | Ön | Mexaniki (MT) | 1595/72 | 1 |
| Mk2 Restaylinq | 966 | 1987 – 1992 | 1987–1992 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Offroader / SUV, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (AT), Mexaniki (MT) | 1272/55, 1588/54, 1588/70, 1781/90 | 7 |
| Mk3 | 268 | 1991 – 2000 | 1991–2000 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kabriolet, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1390/55, 1595/101, 1896/110, 1896/64, 1896/90 | 11 |
| Mk4 | 269 | 1997 – 2006 | 1997–2006 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kabriolet, Universal, 5 qapı | Benzin, Dizel, Qaz | Ön | Avtomat (AT), Mexaniki (MT) | 1390/75, 1595/100, 1896/68, 1896/90, 1984/102 | 12 |
| Mk5 | 271 | 2003 – 2009 | 2003–2009 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Universal, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 1390/75, 1390/80, 1896/105, 1896/90, 1898/105 | 10 |
| Mk6 | 273 | 2008 – 2013 | 2008–2013 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kabriolet, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1197/105, 1197/85, 1197/86, 1598/105, 1598/90, 1968/140 | 12 |
| Mk7 | 275 | 2012 – 2017 | 2012–2017 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Universal, 5 qapı | Benzin, Dizel, Elektro, Qaz | Ön | Avtomat (Reduktor), Avtomat (Robot), Mexaniki (MT) | -/114, 1395/110, 1598/105, 999/115 | 14 |
| Mk7 Restaylinq | 972 | 2016 – 2020 | 2016–2020 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Universal, 5 qapı | Benzin, Dizel, Elektro, Hibrid, Qaz | Ön | Avtomat (Reduktor), Avtomat (Robot), Mexaniki (MT) | -/136, 1395/110, 1395/204, 1498/130, 1598/115, 999/110, 999/115, 999/85 | 15 |
| Mk8 | 973 | 2019 – 2024 | 2019–2024 | Hetçbek, 5 qapı, Universal, 5 qapı | Benzin, Dizel, Hibrid, Qaz | Ön | Avtomat (Robot), Mexaniki (MT) | 1395/204, 1498/130, 1968/115, 999/110, 999/90 | 9 |
| VIII Restaylinq | 25 | 2024 – i.z. | 2024–2026 | Hetçbek, 5 qapı, Universal, 5 qapı | Benzin, Dizel, Hibrid | Ön | Avtomat (Robot), Mexaniki (MT) | 1498/116, 1498/204, 1968/116, 1968/150 | 7 |

### Golf GTD (id 5035)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2008 – 2013 | 2008–2013 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Dizel | Ön | Avtomat (Robot) | 1968/170 | 2 |
| II | 45 | 2012 – 2017 | 2012–2017 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Universal, 5 qapı | Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1968/184 | 6 |
| II Restaylinq | 46 | 2016 – 2020 | 2016–2020 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Universal, 5 qapı | Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1968/184 | 5 |

### Golf GTE (id 5034)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2012 – 2017 | 2012–2017 | Hetçbek, 5 qapı | Plug-in Hibrid | Ön | Avtomat (Robot) | 1395/148 | 1 |

### Golf GTI (id 3431)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1976 – 1983 | 1976–1983 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1588/110, 1595/110 | 2 |
| II | 45 | 1983 – 1991 | 1983–1991 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1781/105 | 2 |
| III | 17 | 1992 – 1997 | 1992–1997 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1984/115, 1984/150 | 2 |
| IV | 18 | 1998 – 2005 | 1998–2005 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1781/150 | 2 |
| V | 19 | 2004 – 2008 | 2004–2008 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1984/200 | 2 |
| VI | 20 | 2008 – 2013 | 2008–2013 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kabriolet | Benzin | Ön | Mexaniki (MT) | 1984/200, 1984/210 | 3 |
| VII | 22 | 2013 – 2017 | 2013–2017 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1984/220 | 2 |
| VII Restaylinq | 23 | 2017 – 2020 | 2017–2020 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1984/220, 1984/230 | 2 |
| VIII | 24 | 2020 – 2024 | 2020–2024 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1984/245 | 1 |

### Golf Plus (id 1146)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| Mk5 | 271 | 2004 – 2009 | 2004–2009 | Hetçbek, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 1390/75, 1896/105, 1896/90 | 4 |
| II | 45 | 2009 – 2014 | 2009–2014 | Hetçbek, 5 qapı | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1197/86, 1598/105, 1598/90 | 3 |

### Golf R (id 3508)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| VI | 20 | 2009 – 2013 | 2009–2013 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Kabriolet | Benzin | Tam, Ön | Avtomat (Robot), Mexaniki (MT) | 1984/256, 1984/265 | 3 |
| VII | 22 | 2013 – 2017 | 2013–2017 | Universal, 5 qapı | Benzin | Tam | Avtomat (Robot) | 1984/300 | 1 |
| VII Restaylinq | 23 | 2017 – 2020 | 2017–2020 | Universal, 5 qapı | Benzin | Tam | Avtomat (Robot) | 1984/300 | 1 |
| VIII | 24 | 2020 – 2024 | 2020–2024 | Universal, 5 qapı | Benzin | Tam | Avtomat (Robot) | 1984/320 | 1 |

### Golf R32 (id 8105)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| IV | 18 | 2002 – 2005 | 2002–2005 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Tam | Mexaniki (MT) | 3189/241 | 2 |
| V | 19 | 2005 – 2008 | 2005–2008 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Tam | Mexaniki (MT) | 3189/250 | 2 |

### Golf Sportsvan (id 8183)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2014 – 2017 | 2014–2017 | Kompakt-Van | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1598/110, 999/115 | 3 |
| I Restaylinq | 44 | 2017 – 2020 | 2017–2020 | Kompakt-Van | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1598/115, 999/85 | 3 |

### ID. Buzz (id 6234)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2022 – i.z. | 2022–2026 | Minivan | Elektro | Arxa | Avtomat (Reduktor) | -/204 | 1 |

### ID.3 (id 4241)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2019 – i.z. | 2019–2026 | Hetçbek, 5 qapı | Elektro | Arxa | Avtomat (Reduktor) | -/204 | 1 |
| I Restaylinq | 44 | 2023 – i.z. | 2023–2026 | Hetçbek, 5 qapı | Elektro | Arxa | Avtomat (Reduktor) | -/204 | 2 |

### ID.4 (id 4242)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2020 – i.z. | 2020–2026 | Offroader / SUV, 5 qapı | Elektro | Arxa | Avtomat (Reduktor) | -/168 | 1 |

### ID.4 Crozz (id 6235)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2020 – 2026 | 2020–2026 | Offroader / SUV, 5 qapı | Elektro | Arxa, Tam | Avtomat (Reduktor) | -/170, -/204, -/313 | 3 |

### ID.4 X (id 6236)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2020 – 2026 | 2020–2026 | Offroader / SUV, 5 qapı | Elektro | Arxa, Tam | Avtomat (Reduktor) | -/170, -/204, -/313 | 4 |

### ID.5 (id 4926)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2021 – 2026 | 2021–2026 | SUV Kupe | Elektro | Arxa, Tam | Avtomat (Reduktor) | -/171, -/201, -/220 | 3 |

### ID.6 Crozz (id 6237)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2021 – 2026 | 2021–2026 | Offroader / SUV, 5 qapı | Elektro | Arxa, Tam | Avtomat (Reduktor) | -/180, -/204, -/313 | 3 |

### ID.6 X (id 6238)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2021 – 2026 | 2021–2026 | Offroader / SUV, 5 qapı | Elektro | Arxa, Tam | Avtomat (Reduktor) | -/180, -/204, -/313 | 3 |

### ID.7 (id 4927)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2023 – i.z. | 2023–2026 | Liftbek, Universal, 5 qapı | Elektro | Arxa, Tam | Avtomat (Reduktor) | -/204, -/286 | 3 |

### ID.Era 9X (id 9331)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2026 – i.z. | 2026–2026 | Offroader / SUV, 5 qapı | Plug-in Hibrid | Arxa | Avtomat (Reduktor) | 1498/299 | 2 |

### ID.UNYX (id 8257)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2024 – i.z. | 2024–2026 | Offroader / SUV, 5 qapı | Elektro | Arxa | Avtomat (Reduktor) | -/231 | 1 |

### Iltis (id 6239)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1978 – 1988 | 1978–1988 | Offroader / SUV, açıq | Benzin, Dizel | Tam | Mexaniki (MT) | 1600/70, 1714/75 | 2 |

### Jetta (id 418)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| Mk1 (Typ 16) | 266 | 1978 – 1984 | 1978–1984 | Kupe, Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1093/50, 1100/50, 1500/50, 1588/54, 1600/54 | 5 |
| Mk2 (Typ 16E) | 267 | 1984 – 1992 | 1984–1992 | Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1272/54, 1600/54 | 3 |
| Mk2 Restaylinq (16E) | 966 | 1987 – 1989 | 1987–1989 | Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1272/54, 1588/54 | 3 |
| Mk2 Restaylinq 2 (16E) | 10690 | 1989 – 1992 | 1989–1992 | Kupe, Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1272/54, 1588/54, 1781/100 | 6 |
| Mk3 | 268 | 1992 – 1998 | 1992–1998 | Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1598/75, 1896/64, 1896/75 | 3 |
| Mk4 | 269 | 1998 – 2005 | 1998–2005 | Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1390/75, 1781/150, 1896/150, 1896/68, 1896/90 | 5 |
| Mk4 Restaylinq | 270 | 2002 – 2005 | 2002–2005 | Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1896/90, 1984/115 | 3 |
| Mk5 | 271 | 2005 – 2011 | 2005–2011 | Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1390/122, 1598/105, 1968/140, 1984/200 | 6 |
| Mk6 | 273 | 2010 – 2015 | 2010–2015 | Sedan, Universal, 5 qapı | Benzin, Dizel, Hibrid | Ön | Avtomat (Robot), Mexaniki (MT) | 1197/105, 1395/150, 1598/105, 1968/140, 2480/170 | 7 |
| II (China Market) | 45 | 2013 – 2016 | 2013–2016 | Sedan | Benzin | Ön | Mexaniki (MT) | 1395/90 | 1 |
| Mk6 Restaylinq | 274 | 2014 – 2019 | 2014–2019 | Sedan | Benzin, Dizel, Hibrid | Ön | Avtomat (Robot), Mexaniki (MT) | 1197/105, 1395/150, 1598/110 | 4 |
| II Restaylinq (China Market/A5) | 46 | 2016 – 2019 | 2016–2019 | Sedan | Benzin | Ön | Mexaniki (MT) | 1395/90 | 1 |
| Mk7 | 275 | 2018 – 2021 | 2018–2021 | Sedan | Benzin | Ön | Mexaniki (MT) | 1395/150 | 1 |
| VII Restaylinq | 23 | 2021 – i.z. | 2021–2026 | Sedan | Benzin | Ön | Avtomat (AT) | 1400/147 | 1 |
| VII Restaylinq 2 | 894 | 2024 – i.z. | 2024–2026 | Sedan | Benzin | Ön | Avtomat (AT) | 1498/158 | 1 |

### K70 (id 6240)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1970 – 1974 | 1970–1974 | Sedan | Benzin | Ön | Mexaniki (MT) | 1605/75 | 1 |

### Kaefer (id 6241)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1938 – 1946 | 1938–1946 | Hetçbek, 3 qapı, Kabriolet | Benzin | Arxa | Mexaniki (MT) | 1131/25 | 2 |
| I Restaylinq | 44 | 1946 – 1954 | 1946–1954 | Hetçbek, 3 qapı, Kabriolet | Benzin | Arxa | Mexaniki (MT) | 1131/25 | 2 |
| I Restaylinq 2 | 241 | 1954 – 1960 | 1954–1960 | Hetçbek, 3 qapı, Kabriolet | Benzin | Arxa | Mexaniki (MT) | 1192/30 | 2 |
| I Restaylinq 3 | 292 | 1960 – 1967 | 1960–1967 | Hetçbek, 3 qapı, Kabriolet | Benzin | Arxa | Mexaniki (MT) | 1192/30 | 2 |
| I Restaylinq 4 | 7142 | 1967 – 1975 | 1967–1975 | Hetçbek, 3 qapı, Kabriolet | Benzin | Arxa | Mexaniki (MT) | 1192/34, 1584/50 | 2 |
| I Restaylinq 5 | 8961 | 1973 – 1985 | 1973–1985 | Hetçbek, 3 qapı | Benzin | Arxa | Mexaniki (MT) | 1192/34 | 1 |

### Karmann-Ghia (id 6242)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (Type 14) | 32 | 1955 – 1974 | 1955–1974 | Kabriolet, Kupe | Benzin | Arxa | Mexaniki (MT) | 1192/30 | 2 |
| II (Type 34) | 45 | 1961 – 1969 | 1961–1969 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1493/45 | 1 |

### Lamando (id 8106)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2014 – 2018 | 2014–2018 | Sedan | Benzin | Ön | Mexaniki (MT) | 1395/131 | 1 |
| I Restaylinq | 44 | 2018 – i.z. | 2018–2026 | Sedan | Benzin | Ön | Avtomat (Robot) | 1395/131 | 1 |
| II | 45 | 2022 – i.z. | 2022–2026 | Liftbek | Benzin | Ön | Avtomat (Robot) | 1395/150 | 1 |

### Lavida (id 6243)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2008 – 2012 | 2008–2012 | Sedan | Benzin | Ön | Mexaniki (MT) | 1390/129 | 1 |
| II | 45 | 2012 – 2018 | 2012–2018 | Sedan | Benzin | Ön | Avtomat (Robot) | 1197/110 | 1 |
| III | 17 | 2018 – 2022 | 2018–2022 | Sedan, Universal, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1197/116, 1395/150 | 2 |
| III Restaylinq | 281 | 2022 – i.z. | 2022–2026 | Sedan | Benzin | Ön | Avtomat (Robot) | 1197/116 | 1 |

### Lupo (id 1445)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (A4) | 32 | 1998 – 2005 | 1998–2005 | Hetçbek, 3 qapı | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1191/61, 999/50 | 2 |

### Lupo GTI (id 6244)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2000 – 2005 | 2000–2005 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1598/125 | 1 |

### Magotan (id 6245)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| B8 | 983 | 2016 – 2019 | 2016–2019 | Sedan | Benzin | Ön | Avtomat (Robot) | 1395/150 | 1 |
| II Restaylinq | 46 | 2019 – i.z. | 2019–2026 | Sedan | Benzin, Plug-in Hibrid | Ön | Avtomat (Robot) | 1395/148, 1395/218 | 2 |
| B9 | 9967 | 2024 – i.z. | 2024–2026 | Sedan | Benzin | Ön | Avtomat (Robot) | 1498/160 | 1 |

### Multivan (id 669)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| T3 | 992 | 1984 – 1992 | 1984–1992 | Minivan | Benzin, Dizel | Arxa | Mexaniki (MT) | 1588/50, 1913/78 | 2 |
| T4 | 994 | 1992 – 2003 | 1992–2003 | Minivan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1896/68, 1968/84, 2461/102 | 3 |
| T6 Restaylinq | 998 | 2019 – i.z. | 2019–2026 | Minivan | Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1968/110, 1968/150 | 2 |
| T7 | 1973 | 2021 – i.z. | 2021–2026 | Minivan | Benzin, Dizel, Plug-in Hibrid | Ön | Avtomat (Robot) | 1395/218, 1498/136, 1968/150 | 3 |

### Parati (id 777)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| III | 17 | 2005 – 2012 | 2005–2012 | Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1390/80 | 1 |

### Passat (id 289)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| B1 | 974 | 1973 – 1981 | 1973–1981 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Universal, 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 1272/55, 1297/55, 1500/50 | 6 |
| B1 Restaylinq | 975 | 1977 – 1981 | 1977–1981 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Universal, 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 1272/55, 1297/55, 1500/50 | 6 |
| B2 | 976 | 1980 – 1988 | 1980–1988 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 1272/55, 1588/54, 1588/69, 1600/54, 1600/70 | 8 |
| B3 | 977 | 1988 – 1997 | 1988–1997 | Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 1588/80, 1595/72 | 4 |
| B4 | 978 | 1993 – 1997 | 1993–1997 | Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1595/101, 1896/110, 1896/75, 1896/90 | 6 |
| B5 | 979 | 1996 – 2001 | 1996–2001 | Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1595/101, 1896/90 | 6 |
| B5 Restaylinq | 980 | 2000 – 2005 | 2000–2005 | Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1595/102, 1896/101 | 6 |
| B6 | 981 | 2005 – 2010 | 2005–2010 | Sedan, Universal, 5 qapı | Benzin, Dizel, Qaz | Ön | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 1390/122, 1390/150, 1598/105, 1968/120, 1968/122, 1968/140 | 12 |
| B7 | 982 | 2011 – 2015 | 2011–2015 | Sedan, Universal, 5 qapı | Benzin, Dizel, Qaz | Ön | Avtomat (Robot), Mexaniki (MT) | 1390/122, 1390/150, 1598/105, 1968/140 | 10 |
| B8 | 983 | 2014 – 2020 | 2014–2020 | Sedan, Universal, 5 qapı | Benzin, Dizel, Plug-in Hibrid | Ön | Avtomat (Robot), Mexaniki (MT) | 1395/125, 1395/148, 1395/154, 1598/120 | 8 |
| B8 Restaylinq | 984 | 2019 – i.z. | 2019–2026 | Sedan, Universal, 5 qapı | Benzin, Dizel, Hibrid, Plug-in Hibrid | Ön | Avtomat (Robot), Mexaniki (MT) | 1395/150, 1395/154, 1395/218, 1498/150, 1598/120 | 8 |
| IX | 213 | 2023 – i.z. | 2023–2026 | Universal, 5 qapı | Benzin, Dizel, Hibrid | Ön | Avtomat (Robot) | 1498/150, 1498/204, 1598/122 | 3 |

### Passat (North America) (id 6246)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2011 – 2015 | 2011–2015 | Sedan | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1798/170, 1968/140 | 3 |
| I Restaylinq | 44 | 2015 – 2019 | 2015–2019 | Sedan | Benzin | Ön | Avtomat (AT) | 1798/170 | 1 |
| II (China Market) | 45 | 2018 – 2022 | 2018–2022 | Sedan | Benzin, Hibrid | Ön | Avtomat (AT), Avtomat (Robot) | 1395/150, 1395/211, 1984/174 | 3 |
| II | 45 | 2019 – 2022 | 2019–2022 | Sedan | Benzin, Hibrid | Ön | Avtomat (AT), Avtomat (Robot) | 1395/150, 1395/211, 1984/174 | 3 |
| II Restaylinq (China Market) | 46 | 2022 – i.z. | 2022–2026 | Sedan | Benzin, Hibrid | Ön | Avtomat (Robot) | 1395/150, 1395/211 | 2 |
| Pro I | 10046 | 2024 – i.z. | 2024–2026 | Sedan | Benzin | Ön | Avtomat (Robot) | 1984/220 | 1 |

### Passat CC (id 799)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I Restaylinq | 44 | 2012 – 2017 | 2012–2017 | Sedan | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1395/150, 1968/140, 1968/150 | 3 |
| II | 45 | 2018 – 2020 | 2018–2020 | Liftbek | Benzin | Ön | Avtomat (Robot) | 1984/186 | 1 |
| II Restaylinq | 46 | 2020 – i.z. | 2020–2026 | Liftbek, Universal, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1984/186 | 2 |

### Passat R36 (id 3368)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| B6 | 981 | 2005 – 2010 | 2005–2010 | Sedan, Universal, 5 qapı | Benzin | Tam | Avtomat (Robot) | 3600/300 | 2 |

### Phaeton (id 292)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2002 – 2010 | 2002–2010 | Sedan | Benzin, Dizel | Tam, Ön | Avtomat (AT), Mexaniki (MT) | 2967/225, 3189/241 | 2 |
| I Restaylinq | 44 | 2010 – 2016 | 2010–2016 | Sedan | Benzin, Dizel | Tam | Avtomat (AT) | 2967/240, 3189/241 | 2 |
| I Restaylinq 2 | 241 | 2010 – 2016 | 2010–2016 | Sedan | Benzin, Dizel | Tam | Avtomat (AT) | 2967/233, 4172/335 | 2 |

### Phideon (id 8107)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2016 – 2020 | 2016–2020 | Sedan | Benzin, Hibrid | Ön | Avtomat (AT), Avtomat (Robot) | 1984/224, 1984/245 | 2 |
| I Restaylinq | 44 | 2020 – 2023 | 2020–2023 | Sedan | Benzin | Ön | Avtomat (Robot) | 1984/224 | 1 |

### Pointer (id 358)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2003 – 2006 | 2003–2006 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 999/67 | 2 |

### Polo (id 286)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1975 – 1988 | 1975–1988 | Hetçbek, 3 qapı, Sedan | Benzin, Dizel | Ön | Mexaniki (MT) | 1000/40, 1300/45, 895/40 | 3 |
| II | 45 | 1981 – 1994 | 1981–1994 | Hetçbek, 3 qapı, Kupe, Sedan, Universal, 3 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 1000/40, 1043/45, 1300/45, 895/39 | 7 |
| II Restaylinq | 46 | 1990 – 1994 | 1990–1994 | Hetçbek, 3 qapı, Universal, 3 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 1043/45, 1398/48 | 4 |
| III | 17 | 1994 – 2002 | 1994–2002 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 1043/45, 1390/54, 1716/57, 1716/60, 999/50 | 8 |
| III Restaylinq | 281 | 1999 – 2001 | 1999–2001 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 1422/75, 999/50 | 4 |
| IV | 18 | 2001 – 2009 | 2001–2009 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Sedan | Benzin, Dizel | Ön | Mexaniki (MT) | 1198/54, 1390/75, 1422/75, 1896/64 | 6 |
| IV Restaylinq | 232 | 2005 – 2009 | 2005–2009 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1198/55, 1390/75, 1422/70, 1422/80, 1896/64 | 8 |
| V | 19 | 2009 – 2015 | 2009–2015 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Sedan | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1198/60, 1199/75, 1598/75, 1598/85 | 6 |
| V Restaylinq | 234 | 2014 – 2020 | 2014–2020 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Sedan | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1395/125, 1422/75, 1422/90, 999/60 | 7 |
| VI | 20 | 2017 – 2022 | 2017–2022 | Hetçbek, 5 qapı, Liftbek | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1395/125, 1598/80, 1598/95, 999/65 | 4 |
| Plus (China Market) | 10716 | 2019 – i.z. | 2019–2026 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1498/113 | 1 |
| Mk 6 Restaylinq | 958 | 2021 – i.z. | 2021–2026 | Hetçbek, 5 qapı, Liftbek | Benzin, Qaz | Ön | Mexaniki (MT) | 999/112, 999/80, 999/90 | 3 |

### Polo GTI (id 8184)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| IV | 18 | 2005 – 2009 | 2005–2009 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1781/150 | 2 |
| V | 19 | 2009 – 2014 | 2009–2014 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1390/180 | 2 |
| V Restaylinq | 234 | 2014 – 2017 | 2014–2017 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1798/192 | 2 |
| VI | 20 | 2017 – 2021 | 2017–2021 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1984/200 | 1 |
| VI Restaylinq | 21 | 2021 – i.z. | 2021–2026 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1984/207 | 1 |

### Polo R WRC (id 6247)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2013 – 2016 | 2013–2016 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1984/220 | 1 |

### Quantum (id 6248)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1985 – 1988 | 1985–1988 | Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1781/90 | 2 |
| II | 45 | 1998 – 2003 | 1998–2003 | Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1781/90 | 1 |

### Rabbit (id 3595)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| II | 45 | 2005 – 2009 | 2005–2009 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 2480/170 | 2 |

### Routan (id 6249)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2008 – 2012 | 2008–2012 | Minivan | Benzin | Ön | Avtomat (AT) | 3600/283 | 1 |

### Sagitar (id 8108)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| III | 17 | 2019 – 2021 | 2019–2021 | Sedan | Benzin | Ön | Mexaniki (MT) | 1197/116 | 1 |
| III Restaylinq | 281 | 2021 – i.z. | 2021–2026 | Sedan | Benzin | Ön | Mexaniki (MT) | 1197/116 | 1 |

### Santana (id 878)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1981 – 1988 | 1981–1988 | Sedan | Benzin, Dizel | Ön | Mexaniki (MT) | 1289/60, 1600/54 | 2 |
| II (9U7, 9KV, 9K9A) | 45 | 1995 – 2004 | 1995–2004 | Sedan | Benzin | Ön | Mexaniki (MT) | 1781/102 | 1 |
| II Restaylinq | 46 | 2004 – 2008 | 2004–2008 | Sedan | Benzin | Ön | Mexaniki (MT) | 1598/108 | 1 |
| II Restaylinq 2 | 449 | 2008 – 2013 | 2008–2013 | Sedan | Benzin | Ön | Mexaniki (MT) | 1598/108 | 1 |
| III | 17 | 2012 – 2022 | 2012–2022 | Sedan | Benzin | Ön | Mexaniki (MT) | 1498/110 | 1 |

### Saveiro (id 1125)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1982 – 1987 | 1982–1987 | Pikap, tək kabin | Benzin | Ön | Mexaniki (MT) | 1584/66 | 1 |
| I Restaylinq | 44 | 1987 – 1996 | 1987–1996 | Pikap, tək kabin | Benzin | Ön | Mexaniki (MT) | 1584/66 | 1 |
| I Restaylinq 2 | 241 | 1996 – 2000 | 1996–2000 | Pikap, tək kabin | Benzin | Ön | Mexaniki (MT) | 1596/89 | 1 |
| II (AB9) | 45 | 2000 – 2005 | 2000–2005 | Pikap, tək kabin | Benzin | Ön | Mexaniki (MT) | 1596/99 | 1 |
| II Restaylinq (AB9) | 46 | 2005 – 2009 | 2005–2009 | Pikap, tək kabin | Benzin | Ön | Mexaniki (MT) | 1596/99 | 1 |
| III (NF) | 17 | 2009 – 2013 | 2009–2013 | Pikap, bir yarım kabin, Pikap, tək kabin | Benzin | Ön | Mexaniki (MT) | 1598/101 | 2 |
| III Restaylinq (NF) | 281 | 2013 – 2016 | 2013–2016 | Pikap, bir yarım kabin, Pikap, tək kabin | Benzin | Ön | Mexaniki (MT) | 1598/101 | 2 |
| III Restaylinq 2 (NF) | 296 | 2016 – 2022 | 2016–2022 | Pikap, bir yarım kabin, Pikap, tək kabin | Benzin | Ön | Mexaniki (MT) | 1598/104, 1598/110 | 2 |

### Scirocco (id 808)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1974 – 1981 | 1974–1981 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1100/50 | 1 |
| II | 45 | 1981 – 1992 | 1981–1992 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1272/60 | 1 |
| III | 17 | 2008 – 2014 | 2008–2014 | Hetçbek, 3 qapı | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1390/122, 1968/140 | 3 |
| III Restaylinq | 281 | 2014 – 2017 | 2014–2017 | Hetçbek, 3 qapı | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1390/122, 1968/150 | 3 |

### Scirocco R (id 8109)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2009 – 2014 | 2009–2014 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1984/265 | 1 |
| I Restaylinq | 44 | 2014 – 2017 | 2014–2017 | Hetçbek, 3 qapı | Benzin | Ön | Mexaniki (MT) | 1984/280 | 1 |

### Sharan (id 666)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1995 – 2000 | 1995–2000 | Minivan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1781/150, 1896/110, 1896/90 | 3 |
| I Restaylinq | 44 | 2000 – 2003 | 2000–2003 | Minivan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1781/150, 1896/110, 1896/90 | 3 |
| I Restaylinq 2 | 241 | 2003 – 2010 | 2003–2010 | Minivan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1781/150, 1896/115 | 3 |
| II | 45 | 2010 – 2015 | 2010–2015 | Minivan | Benzin, Dizel | Ön | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 1390/150, 1968/115, 1968/140, 1968/170 | 4 |
| II Restaylinq | 46 | 2015 – 2022 | 2015–2022 | Minivan | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1395/150, 1968/115, 1968/150 | 3 |

### SpaceFox (id 8110)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2006 – 2018 | 2006–2018 | Minivan | Benzin | Ön | Mexaniki (MT) | 1598/101 | 1 |

### Speedster (id 9563)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1960 – 1970 | 1960–1970 | Kabriolet | Benzin | Arxa | Mexaniki (MT) | 1498/100 | 1 |

### T-Cross (id 6250)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2018 – i.z. | 2018–2026 | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1598/95, 999/95 | 3 |
| I Restaylinq | 44 | 2023 – i.z. | 2023–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 999/95 | 1 |

### T-Roc (id 6251)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2017 – 2021 | 2017–2021 | Kabriolet, Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1968/150, 999/115 | 4 |

### T-Roc R (id 6252)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2019 – 2021 | 2019–2021 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (Robot) | 1984/300 | 1 |
| I Restaylinq | 44 | 2021 – i.z. | 2021–2026 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (Robot) | 1984/300 | 1 |

### Taigo (id 6253)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2021 – i.z. | 2021–2026 | SUV Kupe | Benzin | Ön | Mexaniki (MT) | 999/95 | 1 |

### Talagon (id 5063)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2021 – i.z. | 2021–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1984/186 | 1 |

### Taos (id 4077)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2020 – 2024 | 2020–2024 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1395/150 | 1 |

### Taro (id 6254)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1989 – 1997 | 1989–1997 | Pikap, bir yarım kabin, Pikap, ikiqat kabin, Pikap, tək kabin | Benzin, Dizel | Arxa | Mexaniki (MT) | 1800/83, 2446/79 | 6 |

### Tavendor (id 6255)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2022 – i.z. | 2022–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1984/186 | 1 |

### Tayron (id 4395)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2018 – 2022 | 2018–2022 | Offroader / SUV, 5 qapı, SUV Kupe | Benzin, Plug-in Hibrid | Ön | Avtomat (Robot) | 1395/150, 1984/186 | 3 |
| I Restaylinq | 44 | 2022 – i.z. | 2022–2026 | Offroader / SUV, 5 qapı | Benzin, Plug-in Hibrid | Ön | Avtomat (Robot) | 1395/150, 1395/211 | 2 |
| II (EU Market) | 45 | 2024 – i.z. | 2024–2026 | Offroader / SUV, 5 qapı | Benzin, Dizel, Hibrid | Tam, Ön | Avtomat (Robot) | 1498/150, 1498/204, 1968/193 | 3 |

### Teramont (id 4928)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I Restaylinq | 44 | 2021 – 2023 | 2021–2023 | Offroader / SUV, 5 qapı | Benzin | Tam | Avtomat (AT) | 1984/220 | 1 |
| I Restaylinq (China Market) | 10731 | 2021 – i.z. | 2021–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1598/186 | 1 |

### Tharu (id 6256)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2018 – 2023 | 2018–2023 | Offroader / SUV, 5 qapı | Benzin, Elektro | Ön | Avtomat (Reduktor), Mexaniki (MT) | -/150, 1598/110 | 2 |

### Tiguan (id 741)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2007 – 2011 | 2007–2011 | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 1390/122, 1968/140 | 4 |
| I Restaylinq | 44 | 2011 – 2016 | 2011–2016 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 1390/122, 1968/110, 1968/140, 1968/150 | 4 |
| II | 45 | 2016 – 2020 | 2016–2020 | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1395/125, 1968/115, 1968/150 | 3 |
| II (China Market) | 10728 | 2020 – i.z. | 2020–2026 | Offroader / SUV, 5 qapı | Benzin, Hibrid | Ön | Avtomat (Robot) | 1395/150, 1395/211 | 2 |
| II Restaylinq | 46 | 2020 – i.z. | 2020–2026 | Offroader / SUV, 5 qapı | Benzin, Dizel, Hibrid | Ön | Avtomat (Robot), Mexaniki (MT) | 1395/125, 1395/245, 1968/122, 1968/150 | 4 |
| III | 17 | 2023 – i.z. | 2023–2026 | Offroader / SUV, 5 qapı | Benzin, Dizel, Hibrid, Plug-in Hibrid | Tam, Ön | Avtomat (Robot) | 1498/130, 1498/204, 1968/150, 1984/204 | 4 |
| III (China Market) | 10732 | 2024 – i.z. | 2024–2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1984/186 | 1 |

### Touareg (id 290)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2002 – 2010 | 2002–2010 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 2461/163, 3189/220 | 2 |
| I Restaylinq | 44 | 2007 – 2010 | 2007–2010 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 2461/163, 3189/241 | 3 |
| II | 45 | 2010 – 2014 | 2010–2014 | Offroader / SUV, 5 qapı | Benzin, Dizel, Hibrid | Tam | Avtomat (AT) | 2967/204, 2995/333, 3597/249 | 3 |
| II Restaylinq | 46 | 2014 – 2018 | 2014–2018 | Offroader / SUV, 5 qapı | Benzin, Dizel, Hibrid | Tam | Avtomat (AT) | 2967/204, 2995/333, 3597/249 | 3 |
| III | 17 | 2018 – 2023 | 2018–2023 | Offroader / SUV, 5 qapı | Benzin, Dizel, Hibrid | Tam | Avtomat (AT) | 1984/249, 2967/231, 2995/462 | 3 |
| III Restaylinq | 281 | 2023 – i.z. | 2023–2026 | Offroader / SUV, 5 qapı | Benzin, Dizel, Hibrid | Tam | Avtomat (AT) | 2967/231, 2995/340, 2995/381 | 3 |

### Touran (id 821)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2003 – 2006 | 2003–2006 | Kompakt-Van | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1595/102, 1896/101, 1896/90 | 3 |
| I Restaylinq | 44 | 2006 – 2010 | 2006–2010 | Kompakt-Van | Benzin, Dizel, Qaz | Ön | Avtomat (Robot), Mexaniki (MT) | 1390/140, 1390/150, 1896/105, 1968/150 | 5 |
| II | 45 | 2010 – 2015 | 2010–2015 | Kompakt-Van | Benzin, Dizel, Qaz | Ön | Avtomat (Robot), Mexaniki (MT) | 1197/105, 1390/150, 1598/105 | 5 |
| III | 17 | 2015 – i.z. | 2015–2026 | Kompakt-Van | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1598/110, 999/115 | 3 |

### Transporter (id 291)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| T1 | 990 | 1950 – 1963 | 1950–1963 | Minivan | Benzin | Arxa | Mexaniki (MT) | 1131/24 | 1 |
| Т1 Restaylinq | 999 | 1963 – 1967 | 1963–1967 | Minivan | Benzin | Arxa | Mexaniki (MT) | 1192/31 | 1 |
| T2 | 991 | 1967 – 1970 | 1967–1970 | Minivan | Benzin | Arxa | Mexaniki (MT) | 1584/38 | 1 |
| T3 | 992 | 1979 – 1991 | 1979–1991 | Furqon, Minivan | Benzin, Dizel | Arxa | Mexaniki (MT) | 1584/50, 1588/50, 1588/70 | 4 |
| T3 Restaylinq | 993 | 1982 – 1992 | 1982–1992 | Minivan | Benzin, Dizel | Arxa | Mexaniki (MT) | 1584/50, 1588/50 | 2 |
| T4 | 994 | 1990 – 2003 | 1990–2003 | Furqon, Minivan, Pikap, ikiqat kabin, Pikap, tək kabin | Benzin, Dizel | Tam, Ön | Avtomat (AT), Mexaniki (MT) | 1781/67, 1896/60, 1968/84, 2461/102 | 12 |
| T5 | 995 | 2003 – 2009 | 2003–2009 | Furqon, Minivan, Pikap, ikiqat kabin, Pikap, tək kabin | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1896/104, 1896/85, 1900/85, 1984/115, 2460/130, 2461/131 | 12 |
| T5 Restaylinq | 996 | 2009 – 2015 | 2009–2015 | Furqon, Minivan, Pikap, ikiqat kabin, Pikap, tək kabin | Benzin, Dizel | Ön | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 1968/140, 1968/84, 1984/115 | 11 |
| T6 | 997 | 2015 – 2019 | 2015–2019 | Furqon, Pikap, ikiqat kabin, Pikap, tək kabin | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 1968/102, 1968/140, 1968/150, 1984/150 | 9 |
| T6 Restaylinq | 998 | 2019 – 2023 | 2019–2023 | Furqon, Minivan, Pikap, ikiqat kabin, Pikap, tək kabin | Dizel | Tam, Ön | Avtomat (Robot), Mexaniki (MT) | 1968/110, 1968/150, 1968/199 | 8 |
| T7 | 1973 | 2024 – i.z. | 2024–2026 | Furqon | Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1996/110, 1996/150 | 2 |

### Type 1 (id 6257)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1938 – 2003 | 1938–2003 | Kabriolet, Kupe | Benzin | Arxa | Mexaniki (MT) | 1100/24, 1200/34 | 2 |

### Type 166 (id 6258)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1942 – 1944 | 1942–1944 | Kabriolet | Benzin | Tam | Mexaniki (MT) | 1131/25 | 1 |

### Type 2 (id 6259)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| T1 | 990 | 1950 – 1967 | 1950–1967 | Minivan | Benzin | Arxa | Mexaniki (MT) | 1131/25 | 1 |
| T2 | 991 | 1967 – 1979 | 1967–1979 | Minivan | Benzin | Arxa | Mexaniki (MT) | 1584/47 | 1 |

### Type 3 (id 6260)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1961 – 1973 | 1961–1973 | Fastbek, Kabriolet, Sedan, Universal, 3 qapı | Benzin | Arxa | Mexaniki (MT) | 1493/45 | 4 |

### Type 4 (id 6261)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I (411) | 32 | 1968 – 1973 | 1968–1973 | Sedan | Benzin | Ön | Mexaniki (MT) | 1679/68 | 1 |
| II (412) | 45 | 1972 – 1975 | 1972–1975 | Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1679/80, 1795/75 | 2 |

### up! (id 6264)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2012 – 2016 | 2012–2016 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Elektro, Qaz | Ön | Avtomat (Reduktor), Mexaniki (MT) | -/82, 999/60, 999/68 | 5 |
| I Restaylinq | 44 | 2016 – 2021 | 2016–2021 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Elektro, Qaz | Ön | Avtomat (Reduktor), Mexaniki (MT) | -/82, 999/60, 999/68 | 5 |

### Vento (id 533)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 1991 – 1998 | 1991–1998 | Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 1390/55, 1896/64, 1896/90 | 3 |

### Viloran (id 6262)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2019 – 2021 | 2019–2021 | Minivan | Benzin | Ön | Avtomat (Robot) | 1984/184 | 1 |
| I Restaylinq | 44 | 2021 – i.z. | 2021–2026 | Minivan | Benzin | Ön | Avtomat (Robot) | 1984/184 | 1 |

### XL1 (id 6263)

| Nəsil | gen id | İllər | yearFrom–yearTo | Ban | Yanacaq | Ötürücü | Qutu | Mühərriklər (cc/hp) | Mod |
|---|---|---|---|---|---|---|---|---|---|
| I | 32 | 2013 – 2015 | 2013–2015 | Kupe | Hibrid | Arxa | Avtomat (Robot) | 800/48 | 1 |

## Tarixçə

Bax: [AGENT-LOG.md](AGENT-LOG.md).
