# catalog-make-hyundai — agent qeyd dəftəri

Hər sessiya: tarix, nə araşdırıldı, kök səbəb, nə dəyişdi (əvvəl → sonra), nə həll olunmadı və niyə.

## 2026-10-18 — yaradıldı
- Gecə yoxlaması quruldu; açıq problemlər `NOTES.md`-də, kataloq şəkli `FACTS.md`-də.

## 2026-10-19 — sessiya 1: bilik bazası, import-diff icmalı, lokal düzəlişlər — Done
- Plan: (1) KNOWLEDGE.md qurmaq; (2) uncommitted import diff-inə hökm; (3) mərkəzi checker-in
  `scripts/catalog-verify/state.json`-da qeydə aldığı DƏQİQ mənbə dəyərləri ilə 1.json-da
  yer sayı (seats) boşluqlarını və Elantra N Line illərini düzəltmək. Mənbəyə sorğu YOXDUR
  (koordinator qaydası 2026-10-19) — mənbə datası tələb edən hər şey "canlı yoxlama lazımdır"a.

### Nəticə (Done)
- **Mənbəyə sorğu göndərilmədi** (koordinator: mənbə 403 verir, circuit breaker). Hər şey lokal: 1.json, git, DB, API, `state.json`.
- **KNOWLEDGE.md** quruldu: 85 model (84 kataloq + H 350 artıq), populyar sıra, elan sayları, qəribəliklər, per-model nəsil cədvəlləri.
- **Import diff (HEAD ilə müqayisədə)**: `1.json` dəyişməyib; `vehicle-catalog.json`-da Hyundai: yalnız `adCount` 4125 → 4024
  (təhlükəsiz). Modellər (84), sıra və `modelGroups` HEAD ilə eynidir. `popularMakeIds`-də 29↔163 yer dəyişib — Hyundai deyil, 2-ci yerdə qalır.
- **API vs JSON** (84 model, hər nəslin ilk/son ili + hər il üçün nəsil siyahısı): 0 fərq; yeganə istisna H 350 (DB-də yoxdur).
- **Eyni id-li nəsil** (Kia K4 tipli DB itkisi): Hyundai-də yoxdur. DB nəsil sayları 84/84 model üçün JSON-la eynidir.
- **Düzəlişlər 1.json-da** (dəyərlər checker-in 2026-10-18 canlı müqayisəsindən, `state.json` issue sətirləri):
  | Model | gen | mod id | sahə | əvvəl → sonra |
  |---|---|---|---|---|
  | Grace | 32 | 68131, 68130 | seats | null → 7 |
  | Grandeur | 20 (VI IG) | 52621 | seats | null → 5 |
  | H-1 | 449 | 11477, 11476 | seats | null → 7 |
  | i10 | 46 | 17015 | seats | null → 5 |
  | Santa Fe | 45 | 23047 | seats | null → 5 |
  | Trajet | 44 | 66681, 66670, 66682 | seats | null → 5 |
  | Trajet | 32 | 66663, 66677, 66678 | seats | null → 5 |
  | Elantra N Line | 32 (I) | — | illər | "2020 – 2023"/yearTo 2023 → "2020 – i.z."/yearTo 2026 |
- Test: `mvn -q -Dcars.build.dir=target-verify-hyundai test -Dtest=VehicleCatalogServiceTest` → 30 test, 0 failure, 0 error.
- API spot-check (Elantra 2014 gen 234, Santa Fe 2013 gen 45, Sonata 2016 gen 22): JSON ilə eyni. DİQQƏT: API DB-dən oxuyur —
  yuxarıdakı JSON düzəlişləri saytda yalnız DB sync-dən (`scripts/sync-generation-trees-to-db.py`) sonra görünəcək.

### Həll olunmayanlar (mənbə datası lazımdır — canlı yoxlama növbəsinə)
- 1:5245 Avante — mənbədə gen 22 "VII" 2020–2023 (Benzin/Hibrid/Qaz; AT/Robot/MT), bizdə yoxdur. Modifikasiya id-ləri bilinmir → uydurmuram.
- 1:103 Elantra — bizdəki gen 22 "VII (CN7)" 2020–2023 mənbədə tapılmayıb (çox güman Avante-yə köçürülüb). SİLMƏK TƏHLÜKƏLİDİR:
  Elantra 2021–2022 il seçimi itər (populyar #2, 2022 Elantra elanı id 124 var). İki dəfə canlı təsdiq + Avante VII əlavəsi birlikdə olmadan toxunma.
- 1:472 Azera — mənbədə gen 22 "VII" 2022–i.z. (Benzin, AT), bizdə yoxdur. 1:106 Grandeur — bizdəki gen 22 "VII" 2022–i.z. mənbədə tapılmayıb.
- 1:470 Tiburon — mənbədə gen 45 "II (GK)" 2002–2007 (Benzin, MT), bizdə yoxdur (Tiburon-da 2003–2006 il boşluğu da budur).
  1:105 Coupe — bizdəki gen 45 "II (GK)" mənbədə tapılmayıb. Coupe-dan Tiburon-a köçürmək üçün mod id-ləri lazımdır.
- 1:3605 Palisade — gen 241 mod 81602 (Hibrid 2497cc/334hp, 8 yer) mənbədə yoxdur. Bir dəfə görülüb → silmək üçün 2-ci təsdiq lazımdır.
- 1:8252 Avante N, 1:7926 Click, 1:5241 Custo, 1:9165 Elexio — checker "no generations live" (xəta/timeout), fərq deyil.
- 1:3350 H 350 — shard-da var, kataloq/DB-də yoxdur; mənbənin minik siyahısında olub-olmadığı yoxlanmalıdır.

### Növbəti dəfə üçün ipucları
- Scratchpad bütün agentlərlə paylaşılır — fayllar başqa agentlər tərəfindən üzərinə yazılır. Həmişə `scratchpad/hyundai1/` istifadə et.
- `pgrep -f migrate-catalog-media.py` başqa agentlərin shell sətirlərini də tapır — `ps -o command` ilə yoxla.
- Sonata 2020–2022 il boşluğu (DN8 mənbədə "Sonata N Line" altında) — kod/qərar məsələsi, koordinatora bildirildi.
