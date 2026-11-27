# Fayl yükləmələrinin tam siyahısı və auditi (UPLOAD-INVENTORY)

> Sahib: `media-agent`. Axın detalları: [`FLOW.md`](FLOW.md), hallar: [`CASES.md`](CASES.md), elan şəkli və
> diler loqo/örtük ölçüləri: [`LISTING-PHOTO-STANDARD.md`](LISTING-PHOTO-STANDARD.md).
> Audit: **2026-10-31**, budaq `docs/upload-inventory-audit` (= `dev` `7f0dc65f`); düzəlişlər eyni budaqda (§4 "Status").
> Sətir nömrələri bu budaqdakı kod üçündür.
>
> **Qayda:** layihəyə yeni fayl yükləmə yeri (yeni forma, yeni endpoint, yeni `mediaType`, URL sahəsi) əlavə edən,
> dəyişən və ya silən hər commit bu faylı **eyni commit-də** yeniləyir: §2 cədvəlinə sətir, §3 matrisinə sütun,
> uyğun gəlməyən qayda üçün §4-də ID. Siyahıda olmayan yükləmə yeri = audit xətası.

Qısaltmalar `FLOW.md`-dəkilərlə eynidir (`MS`, `MPC`, `MMC`, `LMC`, `MC`, `FU`, `UMU`, `VMF`, `S3M`, `ALMU`) +
`SVV` = `apps/public/src/modules/dashboard/views/SalonVerificationView.tsx`,
`BAV` = `apps/public/src/modules/dashboard/views/BusinessApplicationView.tsx`,
`ACF` = `apps/admin/src/modules/cars/components/CarFormModal.tsx` (**2026-11-25-də silindi** — admin elanı saytın formasında yaradır/redaktə edir),
`ADF` = `apps/admin/src/modules/dealers/components/DealerFormModal.tsx`,
`AUP` = `apps/admin/src/shared/media/upload.ts` (indi yalnız `ADF` işlədir),
`ALV` = `apps/admin/src/modules/cars/components/AdminListingVideoField.tsx` (**2026-11-25-də silindi**, video `S3M` ilə),
`VDI` = `packages/shared/src/media/validateDealerImageFile.ts`, `RIF` = `backend/src/main/java/com/cars/media/RemoteImageFetcher.java`,
`DIF` = `apps/mobile/lib/src/core/media/dealer_image_file.dart`,
`VCA` = `backend/src/main/java/com/cars/vehicle/catalog/VehicleCatalogAdminService.java`.

Platformalar: **Web** = `apps/public` (masaüstü və mobil brauzer **eyni komponentdir**, ayrıca kod yoxdur),
**App** = `apps/mobile` (Flutter, iOS/Android), **Admin** = `apps/admin`.

---

## 1. Bütün yükləmələrə aid ümumi standart

Bu qaydalar **hər** yükləmə yerinə aiddir. İstisna yalnız §4-də ID ilə qeyd olunmuş və owner qərarı ilə ola bilər.

| # | Qayda | Niyə |
|---|---|---|
| S1 | **Server həqiqətin mənbəyidir.** Hər fayl serverdə yenidən yoxlanır: ölçü, tip (magic bytes, ad/`Content-Type` yox), piksel (kənar + 40 MP), müddət (video). Müştəri yoxlaması yalnız sürət və aydın mesaj üçündür. | müştəri yan keçilə bilər |
| S2 | **Müştəri ən ağır yoxlamanı sonda edir:** ölçü və tip faylı açmadan, sonra bir decode (MEDIA-RULE-014). Server də `Content-Length` > limit olanda gövdəni oxumadan rədd edir. | 60 MB fayl brauzeri/serveri dondurmasın |
| S3 | **Saxlanan nüsxə bir standartdadır**, növünə görə: elan şəkli → 1024×768 çərçivə JPEG 87; loqo → 352×352 JPEG 87; örtük → piksel toxunulmaz, metadata silinir; video → ffmpeg sıxılma. Hansı yolla gəlməsindən (upload, URL idxalı, admin) asılı olmayaraq. | eyni növ hər yerdə eyni görünür, EXIF/GPS sızmır |
| S4 | **Açarı server təyin edir**, uzantı serverin sniff etdiyi tipdən gəlir (fayl adından yox). | `.html`/`.svg` polyglot, üzərinə yazma |
| S5 | **Sahiblik:** fayl `{userId}/` və ya `draft-{uuid}/` altında, `media_uploads` qeydiyyatında; elana/salona yalnız sahibin təsdiqlənmiş (CONFIRMED) faylı bağlanır. | başqasının faylını oğurlamaq/silmək |
| S6 | **Limit (rate limit)** hər fayl qəbul edən və ya server adından şəbəkəyə çıxan endpoint-də. | saxlanc/şəbəkə sui-istifadəsi |
| S7 | **Növ icazəsi minimaldır:** endpoint yalnız həmin axına lazım olan `mediaType`-ları qəbul edir (qonaq → IMAGE/VIDEO). | lazımsız qapı açıq qalmasın |
| S8 | **Sahibsiz fayl silinir:** formadan silinən dərhal (`/discard`), atılan 48 saatdan sonra (`OrphanedMediaCleanupJob`). | saxlanc dolmasın |
| S9 | **Xətanın səbəbi itmir:** istifadəçiyə öz kodu ilə mətn (az/en/ru), log-da real səbəb; "yenidən cəhd et" ümumi mesajı yox. | dəstək və debug |
| S10 | **Web, App, Admin eyni qaydanı tətbiq edir** — eyni növ üçün eyni limit, eyni müştəri yoxlaması, eyni xəta kodu. | paritet |
| S11 | **Hər yükləmə yerinin testi var** (backend HTTP + müştəri unit), CASES.md-də ID ilə. | reqressiya |

---

## 2. Harada nə yüklənir — tam siyahı

### 2.1 İstifadəçinin gördüyü yerlər

| # | Yer (ekran) | Platforma | Nə | `mediaType` | Endpoint | Müştəri yoxlaması | Kod |
|---|---|---|---|---|---|---|---|
| U1 | Elan yarat / redaktə, media addımı | Web (qonaq + daxil olmuş) | elan şəkli (3–25) | IMAGE | `POST /api/media/photos[?draftId]` (xam gövdə) | `validateListingImageFile` (tip, 10 MB, kənar, 40 MP, keyfiyyət) | `S3M`, `UMU.uploadListingPhoto` |
| U2 | eyni | Web | elan videosu (≤ 1) | VIDEO | `presign` → PUT → `confirm` (kəsmə ilə) | `validateListingVideoFile` (tip, 200 MB, 5–90 s; 90–600 s → kəsmə modalı) | `S3M`, `VideoTrimModal` |
| U3 | Elan forması, media bölməsi | App (qonaq + daxil olmuş, 2026-11-02-dən) | elan şəkli: qalereya / kamera | IMAGE | `POST /api/mobile/v1/media/photos[?draftId]` | `imageQuality: 85` (HEIC → JPEG); ölçü/kənar serverdə | `ALMU._uploadPhoto`, `image_picker_listing_media_picker.dart` |
| U4 | eyni | App | elan videosu: qalereya / kamera | VIDEO | mobil `presign` → PUT → `confirm` (kəsmə ilə) | tip, 200 MB, müddət seçimdə (`video_player`): 5–600 s, sonra həmişə kəsmə ekranı (≤ 90 s) — web ilə eyni (INV-016, 2026-11-02) | `ALMU`, `listing_media_coordinator.dart`, `listing_video_trim_screen.dart` |
| U5 | Avtosalon müraciəti (`/avtosalonlar/qosul`) | Web | loqo | LOGO | `presign` → PUT → `confirm` (submit-də, `deferUpload`); link → §U11 | `validateLogoFile` (tip, 10 MB, qısa kənar ≥ 120, 40 MP) seçimdə + dublikat hash | `BAV:338-356, 696` |
| U6 | eyni | Web | örtük (≤ 5) | COVER | eyni | `validateCoverFile` (tip, 10 MB, ≥ 1010×323, nisbət 2020:646 ± 5 %) + dublikat | `BAV:717` |
| U7 | Kabinet → salon profili | Web | loqo | LOGO | eyni | `validateLogoFile` + dublikat | `SVV:262-305, 617` |
| U8 | eyni | Web | örtük (≤ 5) | COVER | eyni | `validateCoverFile` + dublikat | `SVV:652` |
| U9 | Biznes müraciəti | App | loqo / örtük | LOGO / COVER | mobil `presign` → PUT → `confirm` | `checkDealerImageFile` (boş, 10 MB, bayt sniff, başlıqdan ölçü: loqo ≥ 120, örtük ≥ 1010×323 + nisbət) | `DIF:62`, `business_application_repository_impl.dart` |
| U10 | Salon profili | App | loqo / örtük | LOGO / COVER | eyni | eyni | `salon_repository_impl.dart` |
| U11 | Link yapışdırma (U5–U8, A1, A4) | Web, Admin | xarici şəkil linki | LOGO / COVER / IMAGE | brauzer yükləyə bilsə → `validateFile` → U-yolu; **yalnız** brauzer yükləyə bilmədikdə (CORS) `POST /api/media/import-url` | brauzerdə adi yoxlama; `import-url`-də server confirm yolu | `FU:220-270`, `MS:980` |

### 2.2 Admin panel

| # | Yer | Nə | `mediaType` | Endpoint | Müştəri yoxlaması | Kod |
|---|---|---|---|---|---|---|
| A0 | Elanlar → **Yeni elan** (`/cars/new`) və **Redaktə** (`/cars/:id/edit`), 2026-11-25-dən | elan şəkli (3–25) / videosu (≤ 1) | IMAGE / VIDEO | saytla **eyni kod** (`@cars/listing-form`): şəkil `POST /media/photos`, video `presign` → PUT → `confirm` (kəsmə ilə); admin daxil olub, `draftId` yoxdur | web ilə eyni (`S3M`) | `apps/admin/src/modules/cars/views/AdminCreateListingView.tsx`, `AdminEditListingView.tsx`, `S3M`, `UMU` |
| ~~A1~~ | ~~Elanlar → elan forması, şəkil~~ — 2026-11-25-dək `presign` + link (`ACF`); indi A0 | | | | | |
| ~~A2~~ | ~~eyni, video~~ — 2026-11-25-dək `ALV`; indi A0 (`S3M`-in kəsmə axını) | | | | | |
| A3 | Dilerlər → diler forması | loqo / örtük (+ link) | LOGO / COVER | `presign`/`confirm`, link → §U11 | `validateLogoFile` / `validateCoverFile` (web ilə eyni) | `ADF:280-305, 608, 628` |
| A4 | Biznes müraciəti baxışı | sənədlər (köhnə məlumat) | DOCUMENT | yalnız oxuma (imzalı link) | — | `BusinessApplicationSummary.tsx:129` |
| A5 | Kataloq → markalar | marka loqosu | — | **yükləmə yoxdur**: sərbəst mətn URL (`logoUrl`) | **yoxdur** — təxirə salınıb (INV-011) | `MakesTab.tsx:89`, `VCA:123` |
| A6 | Kataloq → nəsillər | şəkil, miniatür | — | sərbəst mətn URL | təxirə salınıb (INV-011) | `GenerationsTab.tsx:109`, `VCA:292-293` |
| A7 | Kataloq → modifikasiyalar | şəkil, miniatür | — | sərbəst mətn URL | təxirə salınıb (INV-011) | `ModificationsTab.tsx`, `VCA:476-477` |
| A8 | Kataloq → kateqoriyalar | ikon | — | sərbəst mətn URL | təxirə salınıb (INV-011) | `VCA:345` |
| A9 | Məzmun (blog, səhifələr) | — | — | şəkil yükləmə **yoxdur** (yalnız link) | — | `ContentBodyEditor.tsx` |

Admin yükləmə xətaları real səbəbi saxlayır: `AdminMediaError` (addım, HTTP status, serverin gövdəsi) →
`adminMediaErrorMessage` (`AUP`).

### 2.3 Backend qəbul nöqtələri (bütün yollar)

| # | Endpoint | Kim | Növlər | Limit | Standart (S3) | Qeyd |
|---|---|---|---|---|---|---|
| B1 | `POST /api/media/photos` | qonaq (draft) / daxil olmuş | IMAGE | istifadəçi / draft IP | ✅ listing | `Content-Length` > 10 MB oxunmadan rədd |
| B2 | `POST /api/mobile/v1/media/photos` | qonaq (draft) / daxil olmuş (2026-11-02-dən; əvvəl yalnız daxil olmuş) | IMAGE | istifadəçi / draft IP | ✅ listing | B1 ilə eyni |
| B3 | `POST /api/media/presign` (+ mobil) | daxil olmuş | IMAGE, VIDEO, LOGO, COVER (DOCUMENT 2026-10-31-dən bağlı — INV-006) | istifadəçi | confirm-də | |
| B3q | eyni, qonaq (`draftId`; mobil 2026-11-02-dən, `POST /api/mobile/v1/media/draft`) | qonaq | **yalnız IMAGE, VIDEO** (`MS:73, 198`); qonaq confirm-i də | draft IP | confirm-də | |
| B4 | `PUT /api/media/local/{key}` | yalnız `app.aws.enabled=false` | açar qovluğuna görə | gövdə kəsilir | — | yalnız PENDING açar |
| B5 | `POST /api/media/confirm` (+ mobil) | sahib | presign-dəki | limit yoxdur (FLOW §9) | ✅ IMAGE/LOGO/COVER, VIDEO sıxılır | |
| B6 | `POST /api/media/import-url` | DEALER/BUYER/ADMIN | **yalnız IMAGE, LOGO, COVER** (`MS:70`) | **presign ilə ortaq istifadəçi limiti**, hər cəhd sayılır | ✅ yüklənmiş fayl ilə **eyni confirm yolu** | SSRF: `RIF` — ünvan bir dəfə həll olunur və qoşulma yoxlanmış ünvana gedir; hər yönləndirmə eyni yoxlamadan keçir |
| B7 | `POST /api/media/discard` (+ mobil) | sahib / qonaq draft | — | — | — | yalnız elana bağlanmamış |
| ~~B8~~ | ~~`POST /api/cars/{id}/media`~~ | — | — | — | — | **silindi 2026-10-31** (INV-001); köhnə `cars/{id}/…` faylları oxunur |
| ~~B9~~ | ~~`DELETE /api/cars/{id}/media/{mediaId}`~~ | — | — | — | — | **silindi 2026-10-31** (MEDIA-ADMIN-002) |
| B10 | Admin kataloq CRUD (`VehicleCatalogAdminController`) | ADMIN | URL mətni | — | — | fayl qəbul etmir; təxirə salınıb (INV-011) |

Faylı **saxlayan** (URL-i bazaya yazan) yerlər — `MediaReferenceChecker` hamısını tanıyır: `cars` (`imageUrls`,
`videoUrl`), `dealers` (`logoUrl`, `coverPhotoUrl(s)`), `business_applications` (`logoUrl`, `coverPhotoUrls`,
`documents`), salon qaralaması (`SalonProfileData`). Kataloq URL-ləri (A5–A8) bu sistemə daxil deyil.

---

## 3. Uyğunluq matrisi (§1 qaydası × yükləmə yeri)

✅ var · ❌ yoxdur (ID §4-də) · ⏸ təxirə salınıb · — aid deyil

| Qayda | U1 web şəkil | U2 web video | U3 app şəkil | U4 app video | U5/U7 web loqo | U6/U8 web örtük | U9/U10 app loqo/örtük | A1 admin şəkil | A2 admin video | A3 admin loqo/örtük | U11 link / import-url | A5–A8 kataloq |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| S1 server yoxlaması | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ⏸ |
| S2 müştəri: ucuz → ağır | ✅ | ✅ | — (server) | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ⏸ |
| S3 bir saxlanma standartı | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ⏸ |
| S4 açar/uzantı serverdən | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | — |
| S5 sahiblik + qeydiyyat | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | — |
| S6 limit | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | — |
| S7 minimal növ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | — |
| S8 sahibsiz təmizlənir | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ (48 s) | ✅ (48 s) | ✅ (48 s) | ✅ | — |
| S9 səbəb itmir | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | — |
| S10 web/app/admin paritet | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ (25) | ✅ (kəsmə UI sadədir) | ✅ | ✅ | — |
| S11 test | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ⚠️ ekran testi yox | ✅ | ⚠️ ekran testi yox | ✅ | — |

---

## 4. Tapıntılar və status

Prioritet: **P1** təhlükəsizlik · **P2** standart/paritet · **P3** keyfiyyət. Status: ✅ düzəldildi (bu budaq, test ilə) ·
❓ owner qərarı gözləyir · ⏸ təxirə salınıb (owner) · 🐞 açıq.

| ID | P | Problem (əvvəl) | İndi | Status | Test |
|---|---|---|---|---|---|
| INV-001 | P1 | Köhnə `POST /api/cars/{id}/media` heç bir müştəri tərəfindən çağırılmırdı, amma DEALER üçün açıq idi: uzantı fayl adından (JPEG/HTML polyglot `.html` kimi saxlanıla bilərdi), PDF elan mediasına, ümumi say/1 video limiti yox, standart, qeydiyyat, moderasiya yox | endpoint (`MediaController`), `uploadMedia`, `deleteMedia`, `validateUploadFile`, `buildS3Key`, `uploadToS3`, `assertVideoDuration` silindi; köhnə `cars/{id}/…` faylları hələ "bizimki" sayılır | ✅ | `HTTP#legacyMultipartUploadAndDelete_areGone` |
| INV-002 | P1 | `import-url` limitsiz idi | presign ilə **ortaq** istifadəçi sayğacı; endirmə özü xərc olduğu üçün **hər cəhd** sayılır | ✅ | `HTTP#importUrl_sharesThePerUserLimit_everyAttemptCounts` (mutasiya tutuldu) |
| INV-003 | P1 | SSRF yoxlaması host-u həll edirdi, `HttpClient` yenidən həll edirdi (DNS rebinding) | `RIF`: httpclient5 `DnsResolver` — ad bir dəfə həll olunur, ünvan yoxlanır, qoşulma həmin ünvana gedir; yönləndirmələr əl ilə, hər addım eyni yoxlamadan keçir; IPv6 ULA, `0.0.0.0/8`, `*.localhost` də bağlıdır | ✅ | `RemoteImageFetcherTest` (9 hal: test DNS-i ilə lokal server — qoşulma yalnız yoxlamanın cavabına gedir) |
| INV-004 | P1 | `import-url` istənilən `mediaType` qəbul edirdi (şəkil "VIDEO" kimi təsdiqlənirdi) | yalnız IMAGE/LOGO/COVER, qalanı **endirmədən əvvəl** `media.unsupported_type` | ✅ | `HTTP#importUrl_onlyImageKinds_nothingIsDownloadedForAnotherKind` (mutasiya tutuldu) |
| INV-005 | P1 | Qonaq LOGO/COVER/DOCUMENT yükləyə bilirdi | qonaq presign və confirm yalnız IMAGE/VIDEO | ✅ | `HTTP#guest_mayUploadOnlyListingPhotosAndVideo` (mutasiya tutuldu), `DRH#fullAnonymousFlow…` IMAGE-ə keçdi |
| INV-006 | P1 | `DOCUMENT` növü ölü idi: heç bir müştəri göndərmirdi (web 2026-08-30-da çıxarıb, app `documents: const []`), amma daxil olmuş istifadəçi PDF (3 MB) yükləyə bilirdi | presign və confirm `DOCUMENT`-i `media.unsupported_type` ilə rədd edir (web və app); köhnə sənədlər oxunur (imzalı link yalnız müraciətçinin öz `documents/` açarına), açarları hələ bizimki sayılır; ölü kod silindi: web `validateBusinessDocumentFile`/`BUSINESS_DOCUMENT_MEDIA`, app `BusinessDocumentValidator` | ✅ | `HTTP#documentUpload_isClosed_onWebAndApp_andAPhotoCannotBeConfirmedAsOne`, `MSV#presign_document_isClosed_evenForAPdfWithinTheOldLimit`, `AWS#readableUrl_signsOnlyTheOwnersOwnDocuments` |
| INV-007 | P2 | `import-url` ilə gələn elan şəkli standarta salınmırdı (10 MB orijinal, EXIF/GPS, keyfiyyət yoxlaması yox) | idxal faylı PENDING kimi yazılır və **yüklənmiş faylın confirm yolundan** keçir: ölçü, tip, kənar, 40 MP, keyfiyyət, örtük nisbəti, saxlama standartı; rədd olunanda fayl və qeyd silinir | ✅ | `HTTP#importUrl_listingPhoto_isStoredInTheListingStandard_withoutExif`, `#importUrl_aRefusedImage_isNotKept` (mutasiya tutuldu) |
| INV-008 | P2 | Web salon profilində örtük yalnız tip/ölçü ilə yoxlanırdı | `validateCoverFile` seçimdə və yükləmədə | ✅ | `VDI` testləri, `UMUT` |
| INV-009 | P2 | Admin diler formasında loqo/örtük ümumi yoxlama ilə | `validateLogoFile` / `validateCoverFile`, xəta öz mətni ilə | ✅ | `VDI` testləri |
| INV-010 | P2 | Ortaq loqo yoxlaması yox idi (min 120 px yalnız serverdə) | `validateLogoFile` + `validateDealerImageFile(file, kind)` (`VDI`) web və admin-də; app `logoSizeRefusal`/`coverSizeRefusal` eyni rəqəmlərlə; yeni mətn `error.media.logo_dimensions` (az/en/ru) | ✅ | `VDI` (mutasiya tutuldu), `dealer_image_file_test.dart`, `logo_cover_upload_test.dart` |
| INV-011 | — | Kataloq şəkilləri sərbəst URL-dir (sxem/host/fayl yoxlanmır, üçüncü tərəfdən birbaşa göstərilir) | dəyişməyib | ⏸ owner: "kataloq hələlik qalsın" | — |
| INV-012 | P3 | `import-url` endirmə xətasının səbəbi log-a yazılmırdı | `RIF` səbəbi host ilə loglayır (yol/query yox — imzalı tokenlər ola bilər) | ✅ | kod oxunuşu |
| INV-013 | P3 | Admin yükləmə xətası səbəbi itirirdi (MEDIA-ADMIN-001) | `AdminMediaError` + `adminMediaErrorMessage` — serverin kodu öz mətni ilə | ✅ | `ADM` (əvvəlki `it.fails` artıq adi test) |
| INV-014 | P3 | App elan yükləməsi uğursuz olanda səbəb göstərilmir (MEDIA-MOB-020) | kod + `params` elementdə saxlanır, media bölməsində web-in mətni (az/en/ru) | ✅ 2026-11-02 | `listing_media_failure_reason_test.dart` (əvvəl skip), `listing_media_failure_text_test.dart` |
| INV-015 | P2 | Admin elan formasında video yox idi | `ALV`: web qaydaları, 90–600 s üçün kəsmə (başlanğıc saniyəsi), serverin xəta səbəbi | ✅ | 2026-11-25-dək `AdminListingVideoField.test.tsx` (7 hal); indi admin videosu saytın `S3M`-indədir → `S3T`/`S3S`/`VTM` |
| INV-016 | P3 | App qalereya videosunun müddəti seçimdə yoxlanmır, kəsmə yoxdur; qonaq app-da heç nə yükləmirdi (simulyasiya) | kəsmə ekranı (web qaydaları), müddət seçimdə; qonaq web kimi `draft-{uuid}` ilə real yükləyir. Kod 2026-10-16-da `feature/mobile-media-parity`-də yazılmışdı, dev-ə birləşdirilməmişdi — audit dev üzərində olduğu üçün "yoxdur" göründü | ✅ 2026-11-02 | `MobileMediaControllerTest`, `HTTP#photos_mobile_signedIn_orGuestWithADraft_bothStoredInTheStandard`, `#mobile_bearerOrDraft_noCsrf_guestKindsOnly_discardScoped`, `#appGuestPhotos_uploadedBeforeSignIn_areHandedOverAtPublish`, `api_listing_media_uploader_test.dart`, `listing_media_coordinator_test.dart` |
| INV-017 | P1 | Link yapışdıranda **istənilən** yükləmə xətası (dublikat, kiçik ölçü) `import-url`-ə keçirdi — rədd olunan fayl ikinci yolla yüklənirdi; yapışdırılan linkdə `validateFile` işləmirdi | `import-url` yalnız brauzer linki yükləyə bilmədikdə; yüklənən fayl `validateFile`-dan keçir | ✅ | `FUT` 2 yeni hal (mutasiya tutuldu) |
| INV-018 | P1 | **Admin elanı redaktə edəndə sahibin videosu silinirdi**: forma `videoUrl` göndərmirdi, server redaktədə bütün medianı əvəzləyir | forma mövcud videonu hər saxlamada göndərir | ✅ | `packages/listing-form/src/create-listing/listingFormSchema.test.ts` "editing a saved listing re-sends what it has" (2026-11-25-dək `AdminListingVideoField.test.tsx`) |
| INV-019 | P2 | Admin elan formasında şəkil limiti 20 idi (sayt 25) | `LISTING_MEDIA.maxImages` | ✅ | kod oxunuşu |
| INV-020 | P3 | `docs/openapi/mobile-v1.json` `/photos` və `discard.draftId`-siz qalmışdı — `MobileOpenApiContractTest` `dev`-də sınırdı | kontrakt yeniləndi | ✅ | `MobileOpenApiContractTest` |

### INV-006 üçün kontekst (owner qərarı: bağlandı 2026-10-31)

`DOCUMENT` = biznes müraciətinə əlavə edilən **sənəd faylları** (VÖEN/qeydiyyat şəhadətnaməsi və s., PDF). Diler
müraciəti əvvəllər sənəd tələb edirdi; 2026-08-30 (`5130f359`, "Unify dealer applications onto one path") web
formasından çıxarıldı, app-da da `documents: const []` göndərilir. Backend hələ də qəbul edir (`presign` DOCUMENT, 3 MB
PDF), admin köhnə müraciətlərin sənədlərini oxuyur (`BusinessApplicationSummary`). **Qərar (2026-10-31): bağlandı** —
yükləmə qapalıdır, köhnə sənədlərin oxunması qalır. Sənəd funksiyası qayıdanda: `UPLOADABLE_KINDS`-ə `DOCUMENT` əlavə
olunur, bir limit (web, app, server eyni) və müştəri yoxlaması ilə, S1–S11-ə uyğun.

---

## 5. Necə yoxlanır (audit metodu, təkrarlamaq üçün)

1. Backend: `grep -rnE 'MultipartFile|@RequestBody byte\[\]|getInputStream|presign|import' backend/src/main/java` —
   hər tapılan endpoint §2.3-də olmalıdır.
2. Web/Admin: `grep -rlE 'type="file"|<FileUpload|ListingMediaGallery|uploadFileViaPresign|importMediaFromUrl|uploadListingPhoto' apps packages`.
3. App: `grep -rnE 'ImagePicker|FilePicker|pickImage|pickVideo|pickMultiImage' apps/mobile/lib`.
4. URL sahələri: `grep -rnE 'private (String|List<String>) \w*Url' backend/src/main/java` — fayl göstərən hər sahə ya
   media sistemindən (S5) gəlir, ya da §2.2-də ayrıca qeyd olunub.
5. Hər yeni tapıntı §2-yə sətir, §3-ə sütun, uyğunsuzluq §4-ə ID alır.

## 6. Dəyişiklik tarixçəsi

| Tarix | Dəyişiklik | Budaq |
|---|---|---|
| 2026-11-25 | Admin elan **redaktəsi** də `CarFormModal`-da idi (`GET /admin/cars/{id}`-dən qurulurdu — orada `extraCodes`/`batteryCapacity`/`customsOrigin` yoxdur, ona görə hər admin saxlaması onları silirdi; video `ALV` ilə) → `/cars/:id/edit`, saytın redaktə formasının özü (`EditListingForm`), elan tam `GET /cars/{id}`-dən oxunur, `PUT /admin/cars/{id}` ilə saxlanır. `ACF`, `ALV` silindi; A1/A2 sətirləri A0-a birləşdi; INV-015/INV-018 testləri yeni yerə köçdü | feat/shared-listing-form |
| 2026-11-25 | Admin elan **yaratma** `CarFormModal`-da idi (şəkil `presign` ilə, ayrıca `upload.ts`) → `/cars/new` səhifəsi, saytın formasının özü (`@cars/listing-form`): şəkil `/media/photos`-dan (saytdakı server emalı), yeni A0 sətri. `CarFormModal` yalnız redaktə üçün qaldı; `ACF` sətir istinadları yeniləndi (`248-266 → 237-255`, `377-388 → 345-356`, `394 → 362`) | feat/shared-listing-form |
| 2026-11-02 | INV-014 bağlandı: app-da yükləmə xətasının səbəbi web-in mətni ilə göstərilir. Açıq: yalnız INV-011 (⏸) | fix/mobile-upload-failure-reason |
| 2026-11-02 | INV-016 bağlandı: app video kəsmə + qonaq yükləməsi (`feature/mobile-media-parity` dev üzərinə köçürüldü, qonaq şəkli `/photos?draftId` ilə). Açıq: INV-014 (🐞), INV-011 (⏸) | feat/mobile-video-trim |
| 2026-10-31 | INV-006 bağlandı (owner: "ok"): `DOCUMENT` yükləməsi qapalı, ölü web/app sənəd yoxlaması silindi. Açıq: INV-014, INV-016 (🐞), INV-011 (⏸) | fix/close-document-upload |
| 2026-10-31 | Düzəlişlər: INV-001…005, 007…010, 012, 013, 015 + düzəliş zamanı tapılan INV-017…020. Açıq: INV-006 (❓), INV-014, INV-016 (🐞), INV-011 (⏸) | docs/upload-inventory-audit |
| 2026-10-31 | Owner qərarları: INV-011 (kataloq) təxirə salındı; INV-015 (admin video) — edilir; INV-006 (PDF) — gözləyir | docs/upload-inventory-audit |
| 2026-10-31 | İlk tam audit: 11 istifadəçi yeri, 10 admin yeri, 10 backend nöqtəsi; ümumi standart S1–S11; 16 uyğunsuzluq (INV-001…016) | docs/upload-inventory-audit |
