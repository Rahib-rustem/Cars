# catalog-make-others — agent qeyd dəftəri

Hər sessiya: tarix, nə araşdırıldı, kök səbəb, nə dəyişdi (əvvəl → sonra), nə həll olunmadı və niyə.

## 2026-10-18 — yaradıldı
- Gecə yoxlaması quruldu; açıq problemlər `NOTES.md`-də, kataloq şəkli `FACTS.md`-də.

## 2026-10-19 — sessiya 1 (Planned)
- Qayda: mənbəyə heç bir sorğu yoxdur (403, circuit breaker). Yalnız lokal JSON, git, DB, localhost:8080 API.
- Plan: INDEX.md (352 marka), top ~10 marka üçün knowledge faylları, import diff hökmləri,
  B7 düzəlişi — `yearFrom/yearTo = null` olan nəsillərə yearsLabel birmənalıdırsa illəri yazmaq (yalnız öz shard-larım).

## 2026-10-19 — sessiya 1 (Done)
Mənbəyə sorğu: 0 (403 + koordinator qadağası). Bütün nəticələr lokal JSON / git HEAD / DB / localhost:8080 əsasındadır.

### Yaradılan sənədlər
- `INDEX.md` — 352 marka: mənbə elan sayı, kataloq/shard model sayı, örtük, nəsil/modifikasiya, bizim elanlar, DB≠JSON, B1, B7, uyğunluq statusu.
- Bilik faylları (11): volkswagen, gaz, mitsubishi, lexus, byd, honda, renault, audi, jeep, porsche, geely (`<slug>.knowledge.md`).

### Data dəyişikliyi (yalnız öz shard-larım)
- B7: 146 nəsildə `yearFrom/yearTo = null` idi → `yearsLabel`-dən dolduruldu (format `YYYY – YYYY|i.z.`, i.z. → 2026, hamısı birmənalı, 0 atlanan).
  Markalar: Lexus 97, Audi 12, Infiniti 9, Mercedes-Maybach 8, Seres Aito 4, DongFeng 4, Honda 2, Suzuki 2, Peugeot/GAC/Mazda/Volvo/Chery/Lifan/Lynk & Co/Soueast 1-er.
  Əvvəl → sonra nümunə: Lexus IS 350 / II (XE20) `2005 – 2008`: (null,null) → (2005,2008).
  Impact: bizim elanlar generation_id saxlamır → elanlara təsir yoxdur; SEO hub-lar elan model adına bağlıdır → təsir yoxdur; picker sırası/qruplar toxunulmayıb. Hökm: safe.
  DİQQƏT (B2): sayt DB-dən oxuyur, DB-də bu illər hələ null-dur → saytda hələ DÜZƏLMƏYİB. Repro: `GET /api/vehicle/makes/14/models/1040/profile?year=2005` → years-da 2005 yoxdur, 15 modifikasiya (Hibrid/Variator daxil) qaytarılır.
- Test: `mvn -q -Dcars.build.dir=target-verify-others test -Dtest=VehicleCatalogServiceTest` → 30/30 keçdi (paralel agentlərlə toqquşmasın deyə ayrıca build dir, sonra silindi).

### Tapıntılar (kod/arxitektura)
- B2: `VehicleCatalogService.computeGenerationsForMake` əvvəl DB-ni (`loadGenerationsFromDatabase`) oxuyur, JSON yalnız marka DB-də tam boş olanda; backfill (`VehicleCatalogBackfillRunner`) default off və insert-only. Nəticə: 52 markada 225 model DB≠JSON, 640 modifikasiya JSON-da var saytda yox, 54 model JSON-da datalı amma DB-də nəsilsiz (Renault Trafic/Dokker, Honda Acty, Mitsubishi L400, Peugeot Bipper, Audi A4 allroad/Q5 e-tron…). Silinən modellər (UAZ 452/Profi, IM LS8 EREV/LS9 EREV) DB-də qaldığı üçün picker-də hələ görünür; IM picker-də `LS8 EREV` / `LS9 EREV` iki dəfə (qrup + köhnə model).
- B1: 25 təkrar gen id, 23 model (siyahı INDEX/bilik fayllarında). Kod: `filterModsByGeneration` / `filterModsByGenerations` yalnız `generationId` ilə süzür; DB backfill təkrar id-nin ikincisini atır, modifikasiyaları birinciyə yapışdırır. Repro: `/api/vehicle/makes/414/models/4714/profile?year=2018&generationId=32` → Lynk & Co 02 I (2018) üçün `Elektro` + `Reduktor` (EU Market 2024 nəslindən sızır).
- B5: 7 097 nəslin 4 902-si (69%) yalnız 1 modifikasiya ilə; elan uyğunsuzluqları: Mitsubishi Pajero Sport 2021 Dizel (kataloqda yalnız Benzin), Jeep Wrangler 2022/2023 PHEV (yalnız Benzin), Haval H6 2025 Elektro (yalnız Benzin), JETOUR T1 2025 (DB-də data yoxdur).
- B6: 235 modeldə nəsillərin örtmədiyi il boşluğu (çoxu real istehsal fasiləsi; siyahı bilik fayllarında).
- Picker: Porsche qrup adları `' Cayenne Coupе Electric'` (kiril е + boşluq), `'Cayenne Electric '`; Bentley `'Continental GT '` (9495) → picker-də iki `Continental GT`; Lexus `ES 350h` ES-series qrupuna daxil deyil.
- Elan datası: #38 GAZ model `21 &quot;Volga&quot;` (HTML-escape DB-də), #66 `GAZel (2705-757)` kataloqda yoxdur.

### Növbəti sessiya üçün
1. Mərkəzi yoxlayıcı (canlı) top makelərə çatanda NOTES fayllarını oxu və B5 boşluqlarını bağla.
2. DB sync qərarı (owner) gəldikdən sonra eyni API repro-ları ilə yenidən yoxla — yalnız sonra "fixed" yaz.
3. Bilik fayllarını Infiniti, Mazda, Daewoo, Fiat, Khazar, Tesla, Lynk & Co, Volvo, Isuzu, ZEEKR, Skoda, Peugeot, Subaru üçün davam et.
