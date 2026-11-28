# Elan yaratma — test halları kataloqu (CASES)

> Axın: [`FLOW.md`](FLOW.md). Format: [`docs/flows/README.md`](../README.md). Sahib: `listing-agent`.
> Media halları (format, ölçü, draft, video kəsmə, standart) burada təkrarlanmır — [media CASES](../media/CASES.md).

## Xülasə

- **Son yoxlama:** 2026-11-25, budaq `docs/create-listing-flow`.
- **Cəmi hal:** 120 (+5 təkrar istinad sətri) — ✅ 35 · ✅ BE + 📝 E2E 7 · 📝 60 · 🐞 2 · ⚠️ 4 · ❌ 11 · 🚫 1.
  2026-11-25: əvvəl admin tərəfi yox idi (101 hal) → `ADM` qrupu əlavə olundu (15 hal).
- **📝 = yazılıb, hələ işlədilməyib.** Sahibin göstərişi ilə (2026-11-25: "test axını qur amma işlətmə") yeni e2e
  testləri qaçırılmayıb; README §3-ün tələb etdiyi qırmızı→yaşıl (mutasiya) sübutu da hələ yoxdur. İlk qaçışdan sonra
  hər 📝 ✅/🧪/🐞-yə keçir və ya düzəldilir.
- **🐞** hallar kod oxunuşu ilə tapılıb; testləri `test.fail` ilə yazılıb (xəta düzələndə marker silinir).
  Hələ işlədilmədiyi üçün "testin xətanın real səbəbi ilə uğursuz olduğu" görülməyib.
- **✅** — mövcud unit/inteqrasiya testləri; `dev` 4ad5e5ae-nin push hook-unda (type-check, lint, `npm run test`,
  `mvn test`) keçib. Bu budaqda yenidən işlədilməyib.

**İşə salma (işlədiləndə):** `scripts/e2e/stack.sh up` → `apps/e2e`-də
`E2E_PUBLIC_URL=http://localhost:13000 npx playwright test tests/public/create-listing --project=public` və
`… npx playwright test tests/dealer/create-listing.spec.ts --project=dealer`, `E2E_ADMIN_URL=http://localhost:13001 npx playwright test tests/admin/create-listing.spec.ts --project=admin` (`E2E_PG_CONTAINER`, `E2E_UPLOADS`,
`E2E_MEDIA_BASE` — [E2E_STRATEGY](../../E2E_STRATEGY.md)). Yeni test qəbulu üçün `--repeat-each=10` (10/10).

**Test faylı qısaltmaları.**
E2E (`apps/e2e/tests/…`): `BP` = `public/create-listing/buyer-publish.spec.ts` · `VAL` = `public/create-listing/validation.spec.ts` ·
`GST` = `public/create-listing/guest.spec.ts` · `API` = `public/create-listing/api-rules.spec.ts` ·
`UI` = `public/create-listing/ui-states.spec.ts` · `NC` = `public/create-listing/no-catalog-model.spec.ts` ·
`DLR` = `dealer/create-listing.spec.ts` · `ADMA` = `public/create-listing/admin-api.spec.ts` · `ADMU` = `admin/create-listing.spec.ts` · `DFA` = `public/dealer-flow-audit.spec.ts` · `EDGE` = `public/create-listing-edge-cases.spec.ts` ·
`MGS` = `public/media/media-guest-security.spec.ts` · `OPB` = `public/order-price-breakdown.spec.ts`.
Web unit (`apps/public/src/modules/dashboard/components/create-listing/…`): `LFST` = `listingFormSchema.test.ts` ·
`UPAT` = `usePriceAssessment.test.tsx` · `UASO` = `useAutoSelectSingleOption.test.tsx` · `MSTEP` = `ListingDetailsForm.modificationStep.test.tsx` ·
`PLE` = `pickerLoadErrors.test.tsx` · `SCG` = `SelectedChip.clearGuard.test.tsx` · `LOCF` = `ListingOrderCostsField.test.tsx`.
Backend (`backend/src/test/java/com/cars/…`): `CSIT` = `car/CarServiceIntegrationTest.java` · `CSOL` = `car/CarServiceOrderListingIntegrationTest.java` ·
`LAGT` = `car/ListingAbuseGuardTest.java` · `LAGS` = `car/ListingAbuseGuardSalonQuotaTest.java` · `PNG` = `common/PersonNameGuardTest.java` ·
`MLCT` = `mobile/MobileListingControllerTest.java`.
Mobil (`apps/mobile/test/features/listings/…`): `LSCT` = `presentation/listing_submit_controller_test.dart` ·
`LFCT` = `presentation/listing_form_controller_test.dart` · `LFST-M` = `presentation/listing_form_screen_test.dart` ·
`LDT` = `domain/listing_draft_test.dart` · `AZP` = `domain/az_phone_test.dart`.

## Giriş və marşrutlar — `ENTRY`

| ID | Hal (verilib → edilir → gözlənilir) | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| LISTING-ENTRY-001 | Hər kəs `/elanlar/yarat` açır → başlıq "Elan yerləşdir", marka axtarışı; media/əlaqə/dərc bloku yoxdur | UI-vəziyyət | E2E | e2e | `VAL#LISTING-VAL-001` | 📝 |
| LISTING-ENTRY-002 | Alıcı `/dashboard/create` açır → kabinetə buraxılmır (yalnız DEALER) | təhlükəsizlik | WEB | komponent | `DashboardShell.test.tsx` (AuthGuard rolu) | ✅ |
| LISTING-ENTRY-003 | `/cars/create` → 301 `/elanlar/yarat` | uyğunluq | WEB | — | — | ❌ |
| LISTING-ENTRY-004 | Hər iki səhifə `noindex, nofollow` | SEO | WEB | — | — | ❌ |

## Avtomobil kaskadı — `CASCADE`

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| LISTING-CASCADE-001 | Marka → … → bazar real kataloqla seçilir, sonra qalan bölmələr açılır | müsbət | E2E | e2e | `BP#LISTING-PUB-001` (`fillVehicleDetailsUpToMedia`) | 📝 |
| LISTING-CASCADE-002 | Tək seçimli addım 480 ms sonra avtomatik seçilir, istifadəçinin seçimini üstələmir | müsbət | WEB | komponent | `UASO#selects the only available year…`, `#does not overwrite…`, `#selects a single body category…` | ✅ |
| LISTING-CASCADE-003 | Çip görünən an (500 ms) klik seçimi silmir; sonrakı klik silir | kənar | WEB | komponent | `SCG#*` (3 test) | ✅ |
| LISTING-CASCADE-004 | Modeli ləğv et → il və sonrakı addımlar sıfırlanır, media/dərc gizlənir, irəliləyiş 0/5 | UI-vəziyyət | E2E | e2e | `UI#LISTING-UI-005` | 📝 |
| LISTING-CASCADE-005 | Modifikasiya addımı qutu seçiləndən sonra; qutu seçimi yoxdursa ötürücüdən birbaşa | müsbət | WEB | komponent | `MSTEP#*` (3 test) | ✅ |
| LISTING-CASCADE-006 | Marka/model siyahısı yüklənmədi → "yüklənmədi" + yenidən cəhd (heç vaxt "nəticə yoxdur" yox) | şəbəkə | WEB | komponent | `PLE#*` (4 test) | ✅ |
| LISTING-CASCADE-007 | Ləğvdən sonra avtomatik seçim dayanır (yenidən doldurmur) | kənar | WEB/MOB | unit | `LFST#is a clear when…`, `LFCT#clearing an answered field pauses the auto-select cascade…` | ✅ |
| LISTING-CASCADE-008 | Bazar addımı yalnız meta-da bazar varsa və rəng seçiləndən sonra | kənar | E2E | e2e | `fillVehicleDetailsUpToMedia` (dolayı) | ⚠️ ayrıca hal yoxdur |

## Kataloqsuz model — `NOCAT`

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| LISTING-NOCAT-001 | Nəsli olmayan model → yanacaq/mühərrik/at gücü/qutu soruşulur, mühərrik cc ilə saxlanır, `generationId` boş | müsbət | E2E | e2e | `NC#LISTING-NOCAT-001` (model stenddən API ilə tapılır, tapılmasa xəta) | 📝 |
| LISTING-NOCAT-002 | Mühərrik və at gücü boş → hər ikisinin mesajı görünür, sorğu yoxdur | mənfi | E2E | e2e | `NC#LISTING-NOCAT-002` | ✅ (2026-11-27 — FLOW §9 #4 düzəldi) |
| LISTING-NOCAT-003 | Elektrik avtomobil kataloqsuz yolda mühərrik həcmi tələb olunmamalıdır (sifarişlə kalkulyatorunda olmur) | kənar | WEB | unit | `LFST#lets an electric car skip the engine size` yalnız sifarişlə üçündür; `validateStep1` üçün test yoxdur | ❌ (FLOW §9 #9) |

## Klient validasiyası — `VAL`

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| LISTING-VAL-001 | Kaskad bitənə qədər dərc düyməsi və bölmələr yoxdur, bitəndə görünür | UI-vəziyyət | E2E | e2e | `VAL#LISTING-VAL-001` | 📝 |
| LISTING-VAL-002 | Rəng seçilməyib → "Rəngi seçin." | mənfi | E2E | e2e | `VAL#LISTING-VAL-002…008` | 📝 |
| LISTING-VAL-003 | Qiymət boş → "Düzgün qiymət daxil edin." | mənfi | E2E | e2e | `VAL#LISTING-VAL-002…008` | 📝 |
| LISTING-VAL-004 | Yürüş boş → "Yürüşü daxil edin." | mənfi | E2E | e2e | `VAL#LISTING-VAL-002…008` | 📝 |
| LISTING-VAL-005 | Şəhər seçilməyib → "Şəhəri seçin." | mənfi | E2E | e2e | `VAL#LISTING-VAL-002…008` | 📝 |
| LISTING-VAL-006 | Ad boş → "Adınızı daxil edin."; nömrə boş → nömrə mesajı | mənfi | E2E | e2e | `VAL#LISTING-VAL-002…008` | 📝 |
| LISTING-VAL-007 | Şəkil yoxdur → "Minimum 3, maksimum 25 şəkil əlavə edin." | mənfi | E2E | e2e | `VAL#LISTING-VAL-002…008` | 📝 |
| LISTING-VAL-008 | Əlaqə xətası olanda səhifə əlaqə blokuna, yalnız qiymət/şəhər xətasında qiymət blokuna sürüşür | UI-vəziyyət | E2E | e2e | `VAL#LISTING-VAL-002…008`, `VAL#LISTING-VAL-015` | 📝 |
| LISTING-VAL-009 | Qiymət 0 → qiymət mesajı | kənar | E2E | e2e | `VAL#LISTING-VAL-009…011, 013` | 📝 |
| LISTING-VAL-010 | Səhv nömrə ("123") → "Düzgün mobil nömrə daxil edin (məs: 050 123 45 67)." | mənfi | E2E | e2e | eyni test | 📝 |
| LISTING-VAL-011 | Səhv VIN → "VIN kod 17 simvol olmalıdır (I, O, Q hərfləri olmadan)."; təhqiramiz ad → öz mesajı | mənfi | E2E | e2e | eyni test | 📝 |
| LISTING-VAL-012 | 3-dən az şəkil → mesaj **bir dəfə** görünür, sorğu yoxdur | mənfi | E2E | e2e | `VAL#LISTING-VAL-012` | ✅ (2026-11-27 — FLOW §9 #3 düzəldi, bir dəfə) |
| LISTING-VAL-013 | Qiymət sahəsinə "-" yazmaq olmur ("-500" → "500") | kənar | E2E | e2e | `VAL#LISTING-VAL-009…011, 013` | 📝 |
| LISTING-VAL-014 | Yürüş 0 (yeni) + "Vuruğu var" → "0 km olan yeni avtomobil…" mesajı, sorğu yoxdur | mənfi | E2E | e2e | `VAL#LISTING-VAL-014` | 📝 |
| LISTING-VAL-015 | Tək səhv sahə düzəldilir → mesaj itir, eyni forma bir sorğu ilə dərc olunur | müsbət | E2E | e2e | `VAL#LISTING-VAL-015` | 📝 |
| LISTING-VAL-016 | Validasiya qaydaları: VIN normallaşdırma, şərtlər, sifarişlə tələbləri, redaktədə kilidli sahələr | unit | WEB | unit | `LFST#*` (17 test) | ✅ |
| LISTING-VAL-017 | Təsvir 4000 simvoldan uzun → formada xəbərdarlıq/sayğac | kənar | WEB | unit+e2e | `ListingDescriptionField.test` + `VAL#LISTING-VAL-017` (4008/4000, mesaj, sorğu yox; qısaldınca dərc) | ✅ (2026-11-28 — FLOW §9 #7) |

## Qiymət, nişanlar, təsvir — `PRC`

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| LISTING-PRC-001 | USD, kiçik hərfli/boşluqlu VIN, "Rənglənib", "Kreditlə", "Barter", təsvir → serverdə eyni (VIN böyük hərf) | müsbət | E2E | e2e | `BP#LISTING-PRC-001` | 📝 |
| LISTING-PRC-002 | Qiymət məsləhəti: 450 ms gecikmə, kənar qiymətdə aralıq, xətada heç nə, heç vaxt bloklamır | müsbət | WEB | komponent | `UPAT#*` (6 test) | ✅ |
| LISTING-PRC-003 | Yürüş "mil" seçiləndə km-ə çevrilib saxlanır | uyğunluq | E2E | — | — | ❌ |

## Media (elan tərəfi) — `MEDIA`

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| LISTING-MEDIA-001 | Silinən şəkil saxlanmır; "Əsas şəkil et" ilə seçilən şəkil elanın örtüyüdür | müsbət | E2E | e2e | `BP#LISTING-PUB-004` | 📝 |
| LISTING-MEDIA-002 | Sıra saxlanır, ilk URL örtükdür, təkrar URL bir dəfə saxlanır | müsbət | E2E | e2e (API) | `API#LISTING-API-009` | 📝 |
| LISTING-MEDIA-003 | Format, ölçü, təkrar şəkil, video, qonaq draft-ı | — | — | — | [media CASES](../media/CASES.md) | — |

## Dərc və nəticə — `PUB`

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| LISTING-PUB-001 | Alıcı tam formanı doldurur → bir `POST /api/cars`, "Elan yaradıldı", serverdə: `PENDING_REVIEW`, slug `{id}-…`, qiymət/yürüş/şəhər/əlaqə, 3 şəkil sırası, örtük, nişansız | müsbət | E2E | e2e | `BP#LISTING-PUB-001` | 📝 |
| LISTING-PUB-002 | Telefon (390×844): yapışqan alt düymə dərc edir, desktop düyməsi gizlidir, üfüqi sürüşmə yoxdur | vizual | E2E | e2e | `BP#LISTING-PUB-002` | 📝 |
| LISTING-PUB-003 | Elan yaradılır → `PENDING_REVIEW`, slug id ilə başlayır | müsbət | BE | inteqrasiya | `CSIT#createCar_startsPendingReview_withIdPrefixedSlug` | ✅ |
| LISTING-PUB-004 | = LISTING-MEDIA-001 | — | — | — | — | — |
| LISTING-PUB-005 | "Anladım" → alıcı `/account`-a, yeni elan "Yoxlanılır" | müsbət | E2E | e2e | `BP#LISTING-PUB-001` | 📝 |
| LISTING-PUB-006 | Moderasiyadan əvvəl elan anonimə 404, sahibinə görünür | təhlükəsizlik | E2E/BE | e2e + inteqrasiya | `BP#LISTING-PUB-001`, `CSIT#getCarById_pendingListing_hiddenFromPublic_visibleToOwner` | ✅ (BE) · 📝 (E2E) |
| LISTING-PUB-007 | Yaradılanda satıcıya "yoxlamaya göndərildi" bildirişi gəlir | müsbət | E2E | — | — | ❌ |

## Qonaq — `GST`

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| LISTING-GST-001 | Qonaq formanı doldurur, şəkillər dərhal draft ilə yüklənir, dərcdə OTP, elan `PENDING_REVIEW`, şəkillər elanda | müsbət | E2E | e2e | `EDGE#guest fills the whole form…`, `MGS#1280px…`, `MGS#390px…` | ✅ |
| LISTING-GST-002 | Qonaq üçün qiymət yoxlaması çağırılmır (401 → `/login` formanı itirməsin) | təhlükəsizlik | E2E/WEB | e2e + komponent | `GST#LISTING-GST-002`, `UPAT#a guest filling the create form sends nothing…` | ✅ (WEB) · 📝 (E2E) |
| LISTING-GST-003 | OTP pəncərəsi bağlanır (Escape) → forma tam qalır, elan yaranmır; "Elan yayımla" yenidən açır | UI-vəziyyət | E2E | e2e | `GST#LISTING-GST-003` | 📝 |
| LISTING-GST-004 | Səhv SMS kodu → "Kod yanlışdır. Yenidən cəhd edin.", pəncərə açıq, sorğu yoxdur | mənfi | E2E | e2e | `GST#LISTING-GST-004` | 📝 |
| LISTING-GST-005 | OTP-dən sonra elan yeni hesabındır; əlaqə nömrəsi yazılan nömrədir (təsdiqlənən yox — FLOW §8 risk) | təhlükəsizlik | E2E | e2e | `GST#LISTING-GST-005` | 📝 |
| LISTING-GST-006 | Dərc gedərkən OTP pəncərəsi bağlanmır; dərc xətasında pəncərə bağlanır, xəta formada görünür | UI-vəziyyət | WEB | — | — | ❌ |

## Diler — `DLR`

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| LISTING-DLR-001 | Sahib dərc edir → ad = salon adı, nömrə = salon nömrəsi, "Salon" nişanı, sahələr deaktiv, `/dashboard/listings` | müsbət | E2E | e2e | `DLR#LISTING-DLR-001` | 📝 |
| LISTING-DLR-002 | Deaktiv "Adınız" sahəsi salon adını göstərir | UI-vəziyyət | E2E | e2e | `DLR#LISTING-DLR-002` | ✅ (2026-11-27 — FLOW §9 #1 düzəldi) |
| LISTING-DLR-003 | Klient başqa ad/nömrə/Rəsmi/VIN-yoxlanılıb göndərir → server salonunkunu yazır, nişanları özü hesablayır | təhlükəsizlik | E2E | e2e (API) | `DLR#LISTING-DLR-003` | 📝 |
| LISTING-DLR-004 | Komanda üzvü (satıcı) salon adından dərc edir, elan kimin yaratdığını saxlayır | müsbət | E2E | e2e | `DLR#LISTING-DLR-004` | 📝 |
| LISTING-DLR-005 | Diler `/elanlar/yarat`-dan dərc edir → yenə `/dashboard/listings` | müsbət | E2E | e2e | `DLR#LISTING-DLR-005` | 📝 |
| LISTING-DLR-006 | Aktiv salon: "Salon" var; aktiv olmayan salon: yoxdur | müsbət | BE | inteqrasiya | `CSOL#activeShowroom_inStockListing_isNotForcedByOrder_andGetsSalonChip`, `CSOL#inactiveDealer_inStockListing_hasNoSalonChip` | ✅ |
| LISTING-DLR-007 | Rəsmi yalnız həmin marka üçün aktiv icazə ilə; ləğv/gözləyən icazə və ya bayraqsız icazə → yox | təhlükəsizlik | BE | inteqrasiya | `CSOL#officialDealer_*` (4 test), `CSOL#grantWithoutOfficialFlag_isNotOfficial` | ✅ |
| LISTING-DLR-009 | ⓘ qeydi dilerə aktiv salonun limitini (50/200/50) göstərir | i18n | E2E | e2e | `DLR#LISTING-DLR-009` | ✅ (2026-11-28) |
| LISTING-DLR-008 | Bloklanmış salonun üzvü yarada bilmir → 403 `dealer.disabled` | təhlükəsizlik | BE | inteqrasiya | — (yaratma üçün ayrıca test yoxdur; `DealerAccessService` testləri başqa əməliyyatlar üçün) | ❌ |

## Sifarişlə — `ORD`

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| LISTING-ORD-001 | Diler 7 şəkillə sifarişlə → şəhər yox, mənşə `OTHER`, gömrük daxil deyil, nəqliyyat daxil, "Salon" yox | müsbət | E2E | e2e | `DLR#LISTING-ORD-001`, `OPB#*` | 📝 |
| LISTING-ORD-002 | "Sifarişlə" seçiləndə şəhər sualı yox olur, xərclər bloku görünür | UI-vəziyyət | E2E | e2e | `DLR#LISTING-ORD-002` | 📝 |
| LISTING-ORD-003 | Server: sifarişlə < 7 şəkil → 400 `listing.order_min_photos` | mənfi | E2E | e2e (API) | `DLR#LISTING-ORD-003` | 📝 |
| LISTING-ORD-004 | Forma: sifarişlə 3 şəkil → mesaj 7 şəkil deyir, sorğu yoxdur | mənfi | E2E | e2e | `DLR#LISTING-ORD-004` + `Step3Media.test` | ✅ (2026-11-27 — FLOW §9 #2 düzəldi) |
| LISTING-ORD-005 | Şəxsi satıcıya "Sifarişlə" göstərilmir | təhlükəsizlik | E2E | e2e | `BP#LISTING-PUB-001` | 📝 |
| LISTING-ORD-006 | Server: şəxsi satıcı sifarişlə → 400 `listing.order_not_authorized`; bayraq söndürülü → `listing.order_disabled` | təhlükəsizlik | E2E/BE | e2e + inteqrasiya | `API#LISTING-API-005`, `CSIT#createCar_byOrder_rejectedWhileFeatureFlagOff`, `CSOL#inactiveShowroom_cannotMarkAsOrderListing`, `CSOL#draftShowroom_cannotMarkAsOrderListing` | ✅ (BE) · 📝 (E2E) |
| LISTING-ORD-007 | Sifarişlə kalkulyator sahələri (il, yanacaq, mühərrik, qiymət) dolana qədər kilidli; mənşə məcburi | mənfi | WEB | unit/komponent | `LFST#needs year, fuel type…`, `#blocks a by-order listing…`, `#a by-order listing needs an origin…`, `LOCF#*` | ✅ |
| LISTING-ORD-008 | Sifarişlə qiyməti həmişə gömrüksüz, nəqliyyat daxil — klient nə göndərsə də | təhlükəsizlik | BE | inteqrasiya | `CSOL#byOrder_customsNeverInThePrice_shippingAlwaysIncluded_whateverAClientSends` | ✅ |

## Server qaydaları — `API`

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| LISTING-API-001 | Boş gövdə → 400 `validation.failed`, bütün məcburi sahələr `errors`-da, elan yoxdur | mənfi | E2E | e2e (API) | `API#LISTING-API-001` | 📝 |
| LISTING-API-002 | 2 və 26 şəkil → `errors.imageUrls = validation.photos_required` | kənar | E2E | e2e (API) | `API#LISTING-API-002` | 📝 |
| LISTING-API-003 | İl 1899/2031, qiymət 0, yürüş −1, nömrə formatı, kiçik hərfli VIN, O-lu VIN, təsvir 4001, ad 121 → hər biri öz sahəsi ilə 400 | kənar | E2E | e2e (API) | `API#LISTING-API-003` | 📝 |
| LISTING-API-004 | Yeni + zədə → 400 `listing.new_condition_conflict` | mənfi | E2E/BE | e2e + inteqrasiya | `API#LISTING-API-004`, `CSIT#createCar_newConditionWithDamageFlags_rejected` | ✅ (BE) · 📝 (E2E) |
| LISTING-API-005 | = LISTING-ORD-006 | — | — | — | — | — |
| LISTING-API-006 | Təhqiramiz əlaqə adı → 400 `validation.name_profane` | mənfi | E2E/BE | e2e + unit | `API#LISTING-API-006`, `PNG#*` | ✅ (BE) · 📝 (E2E) |
| LISTING-API-007 | Eyni maşın (eyni VIN, və ya marka/model/il/yürüş ±max(500, 5%)) → 409 `listing.duplicate` | konflikt | E2E/BE | e2e + inteqrasiya | `API#LISTING-API-007`, `CSIT#createCar_sameCarTwice_duplicateGuardTrips` | ✅ (BE) · 📝 (E2E) |
| LISTING-API-008 | Klientin `isOfficial`/`hasShowroom`/`vinVerified`/`status` dəyərləri nəzərə alınmır | təhlükəsizlik | E2E | e2e (API) | `API#LISTING-API-008` | 📝 |
| LISTING-API-009 | = LISTING-MEDIA-002 | — | — | — | — | — |
| LISTING-API-010 | Şəhərsiz sorğu qəbul olunur (yalnız web tələb edir) — mövcud davranışı qeyd edir | kənar | E2E | e2e (API) | `API#LISTING-API-010` | 📝 (FLOW §9 #11 — qərar gözlənilir) |
| LISTING-API-011 | Rədd olunan sorğular kvotaya düşmür; 5 uğurdan sonra 6-cı → 429 | limit | E2E | e2e (API) | `API#LISTING-API-011`, `EDGE#a 6th listing create in a row…` | ✅ (EDGE) · 📝 |
| LISTING-API-012 | Aktiv salon: saatda 6-cı normaldır, 50-ci yox; gözləmə limiti 50; şəxsi satıcı 5/10/5; bloklanmış hesab kvotadan əvvəl rədd | limit | BE | inteqrasiya | `LAGS#*` (4 test) | ✅ |
| LISTING-API-013 | Moderasiya imtinası yalnız zibil məzmunda xəbərdarlıq yazır, forma səhvlərində yox | limit | BE | unit | `LAGT#*` (2 test) | ✅ |
| LISTING-API-014 | Batareya tutumu saxlanır və istəyə bağlıdır | müsbət | BE | inteqrasiya | `CSIT#createCar_batteryCapacity_roundTripsAndStaysOptional` | ✅ |
| LISTING-API-015 | Limit mətnləri aktiv salon üçün düzgün rəqəmi göstərir (50/200/50) | i18n | WEB+MOB | e2e+widget | `DLR#LISTING-DLR-009`, `listing_form_screen_test` (diler) | ✅ (2026-11-28 — FLOW §9 #5) |

## Təhlükəsizlik — `SEC`

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| LISTING-SEC-001 | Anonim: CSRF-siz 403, CSRF ilə 401 | təhlükəsizlik | E2E | e2e (API) | `API#LISTING-SEC-001` | 📝 |
| LISTING-SEC-002 | Təsvir `<script>`, `onerror`, `javascript:` olmadan saxlanır | təhlükəsizlik | E2E | e2e (API) | `API#LISTING-SEC-002` (backend-də `ListingHtmlSanitizer` üçün unit test yoxdur) | 📝 |
| LISTING-SEC-003 | Başqa satıcının təsdiqlənmiş şəkli → 403 `media.not_authorized`, bütün yaratma geri qaytarılır, öz şəkillər sonra işləyir | təhlükəsizlik | E2E | e2e (API) | `API#LISTING-SEC-003` | 📝 |
| LISTING-SEC-004 | Bir elanda olan şəkil ikinci elana qoşula bilmir | təhlükəsizlik | E2E | e2e (API) | `API#LISTING-SEC-004` | 📝 |
| LISTING-SEC-005 | Bizim yükləmə olmayan URL → 4xx `media.*` | təhlükəsizlik | E2E | e2e (API) | `API#LISTING-SEC-005` | 📝 |
| LISTING-SEC-006 | Başqasının qonaq draft URL-i dərc edən hesab tərəfindən qoşula bilir (draftId yoxlanmır) | təhlükəsizlik | BE | — | — (FLOW §8 açıq risk; qərar 2026-11-28: **qalsın** — draftId foto URL-inin içindədir, ona görə "draftId-ni sorğuda göndər" qorumur; real düzəliş ayrıca gizli açar = DB + server + web + mobil, risk/həcm böyük) | ❌ |
| LISTING-SEC-007 | Başqasının elanını redaktə → 403 | təhlükəsizlik | BE | inteqrasiya | `CSIT#updateCar_byNonOwner_forbidden` (redaktə axını) | ✅ |

## Ekran vəziyyətləri — `UI`

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| LISTING-UI-001 | İki dəfə klik → bir sorğu, bir elan | paralellik | E2E | e2e | `UI#LISTING-UI-001` | 📝 |
| LISTING-UI-002 | Dərc gedərkən düymə deaktiv (yüklənir) | UI-vəziyyət | E2E | e2e | `UI#LISTING-UI-002` | 📝 |
| LISTING-UI-003 | Şəbəkə kəsilir → şəbəkə mesajı, forma tam, elan yoxdur; təkrar → bir elan. Yoxlama kartı yalnız hər şey düzgün olanda görünür | şəbəkə | E2E | e2e | `UI#LISTING-UI-003`, `BP#LISTING-PUB-001` | 📝 |
| LISTING-UI-004 | Server rəddi real səbəblə göstərilir ("Bu avtomobil üçün oxşar elan artıq mövcuddur."), düymə yenə aktiv | UI-vəziyyət | E2E | e2e | `UI#LISTING-UI-004` | 📝 |
| LISTING-UI-005 | = LISTING-CASCADE-004 | — | — | — | — | — |
| LISTING-UI-006 | Məlumat qeydi açılır (limitlər), `aria-expanded`, Escape bağlayır | a11y | E2E | e2e | `UI#LISTING-UI-006` | 📝 |
| LISTING-UI-007 | İlk elanın adı növbəti formada avtomatik dolur, nömrə təsdiqlənmiş nömrədir | müsbət | E2E | e2e | `UI#LISTING-UI-007` | 📝 |
| LISTING-UI-008 | İrəliləyiş 0/5 → 5/5 | UI-vəziyyət | E2E | e2e | `BP#LISTING-PUB-001`, `UI#*` (`readyToPublish`) | 📝 |
| LISTING-UI-009 | Səhifə yenilənəndə doldurulmuş forma itir (lokal qaralama yoxdur) | UI-vəziyyət | WEB | — | — (FLOW §9 #8, qərar gözlənilir) | 🚫 hələ tələb deyil |
| LISTING-UI-010 | Forma az/en/ru dillərində (etiketlər, xətalar) | i18n | E2E | — | — | ❌ |

## Admin — `ADM`

Sahibin qaydası (2026-11-25): admin elanı **istifadəçi necə yaradırsa elə** yaradır — eyni forma, yükləmə, validatorlar
(FLOW §3.7). Hallar hədəf davranışı təsvir edir; bu gün fərqli olan yerlər 🐞-dir.

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| LISTING-ADM-001 | Admin paneli "Yeni elan" → istifadəçinin eyni forması açılır (kataloq kaskadı, eyni yükləmə, eyni mesajlar) | uyğunluq | ADMIN | e2e | `ADMU#LISTING-ADM-001` | ✅ (2026-11-27 — ortaq forma; FLOW §9 #14 düzəldi) |
| LISTING-ADM-002 | Kontaktsız gövdə istifadəçininki kimi 400 ilə rədd olunur (ortaq forma kontaktı həmişə göndərir — REAL-CRT-004) | mənfi | ADMIN/BE | e2e (API) | `ADMA#LISTING-ADM-002` | ✅ (2026-11-27; əvvəl köhnə formanın 400-ü — FLOW §9 #13) |
| LISTING-ADM-003 | Düzgün admin elanı dərhal `ACTIVE`, anonimə görünür | müsbət | E2E | e2e (API) | `ADMA#LISTING-ADM-003` | 📝 |
| LISTING-ADM-004 | Admin üçün də eyni validatorlar: şəkil sayı, nömrə formatı, yeni+zədə, təhqiramiz ad | mənfi | E2E | e2e (API) | `ADMA#LISTING-ADM-004` | 📝 |
| LISTING-ADM-005 | Admin elanı istifadəçiyə bağlayır (`userId`) → elan onun kabinetindədir, onun öz yükləmələri işlənə bilər | müsbət | E2E | e2e (API) | `ADMA#LISTING-ADM-005` | 📝 |
| LISTING-ADM-006 | Admin istifadəçinin yükləməsini başqasının (öz) elanına qoşa bilmir → 403 `media.not_authorized` | təhlükəsizlik | E2E | e2e (API) | `ADMA#LISTING-ADM-006` | 📝 |
| LISTING-ADM-007 | Admin olmayan `/api/admin/cars` → 403 | təhlükəsizlik | E2E | e2e (API) | `ADMA#LISTING-ADM-007` | 📝 |
| LISTING-ADM-008 | Admin elanı salona bağlayır (`dealerId`) → salon adı/nömrəsi, Salon/Rəsmi nişanları diler axını ilə eyni | müsbət | E2E | — | — (seed-li diler yalnız `dealer` layihəsində; yazılmayıb) | ❌ |
| LISTING-ADM-009 | Admin yaratmasında limit və təkrar-elan qoruyucusu yoxdur (`LAG` çağırılmır) — **qəsdəndir** (sahibin qərarı 2026-11-28: admin üçün limit olmamalıdır) | limit | BE+ADMIN | e2e | `ADMU#LISTING-ADM-017` (formada limit mətni adminə göstərilmir) | ✅ |
| LISTING-ADM-010 | İstifadəçinin yeni elanı admin növbəsində (`PENDING_REVIEW`), anonimə 404 | müsbət | E2E | e2e (API) | `ADMA#LISTING-ADM-010` | 📝 |
| LISTING-ADM-011 | Admin təsdiqləyir → `ACTIVE`, anonimə görünür, satıcı canlı görür | müsbət | E2E | e2e (API) | `ADMA#LISTING-ADM-011` | 📝 |
| LISTING-ADM-012 | Admin səbəblə imtina edir → `REJECTED`, anonimə 404, satıcı səbəbi görür | müsbət | E2E | e2e (API) | `ADMA#LISTING-ADM-012` | 📝 |
| LISTING-ADM-013 | Təsdiqdə şəkillərə su nişanı vurulur | uyğunluq | BE | — | [media CASES](../media/CASES.md) (`watermarkApprovedListing`) | ⚠️ bu axında ayrıca hal yoxdur |
| LISTING-ADM-014 | Admin real brauzerdə moderasiya kartından təsdiqləyir | müsbət | E2E | e2e | `DFA` (`dealer-flow-audit.spec.ts`, diler elanı; şəxsi satıcı üçün yox) | ⚠️ |
| LISTING-ADM-016 | Admin qabığında forma özü sürüşəndə sidebar/üst panel yerində qalır, səhifə ekrandan uzun olmur, yapışqan panel `<main>`-in üstünə yapışır (1366×768, 1024×768, 390×844) | UI-vəziyyət | ADMIN | e2e | `ADMU#LISTING-ADM-016` | ✅ (2026-11-27 — FLOW §9 #15) |
| LISTING-ADM-017 | Məlumat qeydində adminə "Limitlər: saatda 5…" göstərilmir (adminin limiti yoxdur) | UI-vəziyyət | ADMIN | e2e | `ADMU#LISTING-ADM-017` | ✅ (2026-11-28) |
| LISTING-ADM-015 | Birləşmədən sonra: adminə xas seçimlər (salon/istifadəçiyə bağla, dərhal dərc) ortaq formada | uyğunluq | ADMIN | — | — (kod hələ yoxdur) | ❌ |

## Mobil tətbiq — `MOB`

Mobil ekranlar real cihazda/simulyatorda avtomatik toxunuşla yoxlanmır — bu mühitdə alət yoxdur (`idb` quraşdırılmayıb).

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| LISTING-MOB-001 | Eyni anda iki toxunuş bir göndəriş; uğurda lokal qaralama və fayllar silinir | paralellik | MOB | unit | `LSCT#concurrent taps share one submit and cleanup after success` | ✅ |
| LISTING-MOB-002 | Səhv qaralama lokal rədd olunur, server çağırılmır | mənfi | MOB | unit | `LSCT#invalid draft fails locally without calling the repository` | ✅ |
| LISTING-MOB-003 | Eyni `Idempotency-Key` → eyni elan; səhv açar → 400 əvvəlcədən; anonim → rədd | uyğunluq | BE | inteqrasiya | `CSIT#createCar_sameMobileSubmissionKey_returnsOriginalListing`, `MLCT#invalidIdempotencyKeyIsRejectedBeforeCreation`, `MLCT#anonymousAuthoringIsRejected`, `MLCT#createUsesTheSharedValidatedCarServiceBoundary` | ✅ |
| LISTING-MOB-004 | Nömrə, VIN, qiymət/yürüş/vəziyyət sərhədləri backend ilə eynidir | uyğunluq | MOB | unit | `AZP#*`, `LDT#matches backend contact validation boundaries`, `#…VIN…` (4 test), `#matches backend price mileage and condition boundaries` | ✅ |
| LISTING-MOB-005 | Kaskad: marka/model dəyişəndə asılı seçimlər sıfırlanır, gecikmiş cavab sonuncu seçimi üstələmir | paralellik | MOB | unit | `LFCT#late model response cannot overwrite the latest make`, `#profile cascade resets dependent selections…`, `LFST-M#clearing the make also clears…` | ✅ |
| LISTING-MOB-006 | Qonaq formanı doldurur, dərcdə OTP alt vərəqi; redaktə əvvəlcədən giriş tələb edir | müsbət | MOB | widget | `LFST-M#editing an existing listing still requires signing in first` (yalnız redaktə); qonaq dərci üçün test yoxdur | ⚠️ |
| LISTING-MOB-007 | Diler əlaqə sahələri kilidlidir və salon adını göstərir | uyğunluq | MOB | widget | `listing_contact_section_test.dart` (diler: kilidli, salon adı/nömrəsi draft-a yazılır; şəxsi satıcı: açıq) | ✅ (2026-11-28 — FLOW §9 #16; real cihazda yoxlanmayıb) |
| LISTING-MOB-008 | Göndərmə xətası səbəbi deyir (limit, təkrar, bloklanmış hesab/salon, sifarişlə qaydaları, internet yoxdur…), web ilə eyni sözlər | xəta | MOB | unit | `listing_submit_failure_text_test.dart` | ✅ (2026-11-28 — FLOW §9 #19) |

## Real data ilə uçdan-uca — `REAL`

Sahibin göstərişi (2026-11-25): elan yaratma prosesi **real brauzerdə, addım-addım**, **real elan şəkilləri** və
**real təsvirlərlə**, bütün hallar və səhv seçimlər daxil yoxlanılır; imtina, təsdiq, admin moderasiyası, saytda dərc
və bildirişlər ayrıca ssenarilərdir. Dilerlər hələlik kənarda (seed fotoları S3-də 403 — Komandalar bölməsi).

**Data.** Şəkillər: Wikimedia Commons-dan 5 real avtomobil, 26 orijinal foto (CC BY-SA 4.0, ölçüsü və kodlaşdırması
dəyişdirilməyib) — `apps/e2e/tests/fixtures/real-listings/` + `ATTRIBUTION.md`. Kataloq: stendin real kataloqu
(Camry XV70, Sportage QL, IONIQ I, Mazda 6 GJ, Lexus RX AL20); hər addım **adı ilə** seçilir — "ilk seçim" yox, uyğun
seçim tapılmasa test düşür. Təsvirlər: real elan üslubunda Azərbaycanca mətnlər (şəxsi məlumatsız) —
`real-listings/listings.ts`. Qayda yoxlayıcısı 7–12 rəqəmli hər ədədi nömrə sayır (`ListingRuleChecker.PHONE_IN_TEXT`),
ona görə yaxşı təsvirlərdə belə ədəd yoxdur. Ekranlar: desktop 1280 + telefon 390×844. AI: əsas dəstdə söndürülü
(stend), `REAL-AI` ayrıca dəstdə real Gemini/OpenAI ilə.

Fayllar: `RC` = `public/create-listing/real/create.spec.ts` · `RW` = `…/real/wrong-choices.spec.ts` ·
`RR` = `…/real/rules-auto-reject.spec.ts` · `RM` = `…/real/moderation-approve.spec.ts` · `RJ` = `…/real/moderation-reject.spec.ts` ·
`RA` = `admin/real-create.spec.ts` · `RAI` = `ai/real-ai-moderation.spec.ts`.

### Yaratma — `REAL-CRT`

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| REAL-CRT-001 | Şəxsi satıcı, desktop: Camry 2019 — marka axtarışı, model, il, kuza, nəsil, yanacaq, ötürücü, qutu, modifikasiya, rəng adı ilə; 7 real foto, əsas fotonun dəyişdirilməsi, təsvir, qiymət, yürüş, şəhər, kontakt; yoxlama bloku hər dəyəri göstərir; dərc → "Elan yaradıldı"; serverdə hər sahə eyni, `PENDING_REVIEW`, fotolar ≤1024×768 (nisbət qorunur), sıra və əsas foto eyni | müsbət | E2E | e2e | `RC#REAL-CRT-001` | ✅ |
| REAL-CRT-002 | Qonaq, desktop: Sportage — fotolar girişdən əvvəl draft ilə yüklənir, dərcdə OTP pəncərəsi (real UI), kod → elan həmin nömrənin hesabında, fotolar elanda | müsbət | E2E | e2e | `RC#REAL-CRT-002` | ✅ |
| REAL-CRT-003 | Şəxsi satıcı, telefon 390×844: IONIQ hibrid — bütün addımlar telefonda, aşağı sabit panel ilə dərc, səhifə yana sürüşmür | müsbət | E2E | e2e | `RC#REAL-CRT-003` | ✅ |
| REAL-CRT-004 | Admin paneli "Yeni elan": Lexus RX, salonsuz, kontakt yazılır, kredit faizi 12% → "Elan dərc olundu", dərhal `ACTIVE`, saytda görünür, "Kreditlə — 12% illik" | müsbət | ADMIN | e2e | `RA#REAL-CRT-004` | ✅ |
| REAL-CRT-005 | Admin salon seçir → kontakt salonun adı/nömrəsi ilə kilidlənir, "Sifarişlə" yalnız aktiv salonda | müsbət | ADMIN | — | — (dilerlər kənarda) | ❌ |

### Səhv seçimlər — `REAL-WRG`

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| REAL-WRG-001 | Camry seçildikdən sonra marka Kia-ya dəyişdirilir → model və sonrakı addımlar sıfırlanır; göndərilən elan Sportage-dir (köhnə id-lər qalmır) | mənfi | E2E | e2e | `RW#REAL-WRG-001` | ✅ |
| REAL-WRG-002 | Seçilmiş yanacaq ləğv edilir → sonrakı addımlar boşalır, avtomatik seçim dayanır; yenidən seçiləndə davam edir | mənfi | E2E | e2e | `RW#REAL-WRG-002` | ✅ |
| REAL-WRG-003 | Eyni real foto ikinci dəfə → "artıq əlavə edilib", yüklənmir; foto silinir → 2 foto ilə dərc bloklanır (şəkil mesajı) | mənfi | E2E | e2e | `RW#REAL-WRG-003` | ✅ |
| REAL-WRG-004 | `.jpg` adlı, amma şəkil olmayan fayl → səbəbli rədd, heç nə yüklənmir | mənfi | E2E | e2e | `RW#REAL-WRG-004` | ✅ |
| REAL-WRG-005 | Qiymət boş/0, yürüş boş, şəhər seçilməyib, nömrə səhv formatda, ad təhqiramiz → hər birinin öz mesajı, sorğu getmir; düzəldiləndən sonra dərc olunur | mənfi | E2E | e2e | `RW#REAL-WRG-005` | ✅ |
| REAL-WRG-006 | Qonaq OTP pəncərəsini bağlayır → elan yaranmır, forma və fotolar yerində; yenidən dərc → OTP → elan bir dəfə yaranır | mənfi | E2E | e2e | `RW#REAL-WRG-006` | ✅ |
| REAL-WRG-007 | "Elan yayımla" iki dəfə ard-arda → bir elan | paralellik | E2E | e2e | `RW#REAL-WRG-007` | ✅ |

### Server qaydaları ilə avtomatik imtina (AI-sız) — `REAL-RUL`

Qaydalar AI söndürülü olanda da işləyir (`ListingModerationService.moderateAfterSubmit` 1-ci addım).

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| REAL-RUL-001 | Təsvirdə mobil nömrə → dərhal `REJECTED`, səbəb "Təsvirdə mobil nömrə və ya digər əlaqə məlumatı ola bilməz."; satıcıya "Elanınız imtina edildi … Səbəb: …"; saytda 404 | mənfi | E2E | e2e | `RR#REAL-RUL-001` | ✅ |
| REAL-RUL-002 | Təsvirdə sosial şəbəkə linki → eyni səbəb | mənfi | E2E | e2e | `RR#REAL-RUL-002` | ✅ |
| REAL-RUL-003 | Təsvirdə "ilkin ödəniş" (qiymət ilkin ödəniş kimi) → "Qiymət sahəsində avtomobilin tam satış qiyməti göstərilməlidir." | mənfi | E2E | e2e | `RR#REAL-RUL-003` | ✅ |

### Moderasiya və təsdiq — `REAL-MOD`

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| REAL-MOD-001 | Dərcdən sonra satıcı: zəngdə "Elan moderasiya üçün göndərildi", kabinetdə "Yoxlamada"; anonim: birbaşa link 404, axtarışda və marka səhifəsində yoxdur | müsbət | E2E | e2e | `RM#REAL-MOD-001` | ✅ |
| REAL-MOD-002 | Admin: zəngdə "Yeni elan moderasiyada" (satıcının adı ilə), moderasiya növbəsində real fotolar, satıcı, qiymət | müsbət | ADMIN | e2e | `RM#REAL-MOD-002` | ✅ |
| REAL-MOD-003 | Admin "Təsdiqlə" → təsdiq pəncərəsi → `ACTIVE`; satıcının açıq səhifəsində bildiriş **yenilənmədən** (WebSocket) "Elanınız təsdiqləndi", klik → elanın səhifəsi | müsbət | E2E | e2e | `RM#REAL-MOD-003` | ✅ |
| REAL-MOD-004 | Təsdiqdən sonra saytda: elan səhifəsi (bütün fotolar, təsvir, qiymət, xüsusiyyətlər), axtarış nəticəsi, marka/model səhifəsi; anonim baxır | müsbət | E2E | e2e | `RM#REAL-MOD-004` | ✅ |

### İmtina — `REAL-REJ`

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| REAL-REJ-001 | Hazır səbəb "Tələblərə uyğun olmayan kontent" → satıcıya bildirişdə və kabinetdə dəqiq mətn | mənfi | E2E | e2e | `RJ#REAL-REJ-001` | ✅ |
| REAL-REJ-002 | Hazır səbəb "Minimum şəkil tələbi" | mənfi | E2E | e2e | `RJ#REAL-REJ-002` | ✅ |
| REAL-REJ-003 | Hazır səbəb "Tam qiymət tələbi" | mənfi | E2E | e2e | `RJ#REAL-REJ-003` | ✅ |
| REAL-REJ-004 | Hazır səbəb "Təsvirdə əlaqə məlumatı" | mənfi | E2E | e2e | `RJ#REAL-REJ-004` | ✅ |
| REAL-REJ-005 | Hazır səbəb "Uyğunsuz / saxta şəkillər" | mənfi | E2E | e2e | `RJ#REAL-REJ-005` | ✅ |
| REAL-REJ-006 | "Şəxsi mesaj" — sərbəst mətn satıcıya olduğu kimi çatır | mənfi | E2E | e2e | `RJ#REAL-REJ-006` | ✅ |
| REAL-REJ-007 | "Şəxsi mesaj" boş → imtina göndərilmir | mənfi | ADMIN | e2e | `RJ#REAL-REJ-007` | ✅ |
| REAL-REJ-008 | İmtina olunmuş elan gizlidir: birbaşa link, axtarış, marka səhifəsi; yalnız sahibin kabinetində səbəblə | təhlükəsizlik | E2E | e2e | `RJ#REAL-REJ-008` | ✅ |
| REAL-REJ-009 | Sahib səbəbi görür, redaktə edib düzəldir → yenidən `PENDING_REVIEW` + "moderasiya üçün göndərildi" → admin təsdiqləyir → saytda | müsbət | E2E | e2e | `RJ#REAL-REJ-009` | ✅ |
| REAL-REJ-010 | Sahib imtina olunmuş elanı silir → kabinetdə yoxdur, fotoları serverdə silinir | müsbət | E2E | e2e | `RJ#REAL-REJ-010` | ✅ |
| REAL-REJ-011 | Təsdiqlənmiş elan redaktə olunur → yoxlamaya düşür, saytda gizlənir → admin imtina edir → saytda yoxdur, satıcıya səbəb | mənfi | E2E | e2e | `RJ#REAL-REJ-011` | ✅ |
| REAL-REJ-012 | İmtina pəncərəsinin iki düyməsi fərqli adlanır: «İmtina» bağlayır, «Rədd et» rədd edir (2026-11-26-dək ikisi də "İmtina" idi) | UI-vəziyyət | ADMIN | e2e | `RJ#REAL-REJ-012` | ✅ (R1 düzəldi, `fix/moderation-r1-r2-r4`) |

### Real AI moderasiyası (ayrıca dəst) — `REAL-AI`

Stend AI açıq (`AI_MODERATION_ENABLED=true`), `.env.local`-dakı dev açarları ilə; yalnız əl ilə işə salınır (pullu).

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| REAL-AI-001 | Düzgün real elan → AI təsdiqi; etibarsız (yeni) satıcı → admin növbəsində AI qərarı/provayder/əminlik görünür | müsbət | E2E | e2e | `RAI#REAL-AI-001` | ✅ |
| REAL-AI-002 | Başqa avtomobilin fotoları (Toyota elanında Mazda fotoları) → marka uyğunsuzluğu ilə imtina və ya admin | mənfi | E2E | e2e | `RAI#REAL-AI-002` | ✅ |
| REAL-AI-003 | Təsvirdə təhqir → təhlükəsizlik yoxlaması imtinası ("Tələblərə uyğun olmayan kontent paylaşımı") | mənfi | E2E | e2e | `RAI#REAL-AI-003` | ✅ |
| REAL-AI-004 | Qeyri-real qiymət (2019 Camry 900 AZN) → avtomatik imtina yox, admin növbəsində qiymət qeydi; test özü 5 normal qiymətli müqayisə elanı yaradır | kənar | E2E | e2e | `RAI#REAL-AI-004` | ✅ (R4 düzəldi, `fix/moderation-r1-r2-r4`) |

### Tapıntılar (real brauzer, real data, 2026-11-25/26)

Kodu dəyişmədən qeydə alınıb — düzəliş sahibin qərarı ilə, ayrıca budaqda.

| # | Tapıntı | Sübut | Təsir |
|---|---|---|---|
| R1 | **Admin imtina pəncərəsinin iki düyməsi eyni adlıdır** — ləğv `action.cancel` = "İmtina", göndər `action.reject` = "İmtina" | `REAL-REJ-012` (`test.fail`), `apps/admin/src/modules/moderation/views/ModerationView.tsx` (Modal düymələri) | Admin pəncərəni bağlamaq istəyib elanı rədd edə, ya da əksinə edə bilər. **Düzəldi 2026-11-26** (`fix/moderation-r1-r2-r4`): `action.reject` → «Rədd et» / Reject / Отклонить (en/ru-da səhvən "Cancel"/"Отменить" idi) — 4 admin imtina pəncərəsi |
| R2 | **Saytın keş yenilənməsi admin əməliyyatını bloklayır** — `FrontendRevalidateService` `new RestTemplate()` (vaxt limiti yoxdur) ilə sinxron çağırılır, tranzaksiyanın içində (təsdiq, imtina, yaratma, redaktə) | stenddə təsdiq 17–36 s (Next səhifəni kompilyasiya edərkən), isti səhifədə 0.2–1.7 s | Sayt yavaşlasa/ilişsə admin əməliyyatı da ilişir, DB tranzaksiyası açıq qalır. **Düzəldi 2026-11-26**: commit-dən sonra, `revalidateExecutor`-da, 2 s/10 s timeout (`FrontendRevalidateClient`) — stenddə təsdiq/imtina 0.2–5.6 s (soyuq), 0.2–0.8 s (isti) |
| R3 | **CSRF rəddi səssizdir** — `JsonAccessDeniedHandler` hər `AccessDeniedException`-ı (CSRF daxil) `auth.forbidden` kimi qaytarır, loq yazmır | test API sorğusu 403 aldı, backend loqunda heç nə | Səbəb heç yerdə qalmır; sayt 403-də tokeni yeniləyib təkrarlayır, admin RTK təkrarlamır |
| R4 | **Qiymət anomaliyası moderasiyanı çökdürür (yalnız AI açıq)** — `ListingModerationService.java:105-108` mətn qeydini (`note`) `jsonb` `raw_json`-a yazır → `invalid input syntax for type json` → tranzaksiya geri qayıdır ("car N is missing") | `REAL-AI-004` (`test.fail`): 2019 Camry 900 AZN — qərar yoxdur, adminə "Yeni elan moderasiyada" göndərilməyib (0) | Prod-da (AI açıq) qeyri-real qiymətli elan qərarsız qalır, admin xəbər tutmur. **Düzəldi 2026-11-26**: strukturlu JSON + bütün `jsonb` yazıları `asJsonb`-dan keçir; kartda «qiymət 900 AZN, gözlənilən 13 475 AZN – 115 500 AZN (median 38 500 AZN, 6 oxşar elan)» |
| R5 | Bazar və avadanlıq çipləri seçimi yalnız rənglə göstərir, `aria-pressed` yoxdur | `ChipPicker.tsx`, `ExtrasPicker.tsx` | Ekran oxuyucusu seçimi bilmir |
| R6 | Kabinetdə elan siyahısı yüklənməyəndə yalnız "Xəta baş verdi" — səbəbsiz | stend yüklənərkən `/account` ekranı | Səbəb istifadəçidən və loqdan itir |
| R7 | Telefon yoxlaması yalnız 9 rəqəmə baxır — sabit xətt (012…) həm formada, həm serverdə keçir | `normalizeAzPhone`, `CreateCarRequest` (`REUSE_MAP` B2) | Elan kontaktı mobil olmaya bilər |
| R8 | Mazda 6 (2017–2020) kataloqda yalnız Benzin + Mexaniki | stend kataloqu `profile` | Mənbə ilə yoxlanmalıdır (kataloq səhvi olduğu iddia edilmir) |

Stend (mühit, kod xətası deyil): Next dev ilk açılışda səhifəni 15–142 s kompilyasiya edir; bu vaxt proksi sorğunu
kəsə bilər (`⨯ [Error: aborted]`) — forma "Siyahı yüklənmədi" + "Yenidən cəhd et" göstərir (düzgün). Test belə halı
annotasiya ilə qeyd edir (`make-list-load-failed`); yekun qaçışda 0 dəfə.

## Komandalar və nəticələr

| Tarix | Komanda | Nəticə |
|---|---|---|
| 2026-11-25 | — | İşlədilməyib (sahibin göstərişi). Yeni testlər yazılıb, type-check də işlədilməyib. |
| 2026-11-25 | stend `feat/shared-listing-form` (ortaq forma, sayt + admin), `--workers=1 --timeout=120000`: `tests/public/create-listing` + `tests/admin/create-listing.spec.ts` | 46 keçdi, 6 düşdü. **ADM-001: "gözlənilən uğursuzluq əvəzinə keçdi"** — admin "Yeni elan" artıq istifadəçinin kataloq formasıdır (marker birləşmədən sonra silinməlidir). VAL-001, VAL-002…008, UI-003 — tək işlədiləndə keçdi (yavaşlıq). **Testin səhvi (tətbiq düzgün):** PUB-002 — CSS ilə gizlədilmiş desktop düyməsi əlçatanlıq ağacında yoxdur, `toHaveCount(2)` 1 görür; UI-002 — yükləmədə spinner düymənin adına mətn qatır, `name: 'Elan yayımla', exact` tapmır (düymə `disabled` olur). **Diqqət:** bu qaçışın şəkilləri süni səs-küy idi (`car-*-hires.jpg`), real deyil — `REAL` dəsti bunun üçündür. Diler layihəsi işləmədi: seed fotoları `cars-media-dev` S3-də 403 (88-in hamısı). |
| 2026-11-26 | stend `feat/shared-listing-form`, AI söndürülü: `npx playwright test --project=public tests/public/create-listing/real --project=admin tests/admin/real-create.spec.ts --workers=1` | **30/30 keçdi** (16.2 dəq). `REAL-REJ-012` gözlənilən uğursuzluq (🐞 R1). Real 3264×2448 fotolar hər biri ≈1–1.5 s yüklənir, serverdə 1024×768. Təsdiq/imtina isti stenddə 0.2–8.3 s. |
| 2026-11-26 | AI açıq (`E2E_AI_MODERATION=1`, dev Gemini/OpenAI açarları): `E2E_AI=1 npx playwright test --project=ai --workers=1` | 3 keçdi, 1 🐞: AI-001 Gemini APPROVE (əminlik 1.0), yeni satıcı → admin növbəsi; AI-002 Mazda fotoları Toyota elanında → GPT vision REVIEW; AI-003 hədə → OpenAI moderation REJECT; AI-004 → R4. Stend sonra AI söndürülü vəziyyətə qaytarıldı. |
| 2026-11-26 | stend `fix/moderation-r1-r2-r4` (dev + R1/R2/R4), AI söndürülü: real public dəsti | 1-ci qaçış (soyuq): 23 keçdi, 2 düşdü (CRT-001 `/account` soyuq kompilyasiyası 5 s-dən uzun; REJ-010 DELETE Next proxy-də 5.2 s gözlədi — backend silmişdi), 4 serial atlandı; həmin 2 fayl isti stenddə **15/15**. REJ-012 ✅ (R1). Təsdiq/imtina 0.2–5.6 s (əvvəl 17–36 s, R2). CRT-004 işlədilmədi — admin ortaq forması dev-də yoxdur (`feat/shared-listing-form`). |
| 2026-11-26 | eyni stend, AI açıq (yalnız AI-004) | ✅ 1/1: 5 müqayisə Camry Gemini APPROVE → admin təsdiqi; 900 AZN Camry → `price_outlier` REVIEW, JSON `kind=PRICE_OUTLIER`, adminə "Yeni elan moderasiyada", kartda oxunaqlı aralıq (R4). |
| 2026-11-27 | stend `feat/shared-listing-form-v2` (ortaq forma + bugünkü dev), `E2E_LIGHT=1` | admin `create-listing` + `real-create`, `admin-api`, `real/create`, `buyer-publish`, `guest`, `validation`: **28/28 keçdi** (CRT-001 əvvəl prod CSP-nin :18080 şəkillərini bloklamasına görə düşdü — stend düzəldi, sonra 3/3). ADM-001 və ADM-002 ✅. |
