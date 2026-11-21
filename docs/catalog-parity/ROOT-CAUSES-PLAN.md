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

## Kəsilən model qaldığı yerdən davam edir (2026-10-25)
- **Nə oldu:** 25 oktyabr 17:01 — DNS kəsintisi, 3 şəbəkə xətası → dövrə dayandı (düzgün). Amma yoxlanan Land Rover modelinin artıq alınmış **857 cavabı** atıldı: 17:11-də yeni dövrə həmin modeli sıfırdan başladı (~2 saat iş və 857 təkrar sorğu itdi).
- **Əvvəl:** "qaldığı yerdən" yalnız **model** səviyyəsində idi — yarımçıq model həmişə başdan.
- **İndi:** `verify-catalog-formdata-full.py` hər boş olmayan cavabı `scripts/catalog-verify/source-cache/<marka>-<model>.jsonl`-a yazır (`SourceReplayCache`); kəsilmədən sonra yeni dövrə həmin cavabları mənbəyə sorğu və gözləmə olmadan götürür, yalnız qalanını soruşur. Model yazılan kimi fayl silinir (növbəti yoxlama həmişə təzə). 24 saatdan köhnə cavab istifadə olunmur; boş cavab saxlanmır (boş addım qəsdən təkrar soruşulur). Nəticədə `sourceRequestsSent` / `sourceAnswersReplayed` sayları yazılır.
- **Testlər:** `scripts/test_verify_catalog_formdata_full.py` `SourceReplayAfterInterruption` — 7 cavabdan sonra şəbəkə kəsilir → ikinci dövrə 7-ni yaddaşdan, qalanını mənbədən alır, nəticə kəsilməmiş yoxlama ilə eynidir; boş/köhnə/yarımçıq sətir halları; mutasiya ilə yoxlanıb (yaddaş söndürüləndə 3 test qırılır).

## Gizli blok (2026-10-23)
- **Nə oldu:** UTC 10–12 arası mənbə 403 əvəzinə **boş səhifə (HTTP 200)** qaytardı. Qoruyucu yalnız 403/429/503-ə baxdığı üçün dayanmadı; ~670 model səhvən "unverified" yazıldı. Gün ərzində 5027 sorğu (gündəlik limit istifadəçi qərarı ilə götürülmüşdü).
- **Əvvəl:** boş səhifə = "bu model üçün səhifə yoxdur". **İndi:** əvvəl datası olan modelin səhifəsi ardıcıl 5 dəfə boş gəlirsə — gizli blok: heç nə yazılmır, ortaq qoruyucu açılır (1 s / 12 s fasilə), dövrə dayanır. Səhv yazılmış 672 model `error` edildi → növbəti dövrədə yenidən yoxlanır.

## Tam yoxlama: mənbənin forması ↔ bizim saytın forması (2026-10-24, `verify-catalog-formdata-full.py`, yoxlama versiyası 3)
- **v3 — mənbədə də hər il üçün tam yol** (istifadəçi: "tam yol keçirilsin"). **Əvvəl (v2):** crawler hər (ban, nəsil) alt-ağacını yalnız bir il üçün açırdı ("il fərq etmir" fərziyyəsi), başqa il üçün yalnız yanacaq/ötürücü yoxlanırdı. **İndi:** `crawl_model_every_year` hər il üçün ban → nəsil → yanacaq → ötürücü → qutu → modifikasiya → yer sayını mənbədən soruşur və hər ilin öz ağacını saxlayır (`yearTrees`); modifikasiyanın göstərildiyi illər (`offeredYears`) və il üzrə yer sayları (`seatsByYear`) qeyd olunur; eyni modifikasiya id-si iki fərqli yolda görünsə — `mənbədə ziddiyyət`, model `ok` ola bilməz. Bizim forma hər il bu ağacla müqayisə olunur. Qiyməti: model başına sorğu ~5–10 dəfə çox (Palisade v2-də 79).
- **Gündəlik limit (2026-10-24, istifadəçi qərarı):** əvvəl 3000, səhər 4000, indi **yoxdur** (`SOURCE_DAILY_CAP=0`; rəqəm verilsə yenə qoyulur). Qoruma: sorğular arası 6–10 s, saatda ≤ 450 (gündə ≤ ~10 800), 403/429/503-də dərhal dayanma, ardıcıl 5 boş səhifədə gizli blok kimi dayanma. Qeyd: 2026-10-23 gizli bloku eyni 6–10 s fasilə ilə, limitsiz ~5000 sorğuda olmuşdu — blok təkrarlansa limitə yenidən baxılır. Hesab (bizim datadan): ~665 min sorğu → saatlıq həddə ~2–2.5 ay; sıra: elanı olan 80 model (~4 gün), 12 populyar marka, qalanı.
- **Blok model yoxlanışının ortasında başlasa** (2026-10-24): **əvvəl** yalnız modelin il siyahısı boş gələndə tutulurdu — ortada boş gələn addım (məs. ötürücü siyahısı) natamam ağac kimi yazıla bilərdi. **İndi** ildən aşağı hər addım mənbənin özünün təklif etdiyi seçimdən gəlir, ona görə boş cavab şübhəlidir: 30 s sonra bir dəfə təkrar soruşulur, yenə boşdursa `EmptyStepError` — model yazılmır (`error`, növbəti dövrədə yenidən), ardıcıl 2 belə modeldə bütün dövrə gizli blok kimi dayanır, digər modellərə keçilmir. Testlər: təkrarda düzələn boş cavab → yoxlama tamamlanır; iki dəfə boş → model yazılmır; simulyasiya: 2 ardıcıl → dayanma, qalan modellər yoxlanmır.
- VPN / IP dəyişmək ilə limitdən yan keçmək təklif edilmir — mənbənin qorumasından qaçmaq olardı (qaydaların pozulması, daimi blok riski).
- **Ad (2026-10-24):** `scripts/catalog-verify-nightly.sh` → `scripts/catalog-verify.sh` — "gecə" adı köhnə idi, yoxlama launchd ilə hər 10 dəqiqədən bir, fasiləsiz işləyir.
- **Sıra (2026-10-24, istifadəçi):** əvvəl populyar 12 marka, sonra digər markalar; hər qrupda **ən tez bitə biləcək marka birinci** (bütün modellərinin təxmini sorğu cəmi ən az olan), marka daxilində ən tez bitən modellər birinci. Məqsəd: markalar bir-bir tez tamamlansın.
- **Kataloqsuz modellər:** **əvvəl** mənbənin formasında il yoxdursa və bizdə də data yoxdursa, sayt yoxlanmadan "tam uyğun" yazılırdı (BMW 02). **İndi** sayt həmişə yoxlanır — mənbə heç nə təklif etmirsə, saytda da il/nəsil olmamalıdır; belə modellər "kataloqsuz (hər iki tərəfdə)" kimi ayrıca sayılır, "tam uyğun" rəqəminə daxil edilmir. Test: mənbə boş + sayt il təklif edir → fərq.
- **Data modeli (V108):** nəsil `offered_years` (mənbə hansı illərdə göstərirsə — 2018 Palisade restaylinqləri də), modifikasiya `offered_years` (yalnız həmin illərdə) və `seats_options` (7 və ya 8); backend filtri bunlara görə (`filterGenerationsByYear`, `filterModsByOfferedYear`, `seatsOptions`); modifikasiyanın adı mənbənin mətni (`optionName`); web + mobil: modifikasiyanın bir neçə yer variantı varsa satıcı seçir, birdirsə avtomatik; seçilmiş yanacaq/qutu çipi kataloq adını göstərir ("Avtomat (AT)").
- **Əvvəl (v0):** "yoxlandı/eynidir" yalnız nəsil/il/ban səviyyəsində və bizim **JSON**-la müqayisə idi; ötürücü heç vaxt dəyişdirilmirdi (K3). Nəticə: Palisade 2026 Restaylinq-də sayt ötürücünü "Ön" avtomatik seçirdi, mənbədə "Ön, Tam".
- **v1 (səhər, 2026-10-24):** saytın formasına qarşı addım-addım, amma boşluqlarla: marka/model siyahısı yox; yanacaq…modifikasiya yalnız nəslin ilk ili üçün; adlar müqayisə olunmurdu (yalnız id); həcm 0.1 L dəqiqliklə; yer sayının yalnız birinci variantı; qapı sayı yox. **Bu natamam yoxlama başladılmışdı — dayandırıldı, nəticələri sayılmır.**
- **İndi (v2)** — hər addımda iki siyahı (mənbənin elan forması ↔ bizim elan formasının çağırdığı API), **id + satıcının oxuduğu ad**, hər iki istiqamətdə:
  - A. **Markalar** (`/makes/grouped`) və **hər markanın modelləri** (`/makes/{id}/picker-models`) ↔ mənbənin bütün marka+model siyahısı (1 sorğu, gündə bir dəfə; yalnız minik `kind=cars`; bizdə olub mənbədə kommersiya/moto olan model ayrıca qeyd olunur). Mənbədə olub bizdə olmayan modellər də crawl olunur (sonrakı əlavə üçün).
  - B. Hər model (`/profile`): 1 illər · 2 **hər il** üçün ban · 3 **hər il+ban** üçün nəsil (ad + il etiketi + şəkil var/yox) · 4 yanacaq · 5 ötürücü · 6 qutu — **hər il üçün** · 7 modifikasiya (id, mənbənin tam adı, dəqiq sm³, at gücü) · 8 yer sayı: mənbənin modifikasiya üçün verdiyi **bütün** variantlar ↔ bizim avtomatik doldurulan + təklif olunan · 9 qapı sayı: ban adındakı rəqəm ↔ modifikasiyanın qapı sahəsi.
  - Mənbənin özü də yoxlanır: crawler hər (ban, nəsil) alt-ağacını bir il üçün açır; nəsil bir neçə ildə görünürsə, başqa il üçün yanacaq və hər yanacağın ötürücüsü yenidən soruşulur — fərqlidirsə `mənbə illərə görə fərqli` (model `ok` ola bilməz).
- Model **yalnız bütün addımlar eyni olanda** `ok` (`full-state.json`: `v: 2`, `siteDiffs`); v2-dən əvvəlki nəticələr sayılmır, yenidən yoxlanır. Siyahı nəticəsi: `lists-state.json`.
- **Testin sübutu** (`scripts/test_verify_catalog_formdata_full.py`, 15 test): sayt mənbənin dəqiq surəti kimi saxtalanır → 0 fərq; sonra hər addımda bir şey sındırılır (il, ban, ban adı, nəsil il etiketi, şəkil, yanacaq, Palisade halı — Tam ötürücü yox, qutu adı, artıq/çatışmayan modifikasiya, ad, sm³, at gücü, yer sayı, bir neçə yer variantı, qapı, yalnız sonrakı ildə fərq, mənbənin il fərqi, marka/model siyahısı). Əks sübut: 22 yoxlama növünün hər biri ayrı-ayrılıqda söndürüləndə ən azı 1 test qırılır. İlk yazılışda "hər il" testi səhvən keçirdi (fərq ilk gəzilən ildə idi) — düzəldildi, indi "yalnız ilk il" mutasiyası onu qırır.
- Snapshot-a kəşf addımları (`discovery`) yazılır → `--site-only` mənbəyə sorğu atmadan, tətbiqdən sonra bizim formanı yenidən yoxlayır.
- Canlı izləmə: `tail -f scripts/catalog-verify/logs/$(date +%F).log` — hər mənbə sorğusu: seçilmiş yol › mənbənin növbəti addımda təklif etdikləri; model sonunda `✓ tam uyğun` / `✗ fərq var` + hər fərq.
- Göstərici: `--status` → "Models identical to the source at every step: X / N" + siyahı fərqləri.
- Kəsilməz rejim: **əvvəl** dövrə = 60 model tam + quick (kataloq səhifəsi) + ilsiz modellər; **indi** dövrə = yalnız tam yoxlama, model limiti yoxdur — gündəlik sorğu limitinə (3000) çatana qədər, limit yenilənəndə launchd (10 dəq) qaldığı yerdən davam edir.
- Mühərrik həcmi mənbənin göstərdiyi dəqiqliklə (0.1 L) müqayisə olunur: mənbənin forması "3.5 l" yazır, bizdə dəqiq 3470 sm³ — eyni sayılır; 3342 (3.3 l) fərqdir.
- Model siyahısı formanın qruplarından (`/model-groups`) götürülür: ilk yazılışda yalnız üst səviyyə (`picker-models`) oxunurdu və "A6" qrupunun içindəki A6/A6 allroad/S6… səhvən "çatışmır" çıxırdı (1162 yalançı fərq) — düzəldildi, test əlavə olundu; modelin qrupu da mənbə ilə tutuşdurulur.
- **Ekran qatı** — `apps/e2e/tests/public/catalog/form-offers-catalog-options.spec.ts`: forma hər addımda API-nin verdiyi seçimlərin hamısını göstərir (gizlədilən/uydurulan yox, seçim varkən avtomatik seçmə yox); Palisade 2025 › SUV › I Restaylinq 2 › Hibrid → ötürücü Ön **və** Tam. Sübut: köhnə datalı stenddə ✘ dəqiq ötürücü addımında, yeni JSON ilə ✔, 5/5 təkrar.
- İlk canlı nəticə (Palisade, 79 mənbə sorğusu, mənbənin il yoxlaması — fərq yox): 129 fərqli addım — yer sayı (mənbədə bir modifikasiyaya 2 variant: 7/8, 5/7), qapı sayı (bizdə boş), nəsil siyahısı (mənbə köhnə illər üçün sonrakı restaylinqləri də göstərir; il etiketi "2022 – 2026" ↔ bizdə "2022 – i.z."). Siyahılar: 59 fərq (5 minik modeli bizdə yox, 30 kommersiya modeli bizim minik kataloqunda, qrup fərqləri).
- **Bu yoxlamanın əhatə etmədiyi:** kommersiya/moto kataloqu (bizim kataloqda yoxdur).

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
   - **2026-11-09 — resync backend-in içinə köçdü, deploy kifayətdir.** Əvvəl: skript hər DB üçün əl ilə işə salınırdı; prod-da heç vaxt işləmədi, JAR-dakı bütün kataloq düzəlişləri prod-da görünmürdü. Sonra: `VehicleCatalogStartupResync` backend açılandan sonra (ayrı axında, sayt bu vaxt keşdəki kataloqla işləyir) eyni qaydalarla (`VehicleCatalogSourceResync`) JSON-u DB-yə yazır — yalnız JSON-un izi (`sha256`, `vehicle_catalog_source_syncs`, V120) son tətbiq olunandan fərqlidirsə; adi restart heç nə yazmır. Bir tranzaksiya + Postgres advisory lock (bir neçə instance-dan yalnız biri yazır); xəta olarsa hamısı geri qaytarılır, səbəb loga yazılır, növbəti açılışda təkrar cəhd. Hər tətbiqin hesabatı (əlavə/düzəliş/toxunulmayan sətirlər) `vehicle_catalog_source_syncs.report`-da qalır. Söndürmək: `app.vehicle-catalog.resync-on-startup=false`. Skript qalır — quru yoxlama hesabatı (`RESYNC-PLAN.md`) üçün.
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
7. **Nəsil addımı banı nəzərə alır (2026-10-30)**: mənbənin formasında sıra il → ban → nəsildir və nəsil siyahısı yalnız həmin ildə seçilmiş banı olan nəsilləri göstərir. Əvvəl bizim forma banı nəzərə almırdı → Range Rover 1972 + "3 qapı" seçiləndə həmin ilin bütün nəsilləri (II … IV) çıxırdı, mənbədə isə yalnız I (LH) var (Land Rover-də 5 modeldə 122 fərq). İndi `VehicleCatalogService.filterGenerationsByCategory` nəsli yalnız həmin ildə həmin banda modifikasiyası varsa göstərir; heç modifikasiyası olmayan nəsil əvvəlki kimi qalır.
8. **Nəslin illəri bana görə (2026-10-30, V111)**: mənbə eyni nəsli seçilmiş bana görə başqa illərlə yazır — LADA 4x4 I Restaylinq 3 qapı "1995 – 2019", 5 qapı "1991 – 2019"; LADA 2329 I bir yarım kabin "1995 – 2019", tək kabin "1995 – 1997". Əvvəl bizdə nəslin bir il yazısı vardı → 46 fərq. İndi JSON-da `yearsLabelByCategory` ({banId: yazı}, yalnız fərqli olan banlar), DB-də `vehicle_generations.years_label_by_category`; forma ban seçiləndən sonra həmin banın yazısını göstərir. `apply-verified-snapshots.py` bunu mənbənin il ağacından doldurur, `resync-catalog-db.py` DB-yə köçürür.
9. **LADA 21103 (`5:1824`)**: mənbənin formasında bu modelin heç bir ili yoxdur; bizdə köhnə `vehicle-model-specs.json` yazısı 2004-ü göstərirdi → yazı silindi (Changan Peak View RV kimi).
10. **Nəslin adı bana görə (2026-11-03, V112)**: mənbə eyni nəsli (eyni id) seçilmiş bana görə başqa adla göstərir — Kia K3 nəsil 45 sedanda "II (China Market) (2019 – 2022)", 5 qapı hetçbekdə "II (BD) (2018 – 2021)"; Kia Forte nəsil 32 sedanda "I (China Market)", hetçbek və kupedə "I (2008 – 2013)". Əvvəl: bizdə nəslin bir adı vardı, köhnə idxal isə eyni id-ni iki ayrı nəsil kimi saxlamışdı → biri "yalnız bizdə" sayılıb silinəndə 22 fərq, saxlananda isə eyni id iki dəfə olduğu üçün 56 fərq (modifikasiyalar itirdi). İndi: JSON-da `nameByCategory` ({banId: ad}, yalnız fərqli olan banlar), DB-də `vehicle_generations.name_by_category`; forma ban seçiləndən sonra həmin banın adını göstərir, elan səhifəsi də elanın modifikasiyasının banına görə adı göstərir. `apply-verified-snapshots.py` bunu `yearsLabelByCategory` ilə eyni yolla mənbənin il ağacından doldurur, `resync-catalog-db.py` DB-yə köçürür.
11. **İl açıq aralıq kimi göndərilirdi — `offeredYears` səhv idi (2026-11-03)**. Sahibin yoxlaması: Kia Optima 2005 Sedan — mənbənin formasında 3 nəsil (I, I Restaylinq, II), bizdə 8 (2018 – 2020 IV Restaylinq-ə qədər).
   - **Səbəb:** mənbə `q[generation_years][]`-i aralıq kimi oxuyur — `[başlanğıc, son]`; tək dəyər "həmin ildən sonrakı hamısı" deməkdir. Mənbənin öz səhifəsi ili iki dəfə göndərir (`…[]=2005&…[]=2005`, brauzerdə şəbəkə sorğuları ilə yoxlanıb), bizim skript bir dəfə göndərirdi → hər il sonrakı illərin ban və nəsillərini də aldı. `apply-verified-snapshots.py` bundan `offeredYears` yazdı, backend isə `offeredYears`-i nəslin öz illərindən üstün tutur → əvvəl düz görünən nəsillər pozuldu. 5 markada (Kia, Land Rover, Changan, LADA, Hyundai Palisade) 423 nəslin 225-də illər nəslin öz aralığından kənara çıxırdı; hamısı dev DB-də idi.
   - **Yoxlama niyə tutmadı:** `verify-catalog-formdata-full.py` bizim saytı eyni səhv sorğu ilə yığılmış nüsxə ilə müqayisə edirdi — dairəvi idi, "0 fərq" heç nəyi sübut etmirdi.
   - **Düzəliş:** (1) 5 markadan nəsil və modifikasiya `offeredYears`-i silindi (fayllar + dev DB, `resync-catalog-db.py --clear offered_years`; əvvəlki nüsxələr `~/avtoline-backups/*offeredyears-strip*`) — nəsillər yenə öz il aralığı ilə süzülür, Optima 2005 → 3 nəsil, yalnız Sedan. (2) `fetch-external-posting-catalog.py` `year_range(year)` → `[il, il]`, hər il sorğusunda; test `YearIsSentAsAClosedRange`. (3) `verify-catalog-formdata-full.py` `CHECK_VERSION = 4` — v3 nəticələrinin hamısı yenidən yoxlanır. (4) `recheck-year-steps.py` — yalnız il → ban → nəsil addımlarını (nəslin alt ağacı ildən asılı deyil) qapalı aralıqla yenidən soruşur; nəslin mənbədəki illəri öz aralığından fərqlənəndə `--apply` `offeredYears` yazır. Cavablar `scripts/catalog-verify/year-steps/`-də, hesabat `YEAR-STEPS-*.md`.
   - **Modifikasiyanın `offeredYears`-i** geri yazılmır: o, nəslin alt ağacını hər il üçün yenidən gəzməyi tələb edir (tam yoxlama v4 edəcək); indi modifikasiya nəslinin illərinə tabedir.
   - **Qayda:** "mənbə ilə eynidir" yalnız mənbənin səhifəsində görünənlə müqayisədən sonra deyilir; öz yığdığımız nüsxə ilə müqayisə sübut deyil.
12. **BMW tətbiqi zamanı tapılan iki skript səhvi (2026-11-11, budaq `data/catalog-bmw`)**:
   - **`apply-verified-snapshots.py` — banın öz adı ilə göstərilən illəri itirirdi.** Əvvəl: nəslin `offeredYears`-i yalnız mənbənin nəsli **öz adı** ilə göstərdiyi illərdən yığılırdı (`offered_years_by_gen`, açar = id + ad). Mənbə eyni nəsli bəzi banlarda başqa adla göstərəndə (`nameByCategory`) o banın illəri atılırdı: BMW 118/120/125 nəsil 45 sedanda "II (F52) 2016 – 2019", hetçbeklərdə "II (F20/F21) 2011 – 2015" — hetçbeklərin 2011–2015-i düşdü, 2014 modeldən tam yox oldu; 220-də Kupe/Kompakt-Van illəri. Sonra: `offered_years()` — il o zaman sayılır ki, mənbə həmin bandakı nəsli ya nəslin öz adı, ya da həmin banın `nameByCategory` adı ilə göstərsin. Test: `test_apply_verified_snapshots.py` (köhnə kodla 2 test düşür).
     Əvvəlki markalara təsiri yoxlanıldı (2026-11-11, yalnız oxuyan): apply `offeredYears`-i yalnız closed-range snapshot-dan yazır — Kia, LADA, Changan, Land Rover-in bütün snapshot-ları köhnə tiplidir, illəri id ilə işləyən `recheck-year-steps.py` yazıb (oflayn hesabat: yalnız məlum maddələr — K3, SC 6360A, bölünmüş Forte/K4/Sportage); Hyundai-ın 33 closed-range modelində banlara görə ad fərqi yoxdur, dev-ə qarşı 33/33 eyni. Zərər yoxdur.
   - **`recheck-generation-variants.py` — bölünəndən sonra qalan nəsildə köhnə ban etiketləri qalırdı.** Əvvəl: variant ayrıca nəslə köçəndə qalan nəslin `nameByCategory`/`yearsLabelByCategory`-sində köçən variantın adı/illəri qalırdı — BMW 315 1975 sedan "I (1934 – 1937)" göstərirdi. Sonra: köçən variantların ad/il etiketləri qalan nəsildən silinir, qalan nəslin öz ban etiketləri saxlanır. Test: `test_recheck_generation_variants.py` (köhnə kodla 2 test düşür).
   - **İl ərzində ad dəyişən nəsil (eyni ban, eyni id):** BMW 315 nəsil 32 — 1934–1937 "I", 1975–1983 "I (E21)" → Kia Sportage kimi iki nəslə bölündü. Variant cavabları mənbəyə yeni sorğu göndərmədən BMW-nin closed-range snapshot-larından quruldu (`year-steps/3-2966.json`, `gen-variants/3-2966-32.json`, `derivedFrom` sahəsi ilə).
   - **Açıq qalan (K3 tipi):** BMW 740 nəsil 22 — 2022–2025 "VII (G70)", 2026 "VII"; mənbə 4 modifikasiyanı hər iki variantın altında göstərir, bizdə modifikasiya id-si bir nəsildə ola bilər. Bölünsə "VII (G70)" boş qalar, ona görə bölünmədi: 2026-da sayt "VII (G70) (2022 – 2026)" yazır, mənbə "VII (2026 – 2026)" — 1 addım fərq. Sahib (2026-11-11): belə saxlanılır.

13. **Bir modifikasiya iki nəsil variantında (2026-11-21, V121, budaq `data/catalog-ford`)**: mənbə eyni nəsil id-sini illərə görə iki adla göstərəndə (K2, bölünür) bəzi modifikasiyaları **hər iki** variantda göstərir — Ford Granada id 32 «I» (1972–1977) və «I (US)» (1975–1980) 6 mühərriki bölüşür. Əvvəl: modifikasiya sətri bir nəslə bağlıdır (`legacy_source_id` unikal), `recheck-generation-variants.py` onu bir variantda saxlayırdı («yerində qalır»), digəri o mühərrikləri itirirdi — Granada «I» 1972–1974 sedan, Territory «CX (China)» 2018–2021 heç ban göstərmirdi; köhnə `shareModificationsBetweenSourceTwins` isə boş əkizə bacısının bütün modifikasiyalarını bacısının illəri ilə köçürürdü. İndi: sətir bir variantda qalır (id dəyişmir — elanlar pozulmur), digər variant onu `sharedModifications` ([{id, offeredYears}]) siyahısında öz illəri ilə saxlayır; JSON-da `sharedModifications`, DB-də `vehicle_generations.shared_modifications`; `VehicleCatalogService.applySharedModifications` hər iki yolda (JSON, DB) onu bu nəslin altında göstərir və köhnə təxmindən əvvəl işləyir. Bölgü skripti, `resync-catalog-db.py`, Java resync və backfill sahəni daşıyır. Testlər: `VehicleGenerationIdentityTest` (5 yeni), `scripts/test_recheck_generation_variants.py` (3 yeni).


14. **Köçürmə mənbənin sildiyini də silir, boşaltdığını da boşaldır (2026-11-21, `RULES_VERSION` 2, budaq `fix/catalog-resync-removes-stale`)**: JSON-dan çıxarılan nəsil/modifikasiya DB-də qalırdı, JSON-da boş olan dəyər DB-də köhnə dəyəri ilə qalırdı. Ford tətbiqindən sonra dev DB-də Escape «IV» və F-150 «IX» yenilərinin yanında qaldı, mod 75354-ün həcmi boşalmadı (əl ilə düzəldildi); prod DB-də də eyni idi.
   - **Əvvəl:** backend başlanğıcdakı resync (`VehicleCatalogSourceResync`) və `resync-catalog-db.py` yalnız əlavə edir və dəyişirdi. Yalnız DB-də olan sətirlər hesabatda «⏸ silinmir» yazılırdı. JSON-da `null` olan dəyər isə ümumiyyətlə yazılmırdı (yalnız `--clear offered_years` ilə).
   - **İndi — silinmə:** yalnız DB-də olan nəsil/modifikasiya silinir, bu şərtlərin hamısı ödənəndə:
     - JSON onun modelini əhatə edir;
     - mənbədən gəlib (adminkada əlavə edilmiş «a…» id-li deyil);
     - adminkada dəyişdirilməyib;
     - heç bir elan ona istinad etmir (`cars.modification_id`; nəsil üçün marka + model + `cars.generation_id`);
     - nəsil üçün: altında modifikasiya qalmayıb.

     Əvvəlcə modifikasiyalar, sonra boşalan nəsillər silinir. Qalanlar «⏸ mənbədə yoxdur, <səbəb> — saxlanıldı» kimi hesabatda yazılır. `--make-id` ilə qismən işlədilən skript heç nə silmir.
   - **İndi — boşaltma:** JSON-un açıq `null` yazdığı göstərici (litr, cc, at gücü, yer, qapı) və JSON-da olmayan jsonb sahələri (`offeredYears`, ban adları/illəri, `sharedModifications`, yer variantları) DB-də də boşaldılır. JSON-da açarın özü yoxdursa, dəyər toxunulmaz qalır. `--clear` bayrağı köhnə əmrlər üçün qalır, artıq heç nə etmir.
   - **`RULES_VERSION` "1" → "2":** hər mühit (prod daxil) yeni jar ilə bir dəfə yenidən köçürür.
   - **Dev DB-də quru yoxlama (2026-11-21):** 9 nəsil və 19 modifikasiya silinir, 89 modifikasiyanın qapı sayı boşaldılır (BMW 218 və s., JSON-da `doors: null`). Silinənlər yoxlanılıb, hamısını mənbə başqa yerə köçürüb:
     - Mini Countryman III → «Countryman C/S» modelləri;
     - VW Caravelle T5 → Transporter/Multivan;
     - Mercedes Viano W447, C 43 AMG W206, Maybach 57 I, Chevrolet Monza «I (NA Market)», Ford Escort «III», Isuzu Trooper I və s.

     Bunlar 2026-10-20 yoxlamasında (`d4353eba`) JSON-dan çıxarılmışdı, DB-də isə qalmışdı. 1 nəsil saxlanıldı (Mercedes Metris — modeli JSON-da yoxdur).
   - **Testlər:** `VehicleCatalogSourceResyncIntegrationTest` — 8 yeni test:
     - mənbənin sildiyi nəsil və modifikasiya silinir;
     - K2 variantı silinir;
     - elanın istifadə etdiyi sətir qalır (2 test);
     - admin sətri qalır;
     - JSON-un əhatə etmədiyi modelə toxunulmur;
     - açıq `null` boşaldılır;
     - açarın olmaması boşaltmır.
