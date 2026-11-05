# catalog-make-bmw — agent qeyd dəftəri

Hər sessiya: tarix, nə araşdırıldı, kök səbəb, nə dəyişdi (əvvəl → sonra), nə həll olunmadı və niyə.

## 2026-10-18 — yaradıldı
- Gecə yoxlaması quruldu; açıq problemlər `NOTES.md`-də, kataloq şəkli `FACTS.md`-də.

## 2026-10-19 — ilk tam sessiya (pilot) — Planned
- Qaydalar (koordinator, bu sessiya): `vehicle-catalog.json`, `.claude/agents/CHANGELOG.md`, `FLOW-HEALTH.md` redaktə olunmur;
  mənbəyə heç bir sorğu göndərilmir (yalnız mərkəzi checker). Yalnız `vehicle-generations/3.json` və bu qovluq.
- Plan (3.json, media miqrasiyası bitdikdən sonra):
  1. `yearsLabel`-i olan, amma `yearFrom`/`yearTo`-su boş 25 nəsil üçün illəri label-dən doldurmaq (mənbə dəyəri dəyişmir,
     yalnız bizim törəmə sahələr). Səbəb: `yearInRange` null-u "hər il" sayır → 5-series 2019-da E12 (1976–1981), 7-series
     2019-da E38 təklif olunur.
  2. Importun səssizcə sildiyi 2 nəsli HEAD-dən bərpa: X6 `45` II (F16) 2014–2020 və X6 M `281` III Restaylinq 2023–i.z.
     (canlı yoxlama gələnə qədər; DB-də onsuz da hələ var).

## 2026-10-19 — ilk tam sessiya (pilot) — Done
**Etdiklərim (yalnız `vehicle-generations/3.json`, media miqrasiyasından sonra; dəyişiklik yalnız əlavədir):**
- 25 nəsilə `yearFrom/yearTo` label-dən yazıldı (əvvəl null → məs. 516 `44` 1976–1981, 725 `17` 1994–1998, i7 M70 xDrive `44` 2026–2026).
- Bərpa (HEAD-dən): X6 `45` II (F16) 2014–2020 (1 mod, 60085); X6 M `281` III Restaylinq (F96/G06) 2023–i.z. (1 mod, 76193). Shard: 270 → 272 nəsil.
- `mvn -q -Dcars.build.dir=target-verify-bmw test -Dtest=VehicleCatalogServiceTest` → 30 test, 0 fail, 0 error (paralel agentlərlə toqquşmasın deyə ayrıca qovluq).
- KNOWLEDGE.md yaradıldı.

**Import diff (HEAD → iş ağacı, 2026-10-17) hökmləri:**
- +4 model shard-a (525, 740, X6 M Sport, i7 50 xDrive), +7 nəsil (318 VIII, X5 V, X5 M III Rest., i3 III, i4 `9029` G26, və s.), +156 mod, 0 mod silinməsi;
  M5 G90 Sedan yanacağı Hibrid → Plug-in Hibrid. **Təhlükəsiz** (yalnız əlavə; heç bir elan nəsil id saxlamır).
- X6 `45` və X6 M `281` silinməsi — **TƏHLÜKƏLİ idi** (X6 2014–2019 və X6 M 2023+ yox olardı) → bərpa olundu.
- X6 III Rest. adı F96/G06 → F95/G06 — mənbədən, təhlükəsiz.
- catalog: +225L (2-series qrupuna), +M350 xDrive, +X6 M Sport; populyar qruplar/sıra toxunulmaz; adCount 2317 → 2569. Təhlükəsiz.
  Qeyd: DB-də 225L qrupsuzdur → picker-də ayrıca görünür (koordinatora).

**Tapılan, düzəldə bilmədiyim (kod/DB):**
- `VehicleCatalogService.yearInRange` (null → true) + `computeYears` (null-u atır). Repro:
  `GET /api/vehicle/makes/3/models/group-3/profile?year=2019` → "I Restaylinq (E12) 1976–1981"; `group-4?year=2019` → E38.
  Bütün DB-də 158 belə nəsil (Lexus 97, BMW 25, Infiniti 9, …). DB-dəki 25 BMW sətri üçün UPDATE lazımdır (insert-only sync etmir).
- Eyni gen id ikiqat: 218 `44` (2019–2024 Gran Coupe düşür; `2953?year=2023` və `group-102?year=2023` boş), 315 `32` (E21 1975–1983 düşür;
  `2966?year=1978` boş). Səbəb: `uq_vehicle_generations_model_legacy (model_id, legacy_source_id)` + backfill açarı.
- Checker kor nöqtələri: `build_priority_list` qrup üzvlərini atır (`--model-id 35` də heç nə yoxlamır); shard-da olmayan model "ok" yazılır.
- Mənbəyə sorğu qadağan idi (koordinator + 403) — heç bir model canlı yoxlanmadı; NOTES.md-də BMW hələ 0 model.

**Növbəti dəfə:** NOTES.md-də BMW nəticələri gələndə əvvəlcə X6/X6 M, i4, 525, 218, 315-ə bax; DB UPDATE addımı sahibin qərarıdır.
