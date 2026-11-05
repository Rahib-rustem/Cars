# catalog-make-toyota — agent qeyd dəftəri

Hər sessiya: tarix, nə araşdırıldı, kök səbəb, nə dəyişdi (əvvəl → sonra), nə həll olunmadı və niyə.

## 2026-10-18 — yaradıldı
- Gecə yoxlaması quruldu; açıq problemlər `NOTES.md`-də, kataloq şəkli `FACTS.md`-də.

## 2026-10-19 — sessiya 1 — PLANNED: checker-in özünün canlı dəyərləri ilə dəqiq düzəlişlər
Status: Planned
Mənbəyə sorğu YOXDUR (koordinator qərarı) — yalnız `scripts/catalog-verify/state.json`-da mərkəzi checker-in
2026-10-19 tapdığı, canlı dəyəri açıq yazılmış fərqlər düzəldilir. Silinmə/əlavə üçün tam məlumat lazım olanlar
"canlı yoxlama lazımdır" siyahısına gedir.
Plan (yalnız `vehicle-generations/23.json`):
1. `seats` boş → mənbə dəyəri: Corolla Verso, Gaia, Granvia, HiAce, Ipsum, Land Cruiser Prado 49802, Lite Ace (21 mod).
2. Corolla Touring: 4 mod cc/doors; gen 220 adı `XII` → `XII (E210)`; gen 8859 `2022 – 2026` → `2022 – i.z.`;
   hər iki nəslə `yearFrom/yearTo` (yoxdur → API il siyahısı boşdur).
3. Kluger V: 74133 cc 2400 → 2362, doors → 5; hər iki nəslə `yearFrom/yearTo`.
4. Nəsil adları: Corolla Verso gen 32 `I (T24)` → `I`; bB gen 32 `I (XU20)` → `I` (mod `generationName` da).
5. Corolla (popular!) gen 220/8859-dan Universal mod-ları 48714, 48715, 73893, 73894 silinir — mənbədə bu
   ID-lər Corolla-da yoxdur, Corolla Touring-də var; DB-də `legacy_source_id` UNIQUE olduğu üçün Corolla
   Touring onları itirib (API-də Touring XII-də MT yoxdur).
Təsir: Toyota elanlarının heç biri bu nəsil/mod-lara istinad etmir (yalnız Prius gen 19/mod 74193 istinad olunur).
Verdikt: təhlükəsiz (JSON). DB/API-yə öz-özünə keçmir — aşağıda.

## 2026-10-19 — sessiya 1 — DONE
Status: Done (JSON) / Blocked (DB-yə keçid, canlı təkrar yoxlama)
**İdxal diff-i (commit olunmamış) — verdikt:**
- `vehicle-catalog.json` Toyota: yalnız `adCount` 2774 → 2673; 215 model, adlar, sıra, `modelGroups` (Prius, Prado, Camry, Corolla, RAV4) HEAD ilə eyni → **təhlükəsiz**.
  `popularMakeIds`-də Toyota 5-ci yerdə qalır (dəyişiklik 163↔29 arasındadır, başqa markalar).
- `23.json` media miqrasiyası: 20 nəsil/mod-un photo/thumbnail URL-i → `catalog/photos/...` (40 sətir), başqa heç nə → **təhlükəsiz**.
**Edilən (46 dəyişiklik, `23.json`, mənbə dəyərləri checker-in 2026-10-19 state.json-undan):**
- seats None → 5/7: Corolla Verso 66099/66100/66096/19900=5; Gaia 66107/66121=5; Granvia 2175/2173=7; HiAce 83793=7, 83794=5, 67595=7, 1293=7, 1302=7;
  Ipsum 19936/66123=5; Land Cruiser Prado 49802=5; Lite Ace 67596/67612/67607/67611=7.
- Corolla Touring: 73894 cc 1800→1798, 73893 1500→1490, 48715 1800→1798, 48714 1200→1197, hamısında doors None→5; gen 220 ad `XII`→`XII (E210)`,
  yearFrom/To None→2018/2022; gen 8859 `2022 – 2026`→`2022 – i.z.`, yearFrom/To None→2022/2026.
- Kluger V: 74133 cc 2400→2362, doors None→5; gen 32 yearFrom/To None→2000/2003; gen 44 None→2003/2007.
- Ad: Corolla Verso gen 32 `I (T24)`→`I`; bB gen 32 `I (XU20)`→`I` (mod generationName da).
- Corolla gen 220 və 8859-dan "Universal, 5 qapı" kateqoriyası (48714, 48715, 73893, 73894) silindi — mənbədə bu ID-lər Corolla Touring-dədir.
  Təsir: Corolla-nın yeganə elanı (2017 Sedan, gen_id yoxdur) toxunulmur; picker-də Corolla XII-də "Universal" yox olacaq (mənbə kimi), Touring-də görünəcək.
**Test:** `mvn -q -Dcars.build.dir=target-verify test -Dtest=VehicleCatalogServiceTest` → 30/30 keçdi.
**API spot-check (DB-dən):** Prius gen 19 (Liftbek/Hibrid/Variator, 1 mod), Camry gen 213 (yalnız Hibrid — mənbədə Benzin də var, açıq), RAV4 gen 19 (Benzin/Hibrid/PHEV, MT+Variator),
Corolla Touring year=2019 → `years=[]` (DB-də illər boşdur — JSON düzəlişi DB-yə çatmayıb).
**Bağlana bilmədi:** API DB-dən oxuyur, backfill/sync yalnız INSERT edir → yuxarıdakı düzəlişlər DB-yə avtomatik keçmir (KNOWLEDGE §6).
Çatışmayan nəsil/mod-lar (Camry 83886, Prado 84045/84047, Allion I, Estima I və s.) mənbəsiz tam dəqiq əlavə edilə bilməz; artıq olanların silinməsi
2-ci canlı təsdiq tələb edir — hamısı "canlı yoxlama lazımdır" siyahısındadır (KNOWLEDGE §4).
**Növbəti dəfə üçün:** checker-in 110 "error"u 403 blokudur, silmə əsası deyil. Scratchpad başqa agentlərlə paylaşılır — öz alt qovluğunu (`toyota23/`) işlət.
