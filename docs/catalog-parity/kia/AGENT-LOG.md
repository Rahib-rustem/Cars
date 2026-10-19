# catalog-make-kia — agent qeyd dəftəri

Hər sessiya: tarix, nə araşdırıldı, kök səbəb, nə dəyişdi (əvvəl → sonra), nə həll olunmadı və niyə.

## 2026-10-18 — yaradıldı
- Gecə yoxlaması quruldu; açıq problemlər `NOTES.md`-də, kataloq şəkli `FACTS.md`-də.
- Məlum: 2012 Sorento Hibrid xətası kodda düzəldildi (`supplementModificationsFromSpecs`). İmport `vehicle-catalog.json`-da Kia populyar qruplarını 6→1 edib (commit olunmayıb, bərpa gözləyir).

## 2026-10-19 — tam audit, KNOWLEDGE.md, Sorento seats
Qayda: bu sessiyada mənbəyə heç bir sorğu göndərilməyib (koordinator qadağası) — yalnız lokal JSON, git, DB, API (localhost:8080), NOTES.md.

**Araşdırılan / tapılan**
- `KNOWLEDGE.md` yaradıldı: 74 model, 210 nəsil, 524 modifikasiya, populyar sıra, elan sayları, hər nəsil üçün kuzov/yanacaq/ötürücü/qutu/mühərrik.
- İmport diff: 8.json HEAD ilə eyni; `vehicle-catalog.json` Kia-da yalnız `adCount 2833→2907` (təhlükəsiz). `popularMakeIds`-də 29↔163 yerdəyişməsi var — Kia deyil, koordinatora bildirildi.
- 2012 Sorento API (f8cb5211-dən sonra): gen 45 → Benzin/Dizel/Qaz, gen 46 → Benzin/Dizel, yalnız il → Benzin/Dizel/Qaz. Hibrid yoxdur — HƏLL.
- Sorento II Restaylinq (XM) 2012–2021: 2026-10-18 yoxlamasında `yearsLabel` mənbə ilə eyni çıxıb → mənbənin öz etiketi, dəyişilmədi.
- **Kod xətası (açıq):** eyni model daxilində eyni nəsil id-li iki kart (Forte 32, K3 45, K4 32, Sportage 17). DB unikal açarı `(model_id, legacy_source_id)` + `VehicleCatalogBackfillRunner.backfillGenerationsAndModifications` ikinci kartı atır → JSON-da 210 nəsil, DB-də 206. Ən ağırı: cari **K4 I (2024 – i.z.)** API-də yoxdur (`/api/vehicle/makes/8/models/5203/profile?year=2025` → boş). İmportda (`fetch-external-autocatalog.py` `build_make_shard`) modlar `(model_id, gen_id)` ilə paylandığı üçün hər iki karta eyni modlar düşüb (14 təkrar id). Yoxlayıcı `diff_models` nəsilləri id ilə indekslədiyi üçün bunu görə bilmir.
- **Kod xətası (açıq):** backfill yalnız insert edir → JSON düzəlişləri (seats) DB/API-yə keçmir.
- Elanlarda (17 ədəd) `generation_id`/`modification_id` boşdur; 4 elanda kataloqa uyğun olmayan `fuel_type=ELECTRIC` (Cerato 2013, Optima 2014, Sorento 2016/2017).

**Dəyişiklik (8.json)**
| Model | Nəsil | Mod id | Sahə | Əvvəl → Sonra |
|---|---|---|---|---|
| Sorento | I (BL) gen 32 | 82471 | seats | null → 5 |
| Sorento | I (BL) gen 32 | 82470 | seats | null → 5 |
| Sorento | III Restaylinq (UM, Prime) gen 281 | 79812 | seats | null → 5 |
| Sorento | III Restaylinq (UM, Prime) gen 281 | 80952 | seats | null → 5 |
Başqa heç nə dəyişməyib (diff 4 sətir). `mvn -q -Dcars.build.dir=target-verify test -Dtest=VehicleCatalogServiceTest` → EXIT 0.

**Həll olunmayan / gözləyən**
- 8:122 canlı təkrar yoxlama (seats bağlanmalıdır) — mərkəzi yoxlayıcıya növbə.
- 70 Kia modeli hələ heç canlı yoxlanmayıb (yalnız 447, 917, 5808, 122 yoxlanıb).
- 4 cüt eyni-id nəsil: həm kod (backfill/unikal açar/yoxlayıcı), həm data (hansı mod hansı karta aiddir) — canlı yoxlama + kod düzəlişi lazımdır.
- `Bongo` picker suggestions-da var, kataloqda yox — mənbədə olub-olmadığını yoxlamaq.

**Növbəti dəfə üçün ipucu**
- JSON düzəlişindən sonra API dəyişmirsə — səbəb backfill-in insert-only olmasıdır, JSON-u yox, DB yeniləmə yolunu yoxla.
- Nəsil id-si model daxilində ordinal etiketdir; eyni id iki dəfə görünsə, bu §5.1 xətasıdır.
