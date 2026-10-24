# catalog-make-land-rover — agent qeyd dəftəri

Hər sessiya: tarix, nə araşdırıldı, kök səbəb, nə dəyişdi (əvvəl → sonra), nə həll olunmadı və niyə.

## 2026-10-18 — yaradıldı
- Gecə yoxlaması quruldu; açıq problemlər `NOTES.md`-də, kataloq şəkli `FACTS.md`-də.

## 2026-10-19 — ilk sahib sessiyası (yalnız oxuma; data dəyişikliyi yoxdur)

**Məhdudiyyət:** koordinatorun əmri ilə mənbəyə heç bir sorğu göndərilmədi (403 + circuit breaker).
İstifadə olundu: 20.json, git, DB (read-only), localhost:8080 API, NOTES.md.

**Araşdırılanlar və nəticələr**
- NOTES.md: Land Rover hələ yoxlanmayıb (0 model) — mərkəzi checker Land Roverə ən sonda çatır
  (`POPULAR_MAKE_ORDER`-də son). Bağlanacaq açıq mənbə fərqi yoxdur.
- JSON ↔ DB ↔ API müqayisəsi (skript: `/private/tmp/claude-501/-Users-rahib-Desktop-generals-cars/f2dc5586-51a9-48b1-9a7b-b24034f91654/scratchpad/lr/cmp.py`):
  41 nəsil, 141 modifikasiya — ad, illər, ban, yanacaq, ötürücü, qutu, cc, hp hamısı eyni. API
  `profile?year&generationId` hər 41 nəsildə JSON-dakı yanacaq/qutu dəstini verir (spec sızması yoxdur).
- Servis DB-dən oxuyur (`computeGenerationsForMake` → `loadGenerationsFromDatabase`), shard yalnız
  DB boş olanda; backfill yalnız insert edir → shard düzəlişi DB resync olmadan sayta çatmır (B2).
- Import diff-i: 20.json-da uncommitted dəyişiklik **yoxdur**; vehicle-catalog.json-da Land Rover
  üçün yeganə fərq `adCount 889 → 1017` (populyar sıra, modellər, qruplar HEAD ilə eynidir). Hökm: təhlükəsiz.
  Kənar: `popularMakeIds`-də "29" və "163" yerlərini dəyişib (Land Roverə aid deyil, xəbər verildi).
- B1: təkrar generation id yoxdur. B5: 6 elandan 2-si kataloqda olmayan mühərriklə (RR Sport 2016
  D 306hp, Velar 2018 D 240hp). B6: yalnız Defender 2017–2018 boşluğu (real fasilə).
- Kənar tapıntı: `GET /api/seo/sitemap` → HTTP 500 (`error.internal`); `/api/seo/landings` 200 qaytarır.
- Test: `mvn -q -Dcars.build.dir=target-verify test -Dtest=VehicleCatalogServiceTest` → 30/30 keçdi
  (testcontainers DB, real carsdb-yə toxunmur).

**Dəyişdirilən fayllar:** yalnız `KNOWLEDGE.md` (yeni) və bu log. `20.json` dəyişmədi.

**Növbəti dəfə üçün:** checker Land Roverə çatanda NOTES.md-ni oxu; mənbə əlavə mühərrik
göstərsə (B5), 20.json düzəlişindən sonra DB resync lazım olacaq — onsuz "düzəldi" demə.
Canlı yoxlama tələb edən siyahı final hesabatdadır (20:240, 20:3347, 20:2451, 20:242, 20:6078 və tam marka).
