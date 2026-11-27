# Diler toplu idxalı və toplu əməliyyatlar — test halları (CASES)

> Axın: [`FLOW.md`](FLOW.md). Format: `docs/flows/README.md`. Sahib: `dealer-agent`.

## Xülasə

- **Yazılıb:** 2026-11-05, budaq `feat/dealer-growth`. ✅ = keçir (2026-11-06 tam qaçış: backend 1147, web 568 + shared 93 + admin 30, mobil 895). ❌ = hələ yazılmayıb.

**Test faylı qısaltmaları:**
`IMP` = `backend/src/test/java/com/cars/listingimport/ListingImportHttpIntegrationTest.java` ·
`DRAFT` = `…/car/DraftLifecycleIntegrationTest.java` · `QUOTA` = `…/car/ListingAbuseGuardSalonQuotaTest.java` ·
`BULK` = `…/dashboard/BulkListingHttpIntegrationTest.java` ·
`IV` = `apps/public/src/modules/dashboard/views/ImportListingsView.test.tsx` · `MLB` = `…/views/MyListingsView.bulk.test.tsx` ·
`MCTL` = `apps/mobile/test/features/listings/presentation/managed_listings_controller_test.dart` · `MSCR` = `…/managed_listings_screen_test.dart` ·
`MREPO` = `…/listings/data/listing_management_repository_impl_test.dart` · `MROUTE` = `…/notifications/domain/notification_route_resolver_test.dart` ·
`CSI` = `backend/src/test/java/com/cars/car/CarServiceIntegrationTest.java` ·
`ELV` = `apps/public/src/modules/dashboard/views/EditListingView.test.tsx` · `LFS` = `packages/listing-form/src/create-listing/listingFormSchema.test.ts` ·
`ML` = `apps/mobile/test/features/listings/domain/managed_listing_test.dart`

## İdxal

| ID | Hal | Növ | Platforma | Test | Status |
|---|---|---|---|---|---|
| DI-IMP-001 | XLSX və CSV şablonu yüklənir və dəyişmədən 1 hazır sətir verir | müsbət | BE | `IMP#template_xlsxAndCsv_downloadAndPassUnchanged` | ✅ |
| DI-IMP-002 | Yalnız diler (alıcı 403) | təhlükəsizlik | BE | `IMP#import_isForDealersOnly` | ✅ |
| DI-IMP-003 | Hər səhv xana öz kodu ilə; ən yaxın ad ipucu, tətbiq olunmur; heç nə yaranmır | mənfi | BE | `IMP#preview_reportsEveryBadCell…` | ✅ |
| DI-IMP-004 | İnsanların yazdığı kimi: `,` ayırıcı, BOM, kiçik hərf, "21 500", "1,6", ru yanacaq, "Robot", "$" → kataloq yazılışı | müsbət | BE | `IMP#preview_acceptsHowPeopleActuallyType` | ✅ |
| DI-IMP-005 | Sifarişlə icazəsiz → sətir xətası; eyni maşın faylda iki dəfə | mənfi | BE | `IMP#preview_byOrderNotAllowed_andDuplicateRowsInOneFile` | ✅ |
| DI-IMP-006 | Fayl rəddləri: sütun yoxdur (adları ilə), tip, boş, 2 MB+, oxunmayan XLSX, 201 sətir; 200 → OK | sərhəd | BE | `IMP#preview_fileLevelRefusals` | ✅ |
| DI-IMP-007 | Təsdiq yalnız hazır sətirlərdən qaralama; ikinci təsdiq eyni nəticə; 0 km → NEW; salonun adı/şəhəri; bildiriş yox | müsbət | BE | `IMP#commit_createsDraftsForUsableRowsOnly…` | ✅ |
| DI-IMP-008 | Başqasının tokeni / naməlum → 404; 31 dəq → 410 | təhlükəsizlik | BE | `IMP#commit_tokenRules` | ✅ |
| DI-IMP-009 | Saatda 20 yoxlama, 21-ci 429 | limit | BE | `IMP#preview_rateLimit_twentyPerHour` | ✅ |
| DI-IMP-010 | Qaralama heç bir ictimai yerdə yoxdur, dilerin "Qaralama" siyahısındadır | təhlükəsizlik | BE | `IMP#drafts_neverPublic_butInTheDealersDraftList` | ✅ |
| DI-IMP-011 | Web: şablon yüklənir; sətirlər hazır/səbəb + ipucu; yaratma tokenlə; boş fayl; səbəbli rədd; vaxtı keçmiş təsdiq | UI | WEB | `IV` (6 test) | ✅ |

## Qaralama

| ID | Hal | Növ | Platforma | Test | Status |
|---|---|---|---|---|---|
| DI-DRF-001 | Fotosuz yayım → 400 `photos_required`, qaralama qalır | mənfi | BE | `IMP#publishingADraft_needsPhotos_likeEveryListing` | ✅ |
| DI-DRF-002 | Yayım → `PENDING_REVIEW` + bir "yoxlamaya göndərildi" bildirişi | müsbət | BE | `DRAFT#draft_isSilent_andPublishing…` | ✅ |
| DI-DRF-003 | 61 gün → silinir; 53.5 gün → bir xəbərdarlıq; aktiv elana toxunulmur | kənar | BE | `DRAFT#cleanup_deletesDraftsUntouchedFor60Days…` | ✅ |
| DI-DRF-004 | Web: qaralama redaktəyə aparır, ictimai səhifəyə yox; `?status=DRAFT` tab-ı açır | UI | WEB | `MLB#a draft links…`, `MLB#opens on the drafts tab…` | ✅ |
| DI-DRF-005 | Mobil: qaralama kartı, "Foto əlavə et və yayımla", irəli çək yoxdur; idxal qeydi | UI | MOB | `MSCR#a draft card…`, `MSCR#dealer list shows…` | ✅ |
| DI-DRF-006 | `LISTING_DRAFT_EXPIRING` push → Elanlarım | müsbət | MOB | `MROUTE#drafts about to be deleted…` | ✅ |
| DI-DRF-007 | Web: nəsilsiz/modifikasiyasız/bazarsız qaralama "Dərc et" ilə göndərilir; fotosuz yenə bloklanır | müsbət/mənfi | WEB | `ELV#publishes an import draft…`, `ELV#still blocks…`, `LFS#validateListingEdit` (3 test) | ✅ |
| DI-DRF-008 | Web: elan yüklənmirsə real səbəb (məs. "Bu elan sizə aid deyil"), "Məlumat yüklənmədi" yox | mənfi | WEB | `ELV#says why…` | ✅ |

## Kvota

| ID | Hal | Növ | Platforma | Test | Status |
|---|---|---|---|---|---|
| DI-QTA-001 | Aktiv salon: 6-cı OK, 50-ci 429; gözləmədə 50 | limit | BE | `QUOTA#activeSalon_…` (2 test) | ✅ |
| DI-QTA-002 | Şəxsi satıcı və aktiv olmayan salon 5/10/5 | limit | BE | `QUOTA#privateSeller_andSalonNotYetLive…` | ✅ |
| DI-QTA-003 | Bloklanmış hesab kvotadan əvvəl 403 | təhlükəsizlik | BE | `QUOTA#disabledSeller…` | ✅ |

## Toplu əməliyyatlar

| ID | Hal | Növ | Platforma | Test | Status |
|---|---|---|---|---|---|
| DI-BLK-001 | Satıldı: yalnız canlı; gözləyən → not_applicable; yad elan → not_owned, toxunulmur | müsbət/mənfi | BE | `BULK#markSold_onlyLiveListings…` | ✅ |
| DI-BLK-002 | Qiymət: -5% → 30875 + yenidən yoxlama; sıfırdan aşağı → xəta, qiymət dəyişmir; qiymətsiz → 400 | müsbət/sərhəd | BE | `BULK#changePrice_…` | ✅ |
| DI-BLK-003 | Qaralamanın qiyməti dəyişir, qaralama qalır | müsbət | BE | `DRAFT#changePrice_draftKeepsBeingADraft…` | ✅ |
| DI-BLK-004 | İrəli çək: 24 saat → `bump_not_eligible` + vaxt; gözləyən → not_applicable | mənfi | BE | `BULK#bump_respectsTheDailyCooldown…` | ✅ |
| DI-BLK-005 | Sil; təkrar id bir dəfə; 101 id → 400; alıcı → 403 | sərhəd | BE | `BULK#delete_andTheLimits` | ✅ |
| DI-BLK-006 | Mobil endpoint eyni servis, yalnız diler | paritet | BE | `BULK#mobile_sameService_dealersOnly` | ✅ |
| DI-BLK-007 | Tək "Satıldı" də yalnız canlı/vaxtı bitmiş: gözləyən, rədd, qaralama, arxiv, satılmış → not_applicable, status dəyişmir | təhlükəsizlik | BE | `CSI#markAsSold_notLiveListing_rejected…`, `CSI#markAsSold_expiredListing_becomesSold` | ✅ |
| DI-BLK-008 | Tək "İrəli çək" səhv statusda not_applicable (əvvəl not_owned) | mənfi | BE | `CSI#bumpListing_pendingListing_rejectedAsWrongStatus` | ✅ |
| DI-BLK-009 | Sahib silir → ictimai keş dərhal təmizlənir | müsbət | BE | `CSI#deleteCar_nonOwner_forbidden_owner_deletes` | ✅ |
| DI-BLK-010 | Mobil: vaxtı bitmiş elan "Yenidən aktivləşdir" + "Satıldı" (web kimi); gözləyən/rədd uyğun deyil | paritet | MOB | `MSCR#an expired listing can be reactivated…`, `ML#an expired listing is eligible…`, `ML#pending and rejected…` | ✅ |
| DI-BLK-007 | Web: seçim → bir sorğu; xətalar adla; hamısını seç; silmə təsdiq istəyir; qiymət önizləməsi | UI | WEB | `MLB` (4 test) | ✅ |
| DI-BLK-008 | Web/mobil qiymət yuvarlaqlaşdırma serverlə eyni | unit | WEB, MOB | `MLB#previewPrice`, `MCTL#BulkPriceChange rounds…` | ✅ |
| DI-BLK-009 | Mobil: uzun basma seçim, panel bir çağırış, xətalar adla | UI | MOB | `MSCR#long-press starts selection…` | ✅ |
| DI-BLK-010 | Mobil kontroller: seçim, nəticə, uğursuz sorğuda seçim qalır | müsbət/xəta | MOB | `MCTL#bulk: …` (2 test) | ✅ |
| DI-BLK-011 | Mobil repo: action/ids/price ötürülür, xətalar qaytarılır | müsbət | MOB | `MREPO#bulk sends…` | ✅ |
| DI-E2E-001 | Real brauzer (stend): CSV şablonu yüklənir → 3 düz + 1 səhv sətir → önizləmə xətalı sətri göstərir → 3 qaralama → "Qaralamalara keç" → "Foto əlavə et və yayımla" görünür; qaralama salona 200, anonimə 404 | e2e | WEB | `apps/e2e/tests/dealer/import.spec.ts` | ✅ |
| DI-E2E-002 | Real brauzer (stend): CSV-dən 1 qaralama (nəsil/modifikasiya/bazar yoxdur) → redaktə səhifəsində 3 foto → "Yayımla" → status `PENDING_REVIEW`, 3 media. 2026-11-10: əvvəl ❌ yazılmamışdı → indi yazılıb; köhnə `EditListingView` ilə düşür (gizli bazar xətası "Yayımla"nı bloklayırdı), düzəlişlə keçir | e2e | WEB | `apps/e2e/tests/dealer/import-draft-publish.spec.ts` | ✅ |
