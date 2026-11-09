# Diler analitikası — test halları (CASES)

> Axın: [`FLOW.md`](FLOW.md). Format: `docs/flows/README.md`. Sahib: `dealer-agent`.

## Xülasə

- **Yazılıb:** 2026-11-05, budaq `feat/dealer-growth`. Status: ✅ = keçir (2026-11-06 tam qaçış), ❌ = hələ yazılmayıb (brauzer testləri).

**Test faylı qısaltmaları:**
`HTTP` = `backend/src/test/java/com/cars/analytics/DealerAnalyticsHttpIntegrationTest.java` ·
`WEEK` = `…/analytics/DealerWeeklyReportJobIntegrationTest.java` ·
`MDC` = `…/mobile/MobileDashboardControllerTest.java` ·
`DV` = `apps/public/src/modules/dashboard/views/DashboardView.test.tsx` · `LSV` = `…/views/ListingStatsView.test.tsx` · `SD` = `…/utils/statsDelta.test.ts` ·
`MDCT` = `apps/mobile/test/features/dashboard/presentation/dashboard_controller_test.dart` · `MDS` = `…/dashboard_screen_test.dart` · `MLS` = `…/listing_stats_screen_test.dart` ·
`MREPO` = `…/dashboard/data/dashboard_repository_impl_test.dart` · `MCARD` = `…/listings/presentation/widgets/managed_listing_card_stats_test.dart` ·
`MPREF` = `…/notifications/data/notification_preferences_repository_impl_test.dart` · `MROUTE` = `…/notifications/domain/notification_route_resolver_test.dart`

## Sayğaclar

| ID | Hal | Növ | Platforma | Test | Status |
|---|---|---|---|---|---|
| DA-CNT-001 | Baxış bu günün Bakı sətrinə yazılır; eyni IP pəncərədə bir dəfə | müsbət | BE | `HTTP#view_countsOncePerIpWindow_onTodaysBakuRow` | ✅ |
| DA-CNT-002 | Ümumi `view_count` və gündəlik say üst-üstə düşür | müsbət | BE | `HTTP#view_countsOncePerIpWindow_onTodaysBakuRow` | ✅ |
| DA-CNT-003 | İctimai olmayan elanın baxışı sayılmır | mənfi | BE | `HTTP#view_ofAListingNotPublic_isNotCounted` | ✅ |
| DA-CNT-004 | Telefon: anonim və alıcı sayılır, sahib və admin yox | müsbət/mənfi | BE | `HTTP#phoneReveal_countsBuyersAndAnonymous_notTheOwnerOrAnAdmin` | ✅ |
| DA-CNT-005 | 50 paralel artım itmir | yarış | BE | `HTTP#recorder_parallelIncrements_loseNothing` | ✅ |
| DA-CNT-006 | Gün Bakı günüdür (20:30 UTC → növbəti gün) | kənar | BE | `HTTP#recorder_writesTheBakuDay_notTheServersDay` | ✅ |
| DA-CNT-007 | Sayğac xətası (FK) atılmır, udulur, loglanır | xəta | BE | `HTTP#recorder_onAMissingListing_neverThrows` | ✅ |

## API

| ID | Hal | Növ | Platforma | Test | Status |
|---|---|---|---|---|---|
| DA-API-001 | 7 gün cari / əvvəlki pəncərə, sevimli + sorğu canlı sayılır | müsbət | BE | `HTTP#stats_periodWindows_currentAndPrevious` | ✅ |
| DA-API-002 | 30 gün pəncərəsi; köhnə 4 sahə qalır | müsbət | BE | `HTTP#stats_periodWindows_currentAndPrevious` | ✅ |
| DA-API-003 | Naməlum `period` → 400 | mənfi | BE | `HTTP#stats_periodWindows_currentAndPrevious` | ✅ |
| DA-API-004 | Hər gün var (boş günlər 0), cəmlər, `carTitle` | müsbət | BE | `HTTP#listingStats_everyDayPresent_andTotals` | ✅ |
| DA-API-005 | Aralıqsız → 30 gün; `days=7` bu gün bitir | müsbət | BE | `HTTP#listingStats_everyDayPresent_andTotals` | ✅ |
| DA-API-006 | `from > to`, 91 gün, `days=0`, `days=91` → 400; 90 → 200 | sərhəd | BE | `HTTP#listingStats_rangeRules_andOwnership` | ✅ |
| DA-API-007 | Başqa dilerin elanı → 404, alıcı → 403 | təhlükəsizlik | BE | `HTTP#listingStats_rangeRules_andOwnership` | ✅ |
| DA-API-008 | `stats30d` siyahıda; 30-cu gündən köhnəsi daxil deyil | müsbət | BE | `HTTP#myListings_carryStats30d_publicDetailDoesNot` | ✅ |
| DA-API-009 | İctimai detalda `stats30d` açarı yoxdur | təhlükəsizlik | BE | `HTTP#myListings_carryStats30d_publicDetailDoesNot` | ✅ |
| DA-API-010 | Mobil endpoint-lər eyni rəqəmlər | paritet | BE | `HTTP#mobileApi_sameNumbers`, `MDC#stats_delegatesForTheAuthenticatedUser` | ✅ |

## Həftəlik hesabat və ayar

| ID | Hal | Növ | Platforma | Test | Status |
|---|---|---|---|---|---|
| DA-WEEK-001 | Keçən həftənin rəqəmləri, mətn, link; iki run → bir bildiriş | müsbət | BE | `WEEK#sendsLastWeeksNumbers_onceEvenIfRunTwice` | ✅ |
| DA-WEEK-002 | Fəaliyyət yoxdur / söndürülüb / hesab bloklu → göndərilmir | mənfi | BE | `WEEK#noActivity_switchedOff_orDisabled_meansNoReport` | ✅ |
| DA-WEEK-003 | Bir dilerdə xəta digərlərini dayandırmır; növbəti run təkrarlayır | xəta | BE | `WEEK#oneDealerFailing_doesNotStopTheOthers_andIsRetriedNextRun` | ✅ |
| DA-WEEK-004 | Job söndürülübsə heç nə; "keçən həftə" Bakı B.e.-dən | kənar | BE | `WEEK#run_isOffUnlessEnabled_andPicksLastMondayInBaku` | ✅ |
| DA-PREF-001 | Diler ayarı görür (defolt açıq), söndürür; alıcının ayarı yoxdur, 400 | müsbət/mənfi | BE | `WEEK#preferences_dealerSeesAndSwitchesTheWeeklyReport_buyerHasNone` | ✅ |
| DA-PREF-002 | `CAR_REJECTED` kimi məcburi bildiriş söndürülmür → 400 | təhlükəsizlik | BE | `WEEK#preferences_dealerSeesAndSwitchesTheWeeklyReport_buyerHasNone` | ✅ |
| DA-PREF-003 | Mobil Bearer ilə ayar | paritet | BE | `WEEK#preferences_mobileBearer` | ✅ |
| DA-PREF-004 | Mobil repo: naməlum kateqoriya atılır, PUT kodu, 400 → Failure | müsbət/xəta | MOB | `MPREF` (3 test) | ✅ |
| DA-PREF-005 | `WEEKLY_REPORT` push → panel | müsbət | MOB | `MROUTE#the weekly report opens the dealer dashboard` | ✅ |

## UI

| ID | Hal | Növ | Platforma | Test | Status |
|---|---|---|---|---|---|
| DA-UI-001 | Faiz qaydası: artım/azalma/eyni/"yeni" | unit | WEB, MOB | `SD`, `MDCT#StatsDelta follows the web rule` | ✅ |
| DA-UI-002 | Kartlar 7 gün, 30-a keçid yeni sorğu | müsbət | WEB, MOB | `DV#shows the last 7 days…`, `MDS#activity cards…`, `MDCT#changePeriod…` | ✅ |
| DA-UI-003 | Dövr keçidi uğursuz → köhnə rəqəmlər qalır, səbəb görünür | xəta | WEB, MOB | `DV#a failed period switch…`, `MDCT#changePeriod…` | ✅ |
| DA-UI-004 | Statistika səhifəsi: başlıq, cəmlər, qrafik, ən yeni gün yuxarıda | müsbət | WEB, MOB | `LSV#shows the title…`, `MLS#title, totals…` | ✅ |
| DA-UI-005 | Fəaliyyət yoxdur → izah, qrafik yox | boş | WEB, MOB | `LSV#no activity…`, `MLS#no activity…` | ✅ |
| DA-UI-006 | 90 gün seçimi serverdən 90 gün istəyir | müsbət | WEB, MOB | `LSV#switching to 90 days…`, `MLS#90 days…` | ✅ |
| DA-UI-007 | Xəta → səbəb + yenidən cəhd | xəta | WEB, MOB | `LSV#an error shows…`, `MLS#a failure shows…` | ✅ |
| DA-UI-008 | Şkala yuvarlaqlaşdırma (`niceMax`) eyni | unit | WEB, MOB | `LSV#niceMax`, `MLS#niceMax` | ✅ |
| DA-UI-009 | Mobil kart: 30 günlük sətir + "Statistika"; şəxsi satıcıda yox | müsbət/mənfi | MOB | `MCARD` (2 test) | ✅ |
| DA-UI-010 | Mobil repo: dövr və gündəlik xəritələmə, çatışmayan → 0 | müsbət | MOB | `MREPO#getStats maps the activity window…`, `MREPO#getListingStats…` | ✅ |
| DA-UI-011 | Real brauzer (stend): panel fəaliyyət kartları görünür → anonim ziyarətçi elanı açır → elan statistikasında bugünkü baxış tam +1 → "Elanlarım"da 30 günlük sətir | e2e | WEB | ✅ `apps/e2e/tests/dealer/analytics.spec.ts` |
