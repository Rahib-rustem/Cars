# catalog-make-chevrolet — agent qeyd dəftəri

Hər sessiya: tarix, nə araşdırıldı, kök səbəb, nə dəyişdi (əvvəl → sonra), nə həll olunmadı və niyə.

## 2026-10-18 — yaradıldı
- Gecə yoxlaması quruldu; açıq problemlər `NOTES.md`-də, kataloq şəkli `FACTS.md`-də.

## 2026-10-19 — ilk sahib sessiyası (yalnız oxuma + analiz; data dəyişikliyi YOXDUR)

**Məhdudiyyət:** koordinatorun əmri ilə mənbəyə heç bir sorğu göndərilmədi (mənbə 403 verir, circuit breaker aktivdir).
İstifadə olundu: 41.json, git tarixi, DB (read-only), `localhost:8080` API, NOTES.md. NOTES.md: 0 yoxlanılıb / 0 açıq —
mərkəzi yoxlayıcı Chevrolet-ə hələ çatmayıb (`state.json`-da `41:*` yoxdur).

**Görülənlər**
- `KNOWLEDGE.md` yaradıldı: data axını, adlandırma/id qaydaları, populyar sıra, 96 model × 205 nəsil cədvəli, populyar 5-in tam
  modifikasiya siyahısı, elan sayları, SEO hub-lar, şübhəli yerlər.
- İmport diff (HEAD-ə qarşı): 41.json **dəyişməyib**. `vehicle-catalog.json` make 41: Damas (1152) `models`+`modelGroups`-dan çıxıb,
  `adCount` 2104→2194; populyar 5 (Cruze, Equinox, Malibu, Cobalt, Aveo) HEAD ilə eynidir; `popularMakeIds`-də 41 qalır.
- DB ↔ 41.json: 441/441 modifikasiya eyni, fərq yalnız Monza (aşağıda).
- API ↔ 41.json: bütün 96 model, hər nəslin hər ili (`?year=`) və hər nəsil üçün 3 il (`?year=&generationId=`) — kuzov, yanacaq,
  ötürücü, qutu, modifikasiya id-ləri. **95 model tam uyğundur**; 33 fərqin hamısı Monza-dadır. Spec qarışığı (f8cb5211) Chevrolet-də
  heç nə əlavə etmir.
- `mvn -q -Dcars.build.dir=target-verify test -Dtest=VehicleCatalogServiceTest` → 30/30 keçdi (Testcontainers DB).

**Tapıntılar**
1. **Monza (5073) duplikat nəsil id-si** — `I (NA Market)` 1975–1977 və `I` 1982–1996 hər ikisi `id=32`. DB unikal açarı
   `(model_id, legacy_source_id)` ikincini atır; onun modu 61882 (Sedan 1.8 FWD) birincinin altına düşür.
   Repro: `GET /api/vehicle/makes/41/models/5073/profile?year=1985` → `generations: []`;
   `?year=1976&generationId=32` → kuzovlar Kupe+Sedan, ötürücü Arxa+Ön (Sedan/Ön səhvdir). Elan yoxdur.
   Kod: `VehicleCatalogBackfillRunner` (~361, `model.getId()+":"+genEntry.getId()`), `scripts/sync-generation-trees-to-db.py`
   (`ON CONFLICT (model_id, legacy_source_id) DO NOTHING`), `V53__vehicle_catalog_tables.sql:83`. Bütün shard-larda 43 belə hal var.
   JSON-da düzəldilmədi: id mənbəyə məxsusdur, uydurma id parity-ni pozar və DB-yə onsuz da çatmaz.
2. **JSON düzəlişləri istifadəçiyə çatmır**: API DB-dən oxuyur, DB sync yalnız INSERT edir. Mövcud nəslin il/ad dəyişikliyi
   yalnız JSON-da qalar → NOTES "resolved" deyər, sayt köhnəni göstərər.
3. **Damas** kataloqdan çıxıb, amma shard və DB-də qalır → picker hələ də göstərir. Silinmədi: iki dəfə canlı təkrar yoxlama
   qaydası, mənbə əlçatmazdır. 0 elan.
4. **Shard natamamlığına işarələr** (elanlar kataloqda olmayan variantlardadır): Aveo T300 Sedan 1.6 AT; Cruze II Hb AT;
   Trax I R 1.4 AT; Malibu IX R 1.5T AT. Səbəb ehtimalı: importer hər kuzov×yanacaq×qutu üçün 1 mod alır, gear/mühərrik
   variantlarını kəşf etmir, timeout olan kombinasiyaları səssizcə atır (`fetch-external-autocatalog.py`, `fetch_combo`).
5. Tacuma/Classic modifikasiyaları qeyri-standart formatdadır (`optionName` "1.6 l / 105 a.g.", `doors` null). Classic illəri
   2004–2008, spec-də isə 2004–2005-dir.
6. Elan datası: elan 12 (Equinox 2020) və 114 (Malibu 2019) `ELECTRIC` göstərir, kataloqda yoxdur. Elan datası səhvdir, kataloq yox.

**Canlı yoxlama lazımdır** (mərkəzi yoxlayıcı üçün): 41:5073, 41:1152, 41:639, 41:1058, 41:2537, 41:970, 41:1940, 41:677, 41:6568, 41:1321.

**Növbəti dəfə üçün ipucu:** NOTES.md dolanda əvvəlcə DB-də nə olduğuna baxın (`db41.tsv` sorğusu KNOWLEDGE §2). JSON düzəlişindən
sonra DB sync addımını `catalog-agent`-ə ötürməyi unutmayın. API≠JSON yoxlama skripti: hər nəslin hər ili üçün `profile`
müqayisəsi (~2 dəq, yalnız localhost).
