# K1 — JSON → DB sinxron planı

_TƏTBİQ OLUNDU — 2026-12-18 09:55, `scripts/resync-catalog-db.py`._

**Əlavə:** 0 model, 2 nəsil, 0 modifikasiya · **Düzəliş:** 0 model, 4 nəsil, 32 modifikasiya · **Silindi:** 0 nəsil, 0 modifikasiya · **Toxunulmadı:** adminkada dəyişdirilmiş 0, K2 5, JSON-da təkrar mod 2, həll olunmayan istinad 0 · **Yalnız DB-də (saxlanıldı):** 0 nəsil, 0 modifikasiya

➕ əlavə · ✏️ düzəliş · ➖ mənbədə yoxdur, silindi · ✋ adminkada əl ilə dəyişdirilib, toxunulmur · 🔁 təkrar id · ⏸ yalnız DB-də, saxlanıldı · ⚠️ keçildi

## DS

✏️ 3 I: formada göstərildiyi illər '[2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019]' → '[2016, 2017, 2018, 2019]'; bana görə illər '{"63": "2010 – 2016"}' → 'None'; bacı nəsillə ortaq modifikasiyalar 'None' → '[{'id': '412', 'offeredYears': [2016]}, {'id': '413', 'offeredYears': [2016]}, {'id': '414', 'offeredYears': [2016]}, {'id': '415', 'offeredYears': [2016]}, {'id': '416', 'offeredYears': [2016]}, {'id': '417', 'offeredYears': [2016]}, {'id': '418', 'offeredYears': [2016]}, {'id': '419', 'offeredYears': [2016]}, {'id': '420', 'offeredYears': [2016]}, {'id': '421', 'offeredYears': [2016]}]'
➕ 3: nəsil I (2010 – 2016) — öz id-si 32-2010 (mənbə id 32 təkrarlanır, K2)
✏️ 3 mod 415 (Hetçbek, 3 qapı/Benzin/1199cc/82hp): formada göstərildiyi illər '[2010, 2011, 2012, 2013, 2014, 2015, 2016]' → '[2010, 2011, 2012, 2013, 2014, 2015]'; nəsil 'I' → 'I'
✏️ 3 mod 412 (Hetçbek, 3 qapı/Benzin/1200cc/110hp): formada göstərildiyi illər '[2010, 2011, 2012, 2013, 2014, 2015, 2016]' → '[2010, 2011, 2012, 2013, 2014, 2015]'; nəsil 'I' → 'I'
✏️ 3 mod 414 (Hetçbek, 3 qapı/Benzin/1200cc/130hp): formada göstərildiyi illər '[2010, 2011, 2012, 2013, 2014, 2015, 2016]' → '[2010, 2011, 2012, 2013, 2014, 2015]'; nəsil 'I' → 'I'
✏️ 3 mod 417 (Hetçbek, 3 qapı/Benzin/1600cc/120hp): formada göstərildiyi illər '[2010, 2011, 2012, 2013, 2014, 2015, 2016]' → '[2010, 2011, 2012, 2013, 2014, 2015]'; nəsil 'I' → 'I'
✏️ 3 mod 419 (Hetçbek, 3 qapı/Benzin/1600cc/150hp): formada göstərildiyi illər '[2010, 2011, 2012, 2013, 2014, 2015, 2016]' → '[2010, 2011, 2012, 2013, 2014, 2015]'; nəsil 'I' → 'I'
✏️ 3 mod 420 (Hetçbek, 3 qapı/Benzin/1600cc/165hp): formada göstərildiyi illər '[2010, 2011, 2012, 2013, 2014, 2015, 2016]' → '[2010, 2011, 2012, 2013, 2014, 2015]'; nəsil 'I' → 'I'
✏️ 3 mod 413 (Hetçbek, 3 qapı/Benzin/1200cc/110hp): formada göstərildiyi illər '[2010, 2011, 2012, 2013, 2014, 2015, 2016]' → '[2010, 2011, 2012, 2013, 2014, 2015]'; nəsil 'I' → 'I'
✏️ 3 mod 416 (Hetçbek, 3 qapı/Benzin/1600cc/120hp): formada göstərildiyi illər '[2010, 2011, 2012, 2013, 2014, 2015, 2016]' → '[2010, 2011, 2012, 2013, 2014, 2015]'; nəsil 'I' → 'I'
✏️ 3 mod 421 (Hetçbek, 3 qapı/Dizel/1600cc/99hp): formada göstərildiyi illər '[2010, 2011, 2012, 2013, 2014, 2015, 2016]' → '[2010, 2011, 2012, 2013, 2014, 2015]'; nəsil 'I' → 'I'
✏️ 3 mod 418 (Hetçbek, 3 qapı/Dizel/1600cc/120hp): formada göstərildiyi illər '[2010, 2011, 2012, 2013, 2014, 2015, 2016]' → '[2010, 2011, 2012, 2013, 2014, 2015]'; nəsil 'I' → 'I'

## Daimler

✏️ SP250 mod 63645 (Kabriolet/Benzin/2600cc/142hp): cc '2548' → '2600'

## DeLorean

✏️ DMC-12 mod 63759 (Kupe/Benzin/2900cc/132hp): cc '2849' → '2900'

## GAZ

✏️ 21 "Volga" mod 65388 (Sedan/Benzin/2500cc/65hp): cc '2420' → '2500'
✏️ 24 "Volga" mod 65395 (Sedan/Benzin/2500cc/85hp): cc '2445' → '2500'
✏️ 24 "Volga" mod 8710 (Universal, 5 qapı/Benzin/2500cc/95hp): cc '2445' → '2500'
✏️ 24 "Volga" mod 65399 (Sedan/Benzin/2500cc/90hp): cc '2445' → '2500'
✏️ 24 "Volga" mod 8711 (Universal, 5 qapı/Benzin/2500cc/100hp): cc '2445' → '2500'

## GMC

✏️ Jimmy mod 34460 (Offroader / SUV, 3 qapı/Benzin/2000cc/83hp): cc '1949' → '2000'

## Honda

✏️ Civic mod 16169 (Hetçbek, 5 qapı/Benzin/1400cc/100hp): cc '1339' → '1400'
✏️ Elysion mod 10193 (Minivan/Benzin/2354cc/160hp): variant adı 'None' → '2.4 l / 160 a.g.'
✏️ HR-V III (North America):  (+şəkil)
✏️ HR-V III: illər '2021 – i.z.' → '2021 – 2026'
✏️ HR-V mod 21922 (Offroader / SUV, 5 qapı/Benzin/1799cc/141hp): variant adı 'Sport' → '1.8 l / 141 a.g.'
✏️ Street mod 53175 (Mikrovan/Benzin/600cc/34hp): cc '547' → '600'

## IM

🔁 modifikasiya 83784 JSON-da iki yerdə (LS8 EREV Max+ I və LS8 EREV) — birinci saxlanır
🔁 modifikasiya 83608 JSON-da iki yerdə (LS9 EREV 52 Ultra I və LS9 EREV) — birinci saxlanır

## Iran Khodro

✏️ Dena mod 54258 (Sedan/Benzin/1700cc/105hp): cc '1648' → '1700'

## Isuzu

✏️ Aska mod 54340 (Sedan/Benzin/1900cc/140hp): cc '1849' → '1900'
✏️ Re-Max mod 83843 (Pikap, ikiqat kabin/Dizel/2500cc/143hp): cc '2438' → '2500'
✏️ Re-Max mod 83845 (Pikap, ikiqat kabin/Dizel/2500cc/143hp): cc '2438' → '2500'

## JAC

✏️ J7 mod 11381 (Sedan/Benzin/1997cc/95hp): variant adı 'None' → '2.0 l / 95 a.g.'

## JAECOO

✏️ J7 mod 82957 (Offroader / SUV, 5 qapı/Benzin/1500cc/147hp): cc '1598' → '1500'

## JETOUR

✏️ T1 I: formada göstərildiyi illər '[2024, 2025, 2026]' → '[2025, 2026]'; bana görə illər '{"21": "2024 – 2026"}' → 'None'; bacı nəsillə ortaq modifikasiyalar 'None' → '[{'id': '79807', 'offeredYears': [2025, 2026]}, {'id': '79808', 'offeredYears': [2025, 2026]}, {'id': '81512', 'offeredYears': [2025, 2026]}]'
➕ T1: nəsil I (2024 – 2026) — öz id-si 32-2024 (mənbə id 32 təkrarlanır, K2)
✏️ T1 mod 79808 (Offroader / SUV, 5 qapı/Plug-in Hibrid/1499cc/375hp): formada göstərildiyi illər '[2024, 2025, 2026]' → '[2024]'; nəsil 'I' → 'I'
✏️ T1 mod 81512 (Offroader / SUV, 5 qapı/Benzin/1500cc/181hp): formada göstərildiyi illər '[2024, 2025, 2026]' → '[2024]'; nəsil 'I' → 'I'
✏️ T1 mod 79807 (Offroader / SUV, 5 qapı/Plug-in Hibrid/1500cc/590hp): formada göstərildiyi illər '[2024, 2025, 2026]' → '[2024]'; nəsil 'I' → 'I'

## JIM

✏️ Re-Max mod 82715 (Pikap, ikiqat kabin/Benzin/2400cc/158hp): cc '2499' → '2400'

