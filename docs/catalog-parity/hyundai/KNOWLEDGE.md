# Hyundai (make id 1) — bilik bazası (KNOWLEDGE)

_Sahib: `catalog-make-hyundai`. Son yeniləmə: 2026-10-19. Mənbə: `vehicle-generations/1.json`,
`vehicle-catalog.json`, DB (`carsdb`), API `localhost:8080`, mərkəzi checker-in `scripts/catalog-verify/state.json`._

## 1. Ümumi şəkil
- Kataloqda (`vehicle-catalog.json` → make `1`) **84 model**; shard `1.json`-da **85 model** (artıq: **H 350**, modelId 3350 —
  kataloq siyahısında və DB-də yoxdur, picker/API onu heç vaxt göstərmir). Shard-ın `modelCount` sahəsi köhnədir (81).
- Model qrupları (series) yoxdur: bütün modellər öz adı ilə ayrıca seçilir. Mənbə trim/bazar variantlarını AYRI model kimi verir:
  Avante (Koreya Elantra-sı), Avante N, Elantra GT, Elantra N, Elantra N Line, Sonata N Line, Tucson L, Grand Santa Fe,
  Grand Starex / Starex / H-1 / H 200 (eyni ailə), Kona Electric, Azera (= Grandeur ixrac adı), Coupe/Tiburon/Tuscani (eyni GK kupe),
  Verna/Solaris/Accent (eyni B-sedan), Lafesta, Celesta, ix25/Creta, Mufasa, Custo, Custin (Çin bazarı).
- Mənbədə bəzi nəsillər "Restaylinq" adı ilə gəlir, lakin real başqa nəsildir (məs. Palisade "I Restaylinq 2" 2024– = əslində
  II nəsil hibrid). Mənbə ilə paritet qaydası: adlar mənbədəki kimi saxlanılır.
- Nəsil id-ləri model daxilində mənbənin "nəsil kodu"dur və modellər arasında təkrarlanır (32=I, 44/45/46 = I R / II / II R, 17..23 = III..VIII və s.).
  Hyundai-də **eyni model daxilində təkrarlanan nəsil id-si YOXDUR** (2026-10-19 yoxlanıb) — Kia K4 tipli DB itkisi bizdə yoxdur.

## 2. Picker: kurasiya olunmuş populyar sıra (TOXUNMA)
`modelGroups`-da 5 populyar tək-model qrupu, sıra ilə: **1 Sonata (99), 2 Elantra (103), 3 Santa Fe (110), 4 Accent (101), 5 Tucson (4)**;
6-cı qrup (adsız) qalan 79 modeli əlifba sırası ilə saxlayır. DB `vehicle_models.popular/sort_order` eyni sıradadır.
`popularMakeIds`-də Hyundai 2-ci yerdədir. Picker API (`/picker-models`) `suggested=true`-nu `vehicle-picker-suggestions.json`-dakı
ilk 20 ada görə qoyur — bu siyahı əlifba sıralıdır və bizdə olmayan avtobus/yük modellərini (Aerotown, Chorus, County) ehtiva edir.

## 3. Elanlarımız (2026-10-19, `cars` cədvəli, hamısı ACTIVE)
| Model | Elan | İllər |
|---|---|---|
| Santa Fe | 4 | 2014–2019 |
| Elantra | 3 | 2013, 2015, 2022 |
| Accent | 2 | 2015, 2019 |
| Sonata | 2 | 2015, 2020 |
| Grandeur | 1 | 2017 |
| Tucson | 1 | 2008 |
| i30 | 1 | 2014 |
Elanlarda `generation_id`/`modification_id` BOŞDUR — elanlar kataloqa yalnız `make`/`model` adı ilə bağlıdır. Nəticə:
nəsil/modifikasiya dəyişiklikləri mövcud elan qeydini qırmır, amma **model adının dəyişməsi/silinməsi** SEO hub-u
(`/elanlar/hyundai/<model>`, `hub.count >= 1` olduqda yaranır) və filtrləri qırır. Hub-u olan modellər: yuxarıdakı 7 model.
Saxlanmış axtarış cədvəli DB-də yoxdur.

## 4. Bilinən qəribəliklər (mənbə ilə eynidir, amma istifadəçiyə təsir edir)
- **İl boşluqları** — yaradılan elan formu illəri yalnız nəsil aralıqlarından götürür (`VehicleCatalogService.computeYears`,
  web `ListingDetailsForm.tsx:360` `profile.years`). Boşluq olan illər SEÇİLƏ BİLMİR:
  Sonata 2020–2022 (DN8 mənbədə "Sonata N Line" modelinin altındadır; 2020 Sonata elanı id 134 var!), Tiburon 2003–2006
  (GK mənbədə indi Tiburon-dadır, bizdə hələ Coupe-dadır), Centennial 2004–2008, Santro 2015–2017, ix35 2016, Creta 2023.
- Uzun, mənbədən gələn illər: Accent II (LC) 1999–2016, Sonata IV Restaylinq (EF) 2001–2012 — mənbə belədir, checker "ok".
- API DB-dən oxuyur (`computeGenerationsForMake`: əvvəl DB, sonra classpath JSON). JSON düzəlişi DB sync olmadan saytda görünmür.
- Test elanlarında qəribə yanacaqlar var (Santa Fe 2014 ELECTRIC və s.) — seed datadır, kataloq problemi deyil.

## 5. Keçmiş problemlər və düzəlişlər
- 2026-10-18: model-wide spec yanacaqları hər nəslə sızırdı (f8cb5211, servis düzəlişi) — Hyundai-də 2026-10-19 API vs JSON
  yoxlaması: 84 modelin bütün nəsillərində kuzov/yanacaq/ötürücü/qutu/modifikasiya id-ləri JSON ilə eynidir.
- 2026-10-18: import Hyundai populyar qruplarını 6→1 itirmişdi, bərpa olunub; indi HEAD ilə eynidir.
- 2026-10-19: 13 modifikasiyada yer sayı və Elantra N Line illəri düzəldildi — bax `AGENT-LOG.md` "sessiya 1".

## 6. Açıq fərqlər (2026-10-19)
Bax `NOTES.md` (avtomatik) və `AGENT-LOG.md` → "Həll olunmayanlar": Avante/Elantra VII, Azera/Grandeur VII, Tiburon/Coupe II (GK)
nəsilləri mənbədə modellər arasında köçürülüb kimi görünür; Palisade mod 81602; 4 model checker xətası; H 350 orfan.
Elantra VII (CN7)-ni silmək = Elantra 2021–2022 il seçiminin itməsi (bunu etsək problem olar).

## 7. Model-model (bizim data, 2026-10-19; elan sayı başlıqda)

### Sonata (modelId 99) — elan: 2 — populyar #1

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I (Y) | 1985 – 1988 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1 | 1597/110 |
| 45 | II (Y2) | 1988 – 1993 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1795/95 |
| 46 | II Restaylinq (Y2) | 1991 – 1993 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1796/95 |
| 17 | III (Y3) | 1993 – 1998 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1796/98 |
| 281 | III Restaylinq (Y3) | 1996 – 1998 | Sedan | Benzin, Qaz | Ön | Mexaniki (MT) | 2 | 1796/110, 1997/106 |
| 18 | IV (EF) | 1998 – 2001 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1997/136 |
| 232 | IV Restaylinq (EF) | 2001 – 2012 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1997/131 |
| 19 | V (NF) | 2004 – 2009 | Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1991/140, 1998/144 |
| 234 | V Restaylinq (NF) | 2007 – 2010 | Sedan | Benzin, Dizel, Qaz | Ön | Avtomat (AT), Mexaniki (MT) | 5 | 1991/150, 1998/141, 1998/152 |
| 20 | VI (YF) | 2009 – 2014 | Sedan | Benzin, Hibrid, Qaz | Ön | Avtomat (AT) | 3 | 1600/178, 1998/155, 1999/150 |
| 21 | VI Restaylinq (YF) | 2012 – 2014 | Sedan | Benzin, Hibrid, Qaz | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1999/150, 1999/172 |
| 22 | VII (LF) | 2014 – 2017 | Sedan | Benzin, Dizel, Hibrid, Plug-in Hibrid, Qaz | Ön | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 6 | 1591/177, 1685/141, 1999/151, 1999/195, 1999/205 |
| 23 | VII Restaylinq (LF) | 2017 – 2019 | Sedan | Benzin, Dizel, Hibrid, Plug-in Hibrid, Qaz | Ön | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 6 | 1591/180, 1685/141, 1999/151, 1999/195, 1999/202 |
| 25 | VIII Restaylinq (DN8) | 2023 – i.z. | Sedan | Benzin, Hibrid, Qaz | Ön | Avtomat (AT) | 3 | 1598/170, 1999/146, 1999/195 |

### Elantra (modelId 103) — elan: 3 — populyar #2

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 44 | I Restaylinq (J1) | 1993 – 1995 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1596/114 |
| 45 | II (J2, J3) | 1995 – 2000 | Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 4 | 1495/88, 1905/68 |
| 17 | III (XD) | 2000 – 2003 | Hetçbek, 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 1599/107, 1991/113 |
| 281 | III Restaylinq (XD2) | 2003 – 2009 | Hetçbek, 5 qapı, Sedan | Benzin, Dizel | Ön | Mexaniki (MT) | 4 | 1599/105, 1991/113 |
| 18 | IV (HD) | 2006 – 2010 | Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 4 | 1582/85, 1599/105, 1975/138 |
| 19 | V (MD, GD) | 2010 – 2015 | Hetçbek, 5 qapı, Kupe | Benzin | Ön | Mexaniki (MT) | 2 | 1591/132, 1797/148 |
| 234 | V Restaylinq (MD) | 2013 – 2016 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1591/132 |
| 20 | VI (AD) | 2015 – 2019 | Sedan | Benzin | Ön | Avtomat (Robot) | 1 | 1353/128 |
| 21 | VI Restaylinq (AD) | 2019 – 2020 | Sedan | Benzin | Ön | Avtomat (Robot) | 1 | 1353/128 |
| 22 | VII (CN7) | 2020 – 2023 | Sedan | Benzin, Hibrid | Ön | Avtomat (Robot), Mexaniki (MT) | 2 | 1580/141, 1598/123 |
| 23 | VII Restaylinq | 2023 – i.z. | Sedan | Benzin, Hibrid | Ön | Avtomat (Robot) | 2 | 1353/140, 1591/139 |

### Santa Fe (modelId 110) — elan: 4 — populyar #3

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2000 – 2006 | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1991/112, 1997/136 |
| 44 | I Restaylinq | 2004 – 2006 | Offroader / SUV, 5 qapı | Benzin, Dizel, Qaz | Tam, Ön | Avtomat (AT), Mexaniki (MT) | 5 | 1991/112, 1997/133, 2656/144 |
| 45 | II (LC) | 2005 – 2010 | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1991/151, 2359/174 |
| 46 | II Restaylinq | 2009 – 2012 | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1995/150, 1995/184, 2359/174 |
| 17 | III | 2012 – 2016 | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1995/150, 1999/265 |
| 281 | III Restaylinq | 2015 – 2018 | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1995/150, 1995/186, 1998/240 |
| 18 | IV | 2018 – 2021 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1995/150, 1998/235 |
| 10746 | IV (China Market) | 2019 – 2022 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1 | 1998/230 |
| 232 | IV Restaylinq | 2020 – 2024 | Offroader / SUV, 5 qapı | Benzin, Dizel, Hibrid, Plug-in Hibrid | Tam, Ön | Avtomat (AT), Avtomat (Robot) | 4 | 1598/230, 1598/265, 2151/199, 2497/180 |
| 10747 | IV Restaylinq (China Market) | 2022 – 2024 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1 | 1998/230 |
| 19 | V (HC/HCi/YC/MX5) | 2023 – i.z. | Offroader / SUV, 5 qapı | Benzin, Hibrid | Ön | Avtomat (AT) | 2 | 1598/235, 2497/194 |

### Accent (modelId 101) — elan: 2 — populyar #4

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I (X3) | 1994 – 1997 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 3 | 1341/60 |
| 44 | I Restaylinq (X3) | 1997 – 1999 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 3 | 1341/60 |
| 45 | II (LC) | 1999 – 2016 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 5 | 1341/70, 1341/75, 1493/82 |
| 46 | II Restaylinq (LC2) | 2002 – 2005 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 8 | 1341/75, 1493/82 |
| 17 | III (MC) | 2006 – 2011 | Hetçbek, 3 qapı, Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 5 | 1399/97, 1493/110 |
| 18 | IV (RB, RC) | 2010 – 2019 | Hetçbek, 5 qapı, Sedan | Benzin, Dizel | Ön | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 8 | 1368/100, 1396/107, 1582/128, 1582/136 |
| 19 | V (HC, YC) | 2017 – 2022 | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Avtomat (Variator), Mexaniki (MT) | 2 | 1368/100, 1598/122 |
| 234 | V Restaylinq | 2020 – 2022 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1368/100 |
| 20 | VI (BN7) | 2023 – i.z. | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1497/115 |

### Tucson (modelId 4) — elan: 1 — populyar #5

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I (JM) | 2004 – 2010 | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1975/140, 1991/112 |
| 45 | II (LM) | 2009 – 2015 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (AT) | 2 | 1995/136, 1998/164 |
| 46 | II Restaylinq (LM) | 2013 – 2015 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1 | 1998/164 |
| 17 | III (TL) | 2015 – 2018 | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 4 | 1591/132, 1685/115, 1685/141, 1995/136 |
| 10748 | III Restaylinq (China Market) | 2018 – 2020 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1 | 1591/177 |
| 281 | III Restaylinq (TL) | 2018 – 2021 | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 4 | 1591/132, 1598/115, 1598/136, 1995/185 |
| 18 | IV (NX4) | 2020 – i.z. | Offroader / SUV, 5 qapı | Benzin, Dizel, Hibrid, Plug-in Hibrid | Tam, Ön | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 6 | 1598/115, 1598/136, 1598/150, 1598/230, 1598/265, 1998/186 |
| 232 | IV Restaylinq | 2023 – i.z. | Offroader / SUV, 5 qapı | Benzin, Dizel, Hibrid | Ön | Avtomat (AT), Avtomat (Robot) | 3 | 1598/180, 1598/235, 1998/184 |

### Aslan (modelId 7925) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2014 – 2018 | Sedan | Benzin | Ön | Avtomat (AT) | 1 | 2999/270 |

### Atos (modelId 719) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 1997 – 2008 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 999/56 |

### Avante (modelId 5245) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 17 | III (XD) | 2000 – 2003 | Liftbek, Sedan | Benzin | Ön | Mexaniki (MT) | 2 | 1495/102, 1495/95 |
| 281 | III Restaylinq | 2003 – 2006 | Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1493/104, 1495/102 |
| 18 | IV | 2006 – 2011 | Sedan | Benzin, Dizel, Qaz | Ön | Avtomat (AT), Avtomat (Variator), Mexaniki (MT) | 4 | 1582/116, 1591/122, 1975/134 |
| 19 | V (MD, GD) | 2010 – 2015 | Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1582/115, 1591/130 |
| 20 | VI | 2015 – 2018 | Sedan | Benzin, Dizel, Qaz | Ön | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 4 | 1582/136, 1591/120, 1591/132 |
| 21 | VI Restaylinq | 2018 – 2020 | Sedan | Benzin, Dizel, Qaz | Ön | Avtomat (AT), Avtomat (Robot) | 3 | 1582/136, 1591/120, 1598/120 |

### Avante N (modelId 8252) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 22 | VII | 2020 – 2023 | Sedan | Benzin | Ön | Avtomat (Robot), Mexaniki (MT) | 2 | 2000/280 |
| 23 | VII Restaylinq | 2023 – 2026 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 2000/280 |

### Azera (modelId 472) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2005 – 2011 | Sedan | Benzin | Ön | Avtomat (AT) | 1 | 3342/237 |
| 45 | II | 2011 – 2014 | Sedan | Benzin | Ön | Avtomat (AT) | 1 | 2359/180 |
| 46 | II Restaylinq | 2014 – 2017 | Sedan | Benzin | Ön | Avtomat (AT) | 1 | 2359/180 |
| 17 | III | 2016 – 2019 | Sedan | Benzin | Ön | Avtomat (AT) | 1 | 2359/190 |
| 281 | III Restaylinq | 2019 – 2022 | Sedan | Benzin | Ön | Avtomat (AT) | 1 | 1598/230 |

### Bayon (modelId 4730) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2021 – 2024 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 998/100 |

### Casper (modelId 5068) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2021 – i.z. | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1 | 998/76 |

### Celesta (modelId 4783) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2017 – 2023 | Sedan | Benzin | Ön | Avtomat (AT) | 1 | 1591/123 |

### Centennial (modelId 5246) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 1999 – 2003 | Sedan | Benzin | Ön | Avtomat (AT) | 1 | 3497/210 |
| 45 | II | 2009 – 2016 | Limuzin, Sedan | Benzin | Arxa | Avtomat (AT) | 2 | 3778/290, 5038/430 |

### Click (modelId 7926) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2002 – 2005 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin | Ön | Avtomat (AT), Mexaniki (MT) | 8 | 1300/82, 1500/100 |
| 44 | I Restaylinq | 2005 – 2011 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 6 | 1100/67, 1400/95, 1500/112, 1600/106 |

### Coupe (modelId 105) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 45 | II (GK) | 2002 – 2007 | Kupe | Benzin | Ön | Mexaniki (MT) | 1 | 1600/105 |
| 46 | II Restaylinq (GK) | 2006 – 2009 | Kupe | Benzin | Ön | Mexaniki (MT) | 1 | 1599/105 |

### Creta (modelId 3314) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2016 – 2020 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1396/90, 1582/128, 1591/121 |
| 44 | I Restaylinq | 2020 – 2021 | Offroader / SUV, 5 qapı | Benzin | Tam | Mexaniki (MT) | 1 | 1591/121 |
| 45 | II | 2021 – 2022 | Offroader / SUV, 5 qapı | Benzin | Tam | Mexaniki (MT) | 1 | 1591/121 |
| 46 | II Restaylinq | 2024 – i.z. | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1493/116, 1497/115 |

### Custin (modelId 8066) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2024 – i.z. | Minivan | Benzin | Ön | Avtomat (AT) | 1 | 1497/170 |

### Custo (modelId 5241) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2021 – 2026 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1 | 1500/170 |

### Dynasty (modelId 5247) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 1996 – 2005 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 2494/173 |

### Elantra GT (modelId 8861) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 19 | V | 2013 – 2015 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 1796/148 |
| 20 | VI (AD) | 2015 – 2019 | Hetçbek, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1 | 1591/201 |
| 21 | VI Restaylinq | 2018 – 2020 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 1591/204 |

### Elantra N (modelId 7939) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2021 – 2023 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1998/280 |
| 44 | I Restaylinq | 2023 – i.z. | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1998/280 |

### Elantra N Line (modelId 8494) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2020 – i.z. | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1598/204 |

### Elexio (modelId 9165) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2025 – 2026 | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | 2 | None/218 |

### Entourage (modelId 5249) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2006 – 2009 | Minivan | Benzin | Ön | Avtomat (AT) | 1 | 3778/245 |

### EON (modelId 5248) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2011 – 2019 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 814/56 |

### Equus (modelId 1129) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 1999 – 2009 | Sedan | Benzin | Ön | Avtomat (AT) | 1 | 2972/197 |
| 45 | II | 2009 – 2013 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 | 3778/290 |
| 46 | II Restaylinq | 2013 – 2016 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 | 3778/334 |

### Excel (modelId 104) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 1985 – 1989 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1500/68 |
| 45 | II | 1989 – 1998 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1300/58 |

### Galloper (modelId 100) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 1991 – 1997 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 6 | 2476/81, 2476/95, 2972/141 |
| 45 | II | 1997 – 2003 | Offroader / SUV, 3 qapı, Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 6 | 2476/95, 2477/77, 2477/81, 2972/141 |

### Genesis (modelId 965) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2008 – 2011 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 | 3342/262 |
| 44 | I Restaylinq | 2011 – 2013 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 | 3342/262 |
| 45 | II | 2013 – 2016 | Sedan | Benzin | Arxa | Avtomat (AT) | 1 | 2999/249 |

### Genesis Coupe (modelId 3443) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2009 – 2012 | Kupe | Benzin | Arxa | Mexaniki (MT) | 1 | 1998/210 |
| 44 | I Restaylinq | 2012 – 2016 | Kupe | Benzin | Arxa | Avtomat (AT) | 1 | 1998/250 |

### Getz (modelId 102) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2002 – 2005 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 4 | 1086/62, 1493/80 |
| 44 | I Restaylinq | 2005 – 2011 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 4 | 1086/66, 1493/87, 1493/88 |

### Grace (modelId 5250) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 1986 – 2004 | Minivan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3 | 2351/110, 2477/80 |

### Grand Santa Fe (modelId 2175) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I (DM) | 2013 – 2016 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT) | 2 | 2199/197, 3342/249 |
| 44 | I Restaylinq (DM) | 2016 – 2018 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT) | 2 | 2199/200, 2999/249 |

### Grand Starex (modelId 5251) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2007 – 2015 | Furqon, Minivan | Benzin, Dizel, Qaz | Arxa | Avtomat (AT), Mexaniki (MT) | 7 | 2359/159, 2359/174, 2497/110, 2497/145 |
| 44 | I Restaylinq | 2015 – 2018 | Furqon, Minivan | Benzin, Dizel, Qaz | Arxa | Avtomat (AT), Mexaniki (MT) | 6 | 2359/159, 2359/174, 2497/116, 2497/145, 2497/174 |
| 241 | I Restaylinq 2 | 2017 – 2021 | Furqon, Minivan | Dizel, Qaz | Arxa | Avtomat (AT), Mexaniki (MT) | 5 | 2359/159, 2497/140, 2497/145, 2497/175 |

### Grandeur (modelId 106) — elan: 1

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I (L) | 1986 – 1992 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1997/120 |
| 44 | I Restaylinq (L) | 1989 – 1992 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1997/120 |
| 45 | II (LX) | 1992 – 1998 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 2000/120 |
| 17 | III (XG) | 1998 – 2002 | Sedan | Benzin | Ön | Avtomat (AT) | 1 | 2494/180 |
| 281 | III Restaylinq (XG) | 2002 – 2005 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1998/137 |
| 18 | IV (TG) | 2005 – 2009 | Sedan | Benzin, Dizel | Ön | Avtomat (AT) | 2 | 2188/155, 2656/192 |
| 232 | IV Restaylinq (TG) | 2009 – 2011 | Sedan | Benzin, Dizel | Ön | Avtomat (AT) | 2 | 2188/150, 2356/179 |
| 19 | V (HG) | 2011 – 2016 | Sedan | Benzin | Ön | Avtomat (AT) | 1 | 2359/180 |
| 234 | V Restaylinq (HG) | 2014 – 2016 | Sedan | Benzin, Dizel, Hibrid | Ön | Avtomat (AT) | 3 | 2199/202, 2359/180, 2999/204 |
| 20 | VI (IG) | 2016 – 2019 | Sedan | Benzin, Dizel, Hibrid, Qaz | Ön | Avtomat (AT) | 4 | 2199/202, 2359/190, 2359/200, 2999/235 |
| 21 | VI Restaylinq (IG) | 2019 – 2023 | Sedan | Benzin, Hibrid, Qaz | Ön | Avtomat (AT) | 3 | 2359/200, 2497/198, 2999/235 |
| 22 | VII | 2022 – i.z. | Sedan | Benzin, Hibrid, Qaz | Ön | Avtomat (AT) | 3 | 1598/230, 2497/198, 3470/240 |

### H 200 (modelId 109) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 1997 – 2007 | Furqon, Minivan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 6 | 2351/110, 2351/114, 2476/80, 2477/80 |

### H 350 (modelId 3350) — elan: 0 — KATALOQDA/DB-də YOXDUR (picker-də görünmür)

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2014 – i.z. | Furqon | Dizel | Arxa | Mexaniki (MT) | 1 | 2497/150 |

### H-1 (modelId 108) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 1997 – 2004 | Minivan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3 | 2351/110, 2477/80 |
| 44 | I Restaylinq | 2004 – 2007 | Minivan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3 | 2351/110, 2476/99 |
| 45 | II | 2007 – 2015 | Minivan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3 | 2351/128, 2497/116 |
| 46 | II Restaylinq | 2015 – 2018 | Minivan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 3 | 2359/173, 2476/100, 2497/145 |
| 449 | II Restaylinq 2 | 2017 – 2021 | Minivan | Dizel, Qaz | Arxa | Avtomat (AT), Mexaniki (MT) | 3 | 2359/159, 2497/136 |

### HB20 (modelId 8067) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2012 – 2015 | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 2 | 998/75 |
| 44 | I Restaylinq | 2015 – 2019 | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 2 | 998/75 |
| 45 | II | 2019 – i.z. | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 2 | 998/75 |

### i10 (modelId 837) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2007 – 2013 | Hetçbek, 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 1086/67, 1120/75 |
| 45 | II | 2013 – 2016 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 998/67 |
| 46 | II Restaylinq | 2016 – 2019 | Hetçbek, 5 qapı | Benzin, Qaz | Ön | Mexaniki (MT) | 2 | 998/66, 998/67 |
| 17 | III | 2019 – 2023 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 998/67 |
| 281 | III Restaylinq | 2023 – i.z. | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 998/67 |

### i20 (modelId 891) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2008 – 2012 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 3 | 1248/78, 1396/90 |
| 44 | I Restaylinq | 2012 – 2014 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 4 | 1120/75, 1248/86 |
| 45 | II | 2014 – 2020 | Hetçbek, 3 qapı, Hetçbek, 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 4 | 1120/75, 1248/84, 998/100 |
| 46 | II Restaylinq | 2018 – 2020 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 998/100 |
| 17 | III | 2020 – 2024 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 998/100 |

### i30 (modelId 787) — elan: 1

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2006 – 2010 | Hetçbek, 5 qapı, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 6 | 1396/109, 1582/116, 1582/90 |
| 44 | I Restaylinq | 2010 – 2012 | Hetçbek, 5 qapı, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 6 | 1396/109, 1582/116 |
| 45 | II | 2011 – 2015 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 9 | 1396/100, 1396/90, 1582/110, 1582/128 |
| 46 | II Restaylinq | 2015 – 2017 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 9 | 1368/100, 1396/100, 1396/90, 1582/110, 1582/90 |
| 17 | III | 2017 – 2018 | Fastbek, Hetçbek, 5 qapı, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 9 | 1582/110, 1582/95, 1598/136, 998/120 |
| 281 | III Restaylinq | 2018 – 2020 | Hetçbek, 5 qapı, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 6 | 1598/115, 998/120 |
| 296 | III Restaylinq 2 | 2020 – i.z. | Fastbek, Hetçbek, 5 qapı, Universal, 5 qapı | Benzin, Dizel, Hibrid | Ön | Avtomat (Robot), Mexaniki (MT) | 15 | 1482/160, 1598/115, 998/120 |

### i30 N (modelId 5261) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I (OS) | 2017 – 2021 | Fastbek, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 2 | 1998/249, 1998/250 |
| 44 | I Restaylinq (OS) | 2020 – i.z. | Fastbek, Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 2 | 1998/250 |

### i40 (modelId 1274) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2011 – 2015 | Sedan, Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 6 | 1591/135, 1685/116, 1685/136 |
| 44 | I Restaylinq | 2015 – 2019 | Universal, 5 qapı | Benzin, Dizel | Ön | Avtomat (Robot), Mexaniki (MT) | 3 | 1591/135, 1598/115, 1598/135 |

### Inster (modelId 8285) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2024 – i.z. | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | 1 | None/97 |

### IONIQ (modelId 3534) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2016 – 2022 | Liftbek | Elektro, Hibrid, Plug-in Hibrid | Ön | Avtomat (Reduktor), Avtomat (Robot) | 3 | 1580/105, None/118 |
| 45 | II | 2019 – i.z. | Liftbek | Elektro, Hibrid, Plug-in Hibrid | Ön | Avtomat (Reduktor), Avtomat (Robot) | 3 | 1580/141, 1580/164, None/134 |

### IONIQ 5 (modelId 4378) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2022 – 2024 | Offroader / SUV, 5 qapı | Elektro | Arxa | Avtomat (Reduktor) | 1 | None/170 |
| 44 | I Restaylinq | 2024 – i.z. | Offroader / SUV, 5 qapı | Elektro | Arxa | Avtomat (Reduktor) | 1 | None/170 |

### IONIQ 6 (modelId 3533) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2022 – i.z. | Fastbek | Elektro | Arxa | Avtomat (Reduktor) | 1 | None/151 |

### IONIQ 9 (modelId 9166) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2025 – i.z. | Offroader / SUV, 5 qapı | Elektro | Arxa | Avtomat (Reduktor) | 1 | None/218 |

### ix20 (modelId 1186) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2010 – 2015 | Hetçbek, 5 qapı | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 1396/77, 1396/90 |

### ix25 (modelId 8068) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2014 – 2017 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1 | 1591/125 |
| 44 | I Restaylinq | 2017 – 2019 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1 | 1353/140 |
| 45 | II | 2019 – 2021 | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 1497/115 |

### ix35 (modelId 961) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2010 – 2013 | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1995/136, 1995/184, 1998/150 |
| 44 | I Restaylinq | 2013 – 2015 | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 2 | 1995/136, 1999/150 |
| 45 | II | 2017 – 2022 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1 | 1353/140 |
| 46 | II Restaylinq | 2020 – 2023 | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (Robot) | 1 | 1353/140 |

### ix55 (modelId 2364) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2008 – 2013 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (AT) | 2 | 2959/239, 3778/264 |

### Kona (modelId 3912) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I (OS) | 2017 – 2021 | Offroader / SUV, 5 qapı | Benzin, Dizel, Elektro, Hibrid | Ön | Avtomat (Reduktor), Avtomat (Robot), Mexaniki (MT) | 5 | 1580/105, 1598/115, 1598/136, 998/120, None/134 |
| 44 | I Restaylinq (OS) | 2020 – i.z. | Offroader / SUV, 5 qapı | Benzin, Dizel, Elektro, Hibrid | Ön | Avtomat (AT), Avtomat (Reduktor), Avtomat (Robot), Mexaniki (MT) | 5 | 1580/105, 1580/141, 1598/136, 998/120, None/134 |
| 45 | II | 2022 – i.z. | Offroader / SUV, 5 qapı | Benzin, Hibrid | Ön | Avtomat (AT), Avtomat (Robot) | 2 | 1580/141, 1598/198 |

### Kona Electric (modelId 5252) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2018 – 2020 | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | 1 | None/136 |
| 44 | I Restaylinq | 2020 – 2023 | Offroader / SUV, 5 qapı | Elektro | Ön | Avtomat (Reduktor) | 1 | None/136 |

### Lafesta (modelId 3532) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2018 – 2022 | Sedan | Benzin | Ön | Avtomat (Robot) | 1 | 1353/140 |
| 44 | I Restaylinq | 2022 – i.z. | Sedan | Benzin | Ön | Avtomat (Robot) | 1 | 1497/200 |

### Lantra (modelId 5253) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 1990 – 1995 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1468/84 |
| 45 | II | 1995 – 1998 | Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 2 | 1495/88 |
| 46 | II Restaylinq | 1998 – 2000 | Sedan, Universal, 5 qapı | Benzin | Ön | Mexaniki (MT) | 2 | 1495/88 |

### Lavita (modelId 7927) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2001 – 2007 | Kompakt-Van | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 1493/82, 1495/103 |

### Marcia (modelId 607) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 1995 – 1998 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1997/103 |

### Matrix (modelId 550) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2001 – 2005 | Kompakt-Van | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 1493/82, 1599/103 |
| 44 | I Restaylinq | 2005 – 2008 | Kompakt-Van | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 1493/82, 1599/103 |
| 241 | I Restaylinq 2 | 2008 – 2010 | Kompakt-Van | Benzin, Dizel | Ön | Mexaniki (MT) | 2 | 1493/102, 1599/103 |

### Maxcruz (modelId 5254) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2012 – 2020 | Offroader / SUV, 5 qapı | Benzin, Dizel | Ön | Avtomat (AT) | 2 | 2199/197, 3342/270 |

### Mufasa (modelId 5041) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I (NU2) | 2023 – i.z. | Offroader / SUV, 5 qapı | Benzin | Ön | Avtomat (AT) | 1 | 1999/160 |

### Nexo (modelId 9167) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2018 – 2025 | Offroader / SUV, 5 qapı | Hidrogen | Ön | Avtomat (Reduktor) | 1 | None/184 |

### Palisade (modelId 3605) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2018 – 2022 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (AT) | 2 | 2199/200, 3470/249 |
| 44 | I Restaylinq | 2022 – i.z. | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT) | 2 | 2199/200, 3470/249 |
| 241 | I Restaylinq 2 | 2024 – i.z. | Offroader / SUV, 5 qapı | Hibrid | Ön | Avtomat (AT) | 2 | 2497/334 |

### Pony (modelId 5256) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 1975 – 1982 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 1200/54 |
| 45 | II | 1982 – 1990 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 1238/54 |
| 6917 | X1 | 1985 – 1989 | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 2 | 1299/67 |
| 6918 | X2 | 1989 – 1994 | Hetçbek, 3 qapı, Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 3 | 1299/59, 1299/65 |

### Santa Cruz (modelId 4375) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2021 – i.z. | Pikap, ikiqat kabin | Benzin | Tam | Avtomat (AT) | 1 | 2497/190 |

### Santamo (modelId 5257) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 1995 – 2002 | Kompakt-Van | Benzin | Ön | Mexaniki (MT) | 1 | 1997/115 |

### Santro (modelId 9170) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 1998 – 2003 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 999/55 |
| 44 | I Restaylinq | 2003 – 2014 | Hetçbek, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 1086/63 |
| 45 | II | 2018 – 2022 | Hetçbek, 5 qapı | Benzin, Qaz | Ön | Mexaniki (MT) | 2 | 1086/69 |

### Scoupe (modelId 5258) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 1988 – 1996 | Kupe | Benzin | Ön | Mexaniki (MT) | 1 | 1468/84 |

### Solaris (modelId 3296) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2010 – 2014 | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 2 | 1396/107 |
| 44 | I Restaylinq | 2014 – 2017 | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 2 | 1396/107 |
| 45 | II | 2017 – 2020 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1368/100 |
| 46 | II Restaylinq | 2020 – 2022 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1368/100 |

### Sonata N Line (modelId 8546) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 24 | VIII (DN8) | 2019 – 2023 | Sedan | Benzin | Ön | Avtomat (AT) | 1 | 1598/180 |

### Starex (modelId 5259) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 1996 – 2000 | Furqon, Minivan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 6 | 2351/110, 2477/80 |
| 44 | I Restaylinq | 2000 – 2004 | Furqon, Minivan | Benzin, Dizel | Arxa, Tam | Avtomat (AT), Mexaniki (MT) | 6 | 2351/110, 2476/99, 2477/80 |
| 241 | I Restaylinq 2 | 2003 – 2007 | Furqon, Minivan | Benzin, Dizel | Arxa | Avtomat (AT), Mexaniki (MT) | 6 | 2351/110, 2351/135, 2476/101 |

### Staria (modelId 4092) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2021 – i.z. | Furqon, Minivan | Benzin, Dizel, Hibrid, Qaz | Ön | Avtomat (AT), Mexaniki (MT) | 9 | 1598/245, 2199/177, 3470/240, 3470/249, 3470/272 |

### Stellar (modelId 7928) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 1983 – 1993 | Sedan | Benzin | Arxa | Mexaniki (MT) | 1 | 1439/92 |

### Terracan (modelId 111) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2001 – 2004 | Offroader / SUV, 5 qapı | Benzin, Dizel | Arxa, Tam | Avtomat (AT), Mexaniki (MT) | 3 | 2477/101, 3497/194 |
| 44 | I Restaylinq | 2004 – 2007 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam | Avtomat (AT), Mexaniki (MT) | 3 | 2477/101, 3497/194 |

### Tiburon (modelId 470) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I (RC) | 1996 – 1999 | Kupe | Benzin | Ön | Mexaniki (MT) | 1 | 1599/114 |
| 44 | I Restaylinq (RD) | 1999 – 2002 | Kupe | Benzin | Ön | Mexaniki (MT) | 1 | 1599/114 |
| 46 | II Restaylinq (GK) | 2007 – 2009 | Kupe | Benzin | Ön | Mexaniki (MT) | 1 | 1975/143 |

### Trajet (modelId 112) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 1999 – 2004 | Kompakt-Van | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1991/113, 1997/136 |
| 44 | I Restaylinq | 2004 – 2008 | Kompakt-Van | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 3 | 1991/112, 1997/137 |

### Tucson L (modelId 8858) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 18 | IV | 2021 – i.z. | Offroader / SUV, 5 qapı | Benzin, Hibrid | Ön | Avtomat (AT) | 2 | 1497/200, 1999/195 |

### Tuscani (modelId 5260) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2001 – 2009 | Kupe | Benzin | Ön | Mexaniki (MT) | 1 | 1796/132 |

### Veloster (modelId 1299) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2011 – 2015 | Hetçbek, 4 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 1591/132 |
| 44 | I Restaylinq | 2015 – 2017 | Hetçbek, 4 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 1591/132 |
| 45 | II | 2018 – 2022 | Hetçbek, 4 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 1595/204 |

### Venue (modelId 4074) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2019 – i.z. | Offroader / SUV, 5 qapı | Benzin | Ön | Mexaniki (MT) | 1 | 1598/121 |

### Veracruz (modelId 751) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 2006 – 2015 | Offroader / SUV, 5 qapı | Benzin, Dizel | Tam, Ön | Avtomat (AT) | 2 | 2959/240, 3778/260 |

### Verna (modelId 4616) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I (X3) | 1999 – 2005 | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 2 | 1341/85, 1341/86 |
| 45 | II (LC) | 2005 – 2010 | Hetçbek, 3 qapı, Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 6 | 1399/97, 1493/110 |
| 17 | III | 2010 – 2015 | Hetçbek, 5 qapı, Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 6 | 1396/108, 1396/90, 1582/128 |
| 281 | III Restaylinq | 2014 – 2017 | Hetçbek, 5 qapı, Sedan | Benzin, Dizel | Ön | Avtomat (AT), Mexaniki (MT) | 6 | 1396/108, 1396/90, 1582/128 |
| 18 | IV (RB) | 2017 – 2020 | Hetçbek, 5 qapı, Sedan | Benzin | Ön | Mexaniki (MT) | 2 | 1368/100, 1591/123 |
| 232 | IV Restaylinq | 2020 – 2023 | Sedan | Benzin, Dizel | Ön | Avtomat (AT), Avtomat (Robot), Mexaniki (MT) | 3 | 1493/115, 998/120 |
| 19 | V (HC/HCi/YC/MX5) | 2023 – i.z. | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 1497/115 |

### XG (modelId 114) — elan: 0

| genId | Nəsil | İllər | Kuzov | Yanacaq | Ötürücü | Sür. qutusu | Mod | Mühərriklər (cc/hp) |
|---|---|---|---|---|---|---|---|---|
| 32 | I | 1998 – 2003 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 2351/139 |
| 44 | I Restaylinq | 2003 – 2005 | Sedan | Benzin | Ön | Mexaniki (MT) | 1 | 2494/163 |
