# Kataloq — kök problemlər və düzəliş planı (2026-10-19)

13 marka agentinin (12 populyar + qalanlar) hesabatlarından toplanıb. Ayrı-ayrı data səhvləri
bu problemlərin nəticəsidir; bunlar düzəlmədən data düzəlişləri sayta tam çatmır.
Model səviyyəsində canlı yoxlama siyahısı: `LIVE-RECHECK-QUEUE.md`. Marka bilikləri:
`<marka>/KNOWLEDGE.md`, `others/INDEX.md`.

## Kök problemlər

| # | Problem | Miqyas | Nəticə (nümunə) | Kod |
|---|---|---|---|---|
| K1 | **JSON → DB sinxronu yoxdur.** API əvvəl DB-ni oxuyur; backfill default söndürülüb və yalnız INSERT edir (mövcud sətri yeniləmir, silmir, qrup dəyişmir) | 52 marka / 225 model fərqli; 640 modifikasiya saytda yox; 54 modelin DB-də nəsli yox | Agentlərin bütün JSON düzəlişləri (Toyota 46, Hyundai 15, BMW, Changan, 146 nəslin illəri…) saytda görünmür; IM `LS8 EREV` picker-də 2 dəfə, UAZ 452/Profi hələ görünür | `VehicleCatalogService.computeGenerationsForMake`, `VehicleCatalogBackfillRunner`, `scripts/sync-*.py` |
| K2 | **Eyni nəsil id-si model daxilində iki nəslə verilir, DB ikincisini atır** | 26 marka / 40 model / 46 nəsil | Kia K4 2024+, BMW 315 E21, Ford Territory 2022+, Nissan X-Trail T32 Rest., Chevrolet Monza 1982–96 saytda yox; itən nəslin modları birinciyə qarışır (K50 2020-də PHEV, Escort III-də yanlış kuzov) | `V53 UNIQUE (model_id, legacy_source_id)`, backfill ~357–376, `filterModsByGeneration` |
| K3 | **Import natamamdır** — kuzov × yanacaq × qutu üçün 1 modifikasiya; ötürücü və eyni kombinasiyada fərqli mühərrik axtarılmır; timeout səssizcə atılır | 7097 nəslin 4902-si (69%) tək modifikasiya | Elanlarda var, kataloqda yox: Aveo/Cruze/Granta AT, Vesta Variator, Mustang 2017 AT/V8, X-Trail 2.5 4WD, Pathfinder 4WD, Teana qaz | `fetch-external-autocatalog.py` (`fetch_combo`, `discover_modifications_for_target`) |
| K4 | **Yoxlayıcının kor nöqtələri** — qrup üzvlərini yoxlamır; shard-da olmayan modeli "ok" yazır; eyni id-li nəsilləri görmür | Mercedes 726 modelin 683-ü, BMW seriyalarının hamısı heç vaxt yoxlanmayıb | "Hansı markada problem var bilmirik" | `verify-catalog-vs-external.py` (`grouped_model_ids`, `check`, `diff_models`) |
| K5 | **Qrup profilində nəsillər yalnız id ilə birləşir** | Mercedes, BMW qrupları | E-Class W124 (1990) üçün 1957 300 D dizeli; G-Class 2011 dizel yox; CL 2003 boş; EQS 450+ SUV yox | `VehicleCatalogService.mergeGenerationsById` (~814) |
| K6 | **İli olmayan nəsil hər ildə görünür** | DB-də 158 nəsil (Lexus 97, BMW 25…) | BMW 5-series 2019 üçün E12 (1976–81) | `yearInRange` (null → true), `computeYears` |
| K7 | **Heç bir nəslin örtmədiyi illər seçilmir** | 235 model (çoxu real fasilə) | Hyundai Sonata 2020–22 (DN8 mənbədə "Sonata N Line" altında), elan var | `computeYears`, `ListingDetailsForm.tsx` — **məhsul qərarı** |

## Kiçik problemlər
- `vehicle-picker-suggestions.json` = mənbənin əlifba ilə ilk 20 modeli → picker-də "tövsiyə" mənasız (Opel: Adam, Admiral…; mövcud olmayan Bongo, Atleon, Aerotown).
- Mövcud olmayan / nəsilsiz model üçün `/profile` 404 əvəzinə standart kuzov siyahısı verir.
- Ad çirkləri: Porsche qrup adlarında kiril "е" və boşluq (Cayenne Electric 2 dəfə), Bentley `"Continental GT "`.
- Mod id DB-də qlobal unikaldır — iki modeldə eyni mod id-si olanda biri düşür (AMG GT 43/63).
- `/picker-models` populyarlardan sonra ASCII sırası.
- Elan datası: bir neçə elanda real olmayan `fuel_type=ELECTRIC`, `21 &quot;Volga&quot;`.

## Sizin qərarınız lazım olanlar
1. **Ford Transit** — 7 elan var, amma kataloq/picker-də yoxdur (kommersiya). Minik formasında olsunmu?
2. **Sonata 2020–22 tipli boşluqlar (K7)** — il seçimini nəsillərdən asılı etməmək, yoxsa mənbəyə sadiq qalmaq?
3. **Picker "tövsiyələri"** — mənbənin əlifba siyahısı əvəzinə populyar sıra / elan sayı?
4. **Ford populyar sırası** — "Fusion (North America)" əlavə olunsunmu?

## Mənbəni qoruma qaydaları (2026-10-19, `fetch-external-autocatalog.py`)
| | Əvvəl | Sonra |
|---|---|---|
| Sorğular arası | sabit 2 s, 3 paralel | 6 s + təsadüfi 0–4 s (orta ~8 s), tək axın |
| Limit | yox | saatda 450, gündə 3000 (bütün proseslər birlikdə). 2026-10-20: 8000 ilə ~12 saatda ~4350 sorğudan sonra 1 dəfə 403 aldıq (saat tempi problem deyildi, ümumi həcm idi) → qərar: gündəlik sabit limit yoxdur — blok yoxdursa davam, 403 gələndə fasilə (1 s / 12 s) |
| 403/429/503 | 4 dəfə təkrar, 2 dəq-dən ikiqat fasilə, 6-cıdan sonra dayan | **ilk blokda dərhal dayan**, təkrar yox; 1 saat fasilə, 24 saat ərzində ikinci blokda 12 saat |
| Avtomatik iş | hər gecə 03:00, 3 paralel worker | hər 10 dəqiqədən bir yoxlanır: əvvəlki dövrə bitibsə yenisi dərhal başlayır (gecəni gözləmir); 1 worker. Bloku sorğu tempi önləyir, dövrələr arası boşluq yox. Dövrə işlədikcə `caffeinate` Mac-ı yuxuya getməyə qoymur (elektrikə qoşulu halda); qapaq bağlananda yenə yuxuya gedir. 2026-10-20: 1 saatlıq fasilə zamanı Mac yatdı və heç nə davam etmədi → indi ≤ 2 saatlıq fasiləni skript oyaq gözləyir, sonra özü davam edir |

## İlk tam yoxlama nəticəsi (quick, 2026-10-20 14:14 — 5801/5801)
- 4939 uyğun, 862 "fərq". Onlardan **425-i yalançı**: hamısı qrup üzvüdür (BMW 328, Lexus…) — mənbə qrup üzvünə ayrıca səhifə vermir, "nəsil yoxdur" görünür. Skript düzəldildi: əvvəl `mismatch` → indi `unverified` ("problem sayılmır", qrup/marka səhifəsi ilə yoxlanmalıdır).
- **Real fərq: 437 model**, onlardan 218-i yalnız "yer sayı bizdə boşdur" (importer bu sahəni yazmayıb — kiçik). Qalan **219 model** (populyar markalarda 102): 96 modeldə saytda mənbədəki yanacaq/qutu yoxdur, 46 K2 eyni nəsil id, 45 nəsil bizdə yoxdur, 37 nəsil mənbədə yoxdur, 40 modifikasiya bizdə yoxdur, 16 illər fərqli, 12 ban növü fərqli, 22 qapı sayı, 15 mühərrik həcmi.

## Mənbədən təsdiqlənmiş düzəlişlərin tətbiqi (2026-10-20)
- **Əvvəl:** yoxlayıcı yalnız "fərq var" yazırdı; düzəlişi agent əl ilə edirdi (zəmanətsiz).
- **Sonra:** yoxlayıcı mənbənin cavabını saxlayır (`scripts/catalog-verify/snapshots/<marka>/<model>.json`); `scripts/apply-verified-snapshots.py` fərqi mənbənin dəyəri ilə düzəldir — quru rejimdə `APPLY-PLAN.md`, `--apply` ilə ehtiyat nüsxə + yazma + `APPLIED-<tarix>.md` qeydi. Silmə yoxdur (⏸ — ikinci təsdiq).
- İlk tətbiq: 343 model, 566 dəyişiklik → [APPLIED-2026-10-20.md](APPLIED-2026-10-20.md). Təkrar quru yoxlama: 0 dəyişiklik.
- Yeni nəsillərin şəkilləri `migrate-catalog-media.py --resume` ilə bizim `catalog/...` açarlarına köçürülür.
- **Qalan:** bu JSON hələ sayta (DB) çatmayıb — K1.

## Kataloq səhifəsi boş olan modellər — elan forması ilə yoxlanır (2026-10-20)
- **Düzəliş:** əvvəl bunları "qrup üzvləri" adlandırdıq — səhv idi (kataloqda demək olar bütün modellər qrupdadır; 320, 316 kimi qrup üzvləri normal yoxlanır). Əsl səbəb: mənbənin ictimai kataloq səhifəsi bu 426 model üçün boşdur; datası mənbənin **elan yerləşdirmə formasından** (`fetch-external-posting-catalog.py`, satıcıların istifadə etdiyi API) gəlib.
- Həmin skript əvvəl ortaq tempdən kənar idi və 403-də təkrar cəhd edirdi → indi `fetch_form_data` ortaq budcə + blok qoruyucusundan keçir.
- **`scripts/verify-unpaged-models-formdata.py`:** model başına 1 sorğu ilə illər müqayisəsi. Nəticə: 415 eyni (`ok`, qeyd: "nəsil/modifikasiya hələ yoxlanmayıb"), 10 fərqli, 1 (Seres SF5) heç yerdə data yoxdur. Avtomatik dövrəyə qoşulub (3 gündən bir).
- `--crawl-missing`: fərqli 10 model üçün yalnız çatışmayan illər formadan tam çəkildi → `apply-verified-snapshots.py` **yalnız əlavə** rejimində (`partial`: bizdəkini dəyişmir, adlandırmır, "yalnız bizdə" yazmır — formada cc "2.0 L"-dən oxunur, dəqiq rəqəmi poza bilərdi) → 21 əlavə (BMW 430 F32 + Restaylinq, Premio T26, Prius Alpha, Countryman, Panamera 4 Executive, S 300, V 200, GLS 400, Vito 121, EV5) → K1 91 əmr.
- Bu siyahının köhnə adı/faylı: [UNVERIFIED-GROUP-MEMBERS.md](UNVERIFIED-GROUP-MEMBERS.md) (105 model, istifadəçi qərarı A — saxlanılır); onların illəri indi formadan təsdiqlənib.

## Git-də nə saxlanır (2026-10-23)
- **Əvvəl:** yoxlayıcının avtomatik yazdığı marka qeydləri (`<marka>/NOTES.md`, `FACTS.md`, `others/<marka>.md`, `others/<marka>.facts.md` — ~720 fayl) və quru plan faylları (`APPLY-PLAN.md`, `RESYNC-PLAN.md`) commit olunurdu; hər dövrə yüzlərlə dəyişiklik yaradırdı.
- **Sonra:** bunlar `.gitignore`-dadır — lokalda yaranmağa davam edir (agentlər oxuyur), git-ə düşmür. Git-də yalnız əl ilə yazılan bilik (`KNOWLEDGE.md`, `others/*.knowledge.md`, `others/INDEX.md`, `AGENT-LOG.md`), bu plan və tətbiq qeydləri (`APPLIED-*`, `RESYNC-APPLIED-*`) qalır.

## Admin düzəlişləri → JSON (2026-10-23)
- **Əvvəl:** admin paneldə kataloq dəyişikliyi yalnız DB-yə yazılırdı; JSON (versiyalı, tam kataloq) geri qalırdı, sinxronizasiya isə admin-in sildiyini JSON-dan yenidən əlavə edərdi.
- **Sonra:**
  - V107: bütün kataloq cədvəllərində `source_synced_at`; `vehicle_catalog_deletions` — admin silmələrinin jurnalı.
  - Admin servisi yeni yaradılan sətrə `a<dbId>` id verir (mənbənin rəqəmli id-ləri ilə toqquşmur, API id-si ilə JSON id-si eynidir) və hər silməni jurnala yazır.
  - `scripts/export-admin-catalog-edits.py`: dəyişdirilmiş (`updated_at > source_synced_at`), yaradılmış və silinmiş marka / qrup / model / nəsil / modifikasiya / ban / seçimləri JSON-a yazır (ehtiyat nüsxə ilə), sonra onları "ixrac olunub" işarələyir. Quru rejim default, `--apply` yazır.
  - `resync-catalog-db.py` ixrac olunmamış silmələri bərpa etmir (🗑).
  - Test (müvəqqəti DB + data kopyası): 7 admin dəyişikliyi ixrac olundu; ixracdan sonra sinxronizasiya və təkrar ixrac — 0 dəyişiklik.

## Deploy qeydi
- Kataloq JSON-u `catalog/photos|thumbs|icons/...` açarlarına istinad edir; fayllar `backend/data/uploads/catalog`-dadır (git-də deyil, ~206 MB). Prod-a data deploy olunmazdan əvvəl `scripts/upload-catalog-media-s3.py` ilə yüklənməlidir, yoxsa yeni nəsillərin şəkli görünməz.
- Prod DB üçün: V104 (backend deploy) → `scripts/resync-catalog-db.py` (quru) → `--apply` (DB_* env ilə).

## İnternet kəsintisi (2026-10-20)
- **Əvvəl:** bağlantı kəsiləndə hər model ~1 dəq təkrar cəhddən sonra `error` yazılırdı və dövrə davam edirdi — uzun kəsintidə yüzlərlə model səhvən "xəta" olur, əvvəlki nəticələri silinir, 3 gün yenidən yoxlanmırdı.
- **Sonra:** şəbəkə xətası model haqqında nəticə sayılmır — heç nə yazılmır (əvvəlki nəticə qalır), ardıcıl 3 belə xətada dövrə dayanır; 10 dəqiqədən bir yeni dövrə qaldığı yerdən davam edir. `error` statuslu modellər növbəti dövrədə dərhal yenidən yoxlanır.

## İki səviyyəli yoxlama (2026-10-19, `--depth quick|deep`)
- **Əvvəl:** hər model üçün bütün yanacaq × qutu birləşmələri soruşulurdu — model başına ~100–150 sorğu, 1 saatda 4 model bitmədi; 5801 model aylarla çəkərdi.
- **Sonra — quick (default):** model başına 1 sorğu (model səhifəsi): nəsillər, adlar, illər, ban növləri, eyni id-li nəsillər, səhifədəki nümunə modifikasiyanın sahələri, saytda olmayan yanacaq/qutu. "Bizdə artıq modifikasiya var" bu səviyyədə yoxlanmır (canlıda hər ban üçün 1 nümunə var). Test: 4 model 44 saniyədə.
- **Sonra — deep:** mühərrik/qutu səviyyəsində tam yoxlama; yalnız populyar markalar və quick-də fərq çıxan modellər (fərq çıxanlar öndə), 30 gündən bir.
- Quick nəticəsi deep-in tapdığı problemləri bağlamır — `deepIssues` saxlanır, birləşdirilir.
- Dövrə: əvvəl quick (bütün kataloq ≈ 13 saat, hər model 3 gündən bir), quick üçün vaxtı çatan model qalmayanda deep (20 model/dövrə, hər model 30 gündən bir).

## Təklif olunan sıra
1. **K4 — yoxlayıcını düzəlt** — ✅ 2026-10-19, kodda (`verify-catalog-vs-external.py`), commit gözləyir:
   - Qrup üzvləri: əvvəl `grouped_model_ids` atılırdı → indi siyahıdadır (5801 model; Mercedes 726, BMW 183), populyar qrup üzvləri öndə.
   - Bizdə data yoxdursa: əvvəl "ok" → indi boş modelə qarşı müqayisə (mənbədə nə varsa "missing" çıxır).
   - Fetch xətası: əvvəl `None` kimi udulurdu → indi `status=error` + real səbəb.
   - Mənbədə nəsil yoxdur: əvvəl "error" → indi bizdə nəsil varsa `mismatch` (silmədən əvvəl 2-ci təsdiq), yoxdursa `ok`.
   - Eyni id-li nəsillər: əvvəl id ilə üst-üstə yazılırdı → indi `id·ad` açarı + `EYNİ NƏSİL ID … — DB yalnız birini saxlayır` xəbərdarlığı.
2. **K1 — JSON → DB resync** — alət hazırdır: `scripts/resync-catalog-db.py` + migration `V104` (`source_synced_at`).
   - Əvvəl: backfill yalnız INSERT edirdi və default söndürülmüşdü → JSON düzəlişləri sayta çatmırdı.
   - Sonra: bir tranzaksiyada əlavə + düzəliş (ad, illər, şəkil, modifikasiyanın nəsli/ban/yanacaq/qutu/ötürücü/cc/at gücü/yer/qapı); **silmə yoxdur** (yalnız DB-də olanlar ⏸ siyahısında); adminkada əl ilə dəyişdirilmiş sətrə toxunmur (`updated_at > source_synced_at`); K2 təkrar nəsil id-də birincisi saxlanır, digəri siyahıya düşür; sonda Redis `vehicle-catalog-changed` siqnalı ilə backend keşi yenilənir.
   - Elanlar nəsil/modifikasiyaya mənbə id-si ilə bağlıdır (`cars.generation_id/modification_id` mətn), sətrin yerində yenilənməsi elanı qırmır.
   - Quru yoxlama: `RESYNC-PLAN.md`; tətbiq: `--apply` → `RESYNC-APPLIED-<tarix>.md`.
   - Keş: əvvəl DB birbaşa yazılanda sayt köhnə datanı backend restart olunana qədər göstərirdi (Redis olmayan mühitdə siqnal heç kimə çatmırdı) → indi `VehicleCatalogDbChangeWatcher` hər dəqiqə kataloq cədvəllərinin imzasını (son `updated_at` + say) yoxlayır, dəyişibsə keşi yeniləyir. Söndürmək: `app.vehicle-catalog.db-watch.enabled=false`.
   - 2026-10-20 tətbiq: 1-ci dövrə 2859 əmr (26 model, 170+7 nəsil, 1143+12 mod əlavə; 386+4 nəsil, 1134+23 mod düzəliş), təkrar quru yoxlama 0.
3. **K2 — eyni id-li nəsillər** — kod hazırdır (2026-10-21), V105 + resync gözləyir:
   - Əvvəl: `UNIQUE(model_id, legacy_source_id)` ikinci nəsli atırdı; 53 nəsil (Camry IV V40, Kia K4 2024+, Sportage III China…) və onların modları saytda yox idi, modlar birinciyə qarışırdı.
   - Sonra: kimlik `(model_id, legacy_source_id, name)` (V105); API id-si `public_id` — mövcud sətirlərdə NULL (mənbə id-si, köhnə elanlar eyni qalır), eyni id-li ikinci nəsil `"<id>-<ilk il>"` alır (məs. `32-2024`) və DB-də saxlanır ki, dəyişməsin. JSON fallback eyni qaydanı yaddaşda tətbiq edir. `resync-catalog-db.py` nəsilləri id+ad ilə tutuşdurur, ikincini öz id-si ilə əlavə edir; backfill runner da eyni.
   - Bütün id-lər frontend/mobil/elanlarda mətn kimi işlənir — format dəyişikliyi kontraktı pozmur.
   - Testlər: `VehicleGenerationIdentityTest`, `VehicleGenerationRepositoryTest` (iki nəsil birlikdə; eyni ad rədd olunur).
   - **K5 (qrup profilində id ilə birləşmə) ayrıca qalır.**
4. **K6 kodu** — ✅ 2026-10-19 (`VehicleCatalogService.effectiveYears/filterGenerationsByYear/yearInRange`, test `VehicleGenerationYearsTest`):
   - İli olmayan nəsil: əvvəl hər ilə uyğun sayılırdı → indi siyahıda illi nəsil varsa çıxarılır; modelin heç bir nəslində il yoxdursa hamısı qalır (filtrləməyə əsas yoxdur).
   - DB-də `year_from/year_to` boş, amma `years_label` dolu (158 sətir): əvvəl ilsiz sayılırdı → indi illər etiketdən oxunur ("2011 – 2016").
   - "i.z." (hazırda istehsalda): əvvəl `yearTo` = məlumatın çəkildiyi il (2026-da donurdu) → indi cari ilə qədər.
   - Yalnız başlanğıc ili olan nəsil: əvvəl il siyahısına düşmürdü → indi başlanğıcdan cari ilə qədər.
5. **K3 — importer**: ötürücü + mühərrik kəşfi, timeout-u udmamaq; mənbə blokdan çıxandan sonra populyar markalar üçün yavaş tam refetch (qlobal limit, açar).
6. Mənbə açılanda `LIVE-RECHECK-QUEUE.md`-ni ardıcıl işlət, agentlər açıq maddələri bağlasın.
