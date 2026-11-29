# Media — test halları kataloqu (CASES)

> Axın: [`FLOW.md`](FLOW.md). Format: `docs/flows/README.md`. Sahib: `media-agent`.

## Xülasə

- **Son yoxlama:** 2026-10-25, budaq `docs/media-flow-and-cases`.
- **Cəmi hal:** 188 — ✅ 91 · 🧪 55 · ⚠️ 10 · ❌ 19 · 🚫 1 · 🐞 12 (2026-10-26: 9 təhlükəsizlik 🐞 `fix/media-security`-də düzəldildi + 8 yeni qeydiyyat halı MEDIA-REG-001…008; qalan 12 🐞 — WEB/MOB/ADMIN/I18N, növbəti hissə)
- **İşə salınan dəstlər:** — sonda "Komandalar və nəticələr" bölməsinə bax.

**Test faylı qısaltmaları** (backend `backend/src/test/java/com/cars/…`):
`HTTP` = `media/MediaHttpIntegrationTest.java` (real filter zənciri, real CSRF cookie, Testcontainers, ayrıca saxlanc qovluğu) ·
`AWS` = `media/MediaServiceAwsModeTest.java` · `VAL` = `media/MediaServiceValidationTest.java` · `DRU` = `media/MediaDraftUploadTest.java` ·
`DRH` = `media/MediaDraftHttpTest.java` · `DRL` = `media/MediaDraftRateLimiterTest.java` · `PRL` = `media/MediaPresignRateLimiterTest.java` ·
`REF` = `media/MediaReferenceCheckerTest.java` · `ORPH` = `media/OrphanedMediaCleanupJobTest.java` · `VCI` = `media/VideoCompressionIntegrationTest.java` ·
`VC` = `media/VideoCompressorTest.java` · `VP` = `media/MediaVideoProbeTest.java` · `IPR` = `media/MediaImageProbeTest.java` ·
`QP` = `media/MediaImageQualityProbeTest.java` · `MB` = `media/MediaMagicBytesTest.java` · `EXIF` = `media/ExifOrientationTest.java` ·
`CIVT` = `media/CoverImageValidatorTest.java` · `CUH` = `media/CoverUploadHttpTest.java` · `CDN` = `media/MediaServiceCdnUrlTest.java` ·
`MMCT` = `media/MobileMediaControllerTest.java` · `SEC` = `config/SecurityConfigIntegrationTest.java` · `CSM` = `car/CarServiceMediaTest.java` ·
`LMP` = `ai/ListingModerationPipelineTest.java` · `PSTD` = `media/ListingPhotoStandardTest.java` · `DIS` = `media/DealerImageStandardTest.java` · `DIF` = `apps/mobile/test/core/media/dealer_image_file_test.dart`.
Web: `UMUT` = `apps/public/src/shared/hooks/useMediaUpload.test.ts` (saytın bağlantısı üzərindən paketin `mediaApi.ts`-ni yoxlayır) · `S3S` = `packages/listing-form/src/create-listing/Step3Media.states.test.tsx` ·
`S3T` = `…/create-listing/Step3Media.test.tsx` · `VTM` = `…/create-listing/VideoTrimModal.test.tsx` · `MI18N` = `…/create-listing/mediaI18n.test.ts` ·
`LMR` = `packages/shared/src/media/listingMediaRules.test.ts` · `VMFT` = `packages/shared/src/media/validateMediaFile.test.ts` ·
`VDI` = `packages/shared/src/media/validateDealerImageFile.test.ts` (əvvəl `VCF`, `validateCoverFile.test.ts`) · `FUT` = `packages/ui/src/components/file-upload/FileUpload.test.tsx` ·
`MPL` = `packages/ui/src/components/listing-media/MediaPreviewLightbox.test.tsx` · `ADM` = `apps/admin/src/shared/media/upload.test.ts`.
Mobil (`apps/mobile/test/features/…`): `AMF` = `listings/data/api_listing_media_upload_flow_test.dart` · `AMU` = `listings/data/api_listing_media_uploader_test.dart` ·
`LMCT` = `listings/presentation/listing_media_controller_test.dart` · `LMCO` = `listings/presentation/listing_media_coordinator_test.dart` ·
`LMA` = `listings/domain/listing_media_asset_test.dart` · `PFS` = `listings/data/private_listing_media_file_store_test.dart` ·
`LMFR` = `listings/presentation/listing_media_failure_reason_test.dart` · `LMFT` = `listings/presentation/listing_media_failure_text_test.dart` · `LCU` = `business/data/logo_cover_upload_test.dart`.
E2E (`apps/e2e/tests/public/…`): `E2EG` = `media/media-guest-security.spec.ts` · `E2EL` = `media/listing-media.spec.ts` ·
`E2ET` = `media/media-api-trust-boundary.spec.ts` · `E2EC` = `create-listing-edge-cases.spec.ts`.

🐞 testləri: backend `@Disabled("BUG …")` (`*_BUG`), web `it.fails`, mobil `skip:` (`--run-skipped` ilə uğursuz), e2e `test.fail`
(`E2E_EXPECT_BUGS=0` ilə adi test kimi işləyir). Hər biri xətanın real səbəbi ilə uğursuz olduğu görülüb.

## Draft (qonaq) — `/api/media/draft`

| ID | Hal (verilib → edilir → gözlənilir) | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| MEDIA-DRAFT-001 | Qonaq + CSRF → draft → 200, UUID; hər çağırış yeni UUID | müsbət | BE | inteqrasiya | `HTTP#draft_anonymousWithCsrf_mintsAUuid_withoutCsrf403`, `DRU#mintDraft_returnsDistinctUuidsEachCall` | ✅ |
| MEDIA-DRAFT-002 | CSRF-siz draft → 403 `auth.forbidden` | təhlükəsizlik | BE | inteqrasiya | `HTTP#draft_anonymousWithCsrf_mintsAUuid_withoutCsrf403`, `SEC#mediaDraft_anonymousWithoutCsrfToken_isForbidden` | ✅ |
| MEDIA-DRAFT-003 | Bir IP: mint + qonaq presign ortaq sayğac; limitdə 429 `media.draft_rate_limit` hər ikisində; başqa IP azad | limit | BE | inteqrasiya | `HTTP#draft_perIpLimit_isShared_byMintPresign_butNotConfirm`, `DRU#draftMint_exceedsIpQuota_rejectedWithRateLimitCode`, `DRL#afterMaxActivity_sameIpIsBlocked`, `DRL#differentIps_haveIndependentBudgets` | 🧪 |
| MEDIA-DRAFT-004 | Confirm limitə düşmür (javadoc əksini deyir) | kənar | BE | inteqrasiya | `HTTP#draft_perIpLimit_isShared_byMintPresign_butNotConfirm` | ✅ |
| MEDIA-DRAFT-005 | Web: ilk seçimdə bir dəfə `ensureCsrf` + draft; paralel seçimlər bir draft paylaşır; xətada yenidən cəhd mümkündür | paralellik | WEB | komponent | `S3T#handleUploadImages clears every blob tile from this batch and surfaces an error` (xəta), `E2EG#… all as a guest` (bir draft) | ⚠️ paralel dedupe yalnız e2e-də (bir draft), unit yoxdur |
| MEDIA-DRAFT-006 | Real brauzer: qonaq yükləməsi — bir draft, hər presign/confirm eyni draftId, `X-XSRF-TOKEN`, `Authorization` yox, PUT `draft-{id}/photos/` | uyğunluq | E2E | e2e | `E2EG#1280px: …`, `E2EG#390px: …` | ✅ |
| MEDIA-DRAFT-007 | Qonaq IP-si ofisdə/NAT-da paylaşılır — 60/saat bir neçə real istifadəçiyə yetirmi | limit | BE | — | — (prod trafiki yoxdur; stenddə bütün testlər bir IP-dən limitə çatdı) | ❌ |

## Foto — `/api/media/photos` (xam fayl, tək sorğu; 2026-10-30)

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| MEDIA-PHOTO-001 | Daxil olmuş: xam 1920×1080 → `{userId}/photos/…`, saxlanan nüsxə 1024×576 JPEG (standart), cavabda eyni ölçü, `media_uploads` CONFIRMED | müsbət | BE | inteqrasiya | `HTTP#photos_signedIn_rawSixteenByNine_isStoredAsTheDisplayCopy_andAnswersItsSize` | ✅ |
| MEDIA-PHOTO-002 | `/photos` ilə yüklənən 3 şəkil elana qoşulur | müsbət | BE | inteqrasiya | `HTTP#photos_signedIn_threeUploads_attachToAListing` | ✅ |
| MEDIA-PHOTO-003 | Qonaq: açar `draft-{draftId}/photos/…`; draftId yox və ya UUID deyil (`../../1/photos`) → `media.draft_required` | təhlükəsizlik | BE | inteqrasiya | `HTTP#photos_guest_draftScopedKey_withoutOrWithABadDraftId400` | ✅ |
| MEDIA-PHOTO-004 | CSRF-siz → 403, heç nə saxlanmır | təhlükəsizlik | BE | inteqrasiya | `HTTP#photos_withoutCsrf_isForbidden` | ✅ |
| MEDIA-PHOTO-005 | 10 MB + 1 bayt → `media.image_too_large`, heç nə saxlanmır | mənfi | BE | inteqrasiya | `HTTP#photos_overTenMegabytes_isRefused_andNothingIsStored` | ✅ |
| MEDIA-PHOTO-006 | Şəkil olmayan gövdə → `media.unsupported_type`; 600×400 → `media.image_dimensions`; fayl da, qeyd də qalmır | mənfi | BE | inteqrasiya | `HTTP#photos_notAPhoto_orTooSmall_isRefused_andNothingIsKept` | ✅ |
| MEDIA-PHOTO-007 | Mobil `/api/mobile/v1/media/photos`: Bearer ilə 200 (1024×576); qonaq `draftId`-siz 400 `media.draft_required`, `?draftId=` ilə 200 `draft-{id}/photos/` eyni standartla (2026-11-02-dən; əvvəl anonim 401) | təhlükəsizlik | BE | inteqrasiya | `HTTP#photos_mobile_signedIn_orGuestWithADraft_bothStoredInTheStandard`, `MMCT#photos_*` | ✅ |
| MEDIA-PHOTO-008 | Web: bir `POST /media/photos`, gövdə = fayl, presign/PUT/confirm yox; qonaqda `draftId` query; tipsiz fayl `application/octet-stream`; rədd çağırana olduğu kimi; ölçülər keşə | müsbət | WEB | unit | `UMUT#uploadListingPhoto …` (4 test) | ✅ |
| MEDIA-PHOTO-009 | Mobil: şəkil bir `POST …/photos` (başlıqlar, bayt sayı, irəliləyiş), rədd çağırana, natamam cavab FormatException, ləğv | müsbət | MOB | inteqrasiya (real Dio) | `AMF#photo: one POST of the raw file …`, `AMF#photo refused …`, `AMF#an incomplete photo answer …`, `AMF#photo cancelled before sending …` | ✅ |
| MEDIA-PHOTO-010 | Yükləmə bitənə qədər plitədə lokal şəkil yoxdur (yalnız "Yüklənir…"), sonra serverin nüsxəsi | uyğunluq | WEB | e2e | `E2EG#…network proof and screen states` (yükləmə zamanı `blob:` şəkil yoxdur; 4 foto = 4 `POST /photos`, presign/PUT/confirm yox; plitələr 1024×768 server nüsxəsi) | ✅ |
| MEDIA-PHOTO-011 | Standart sabitlənib: 1024 / 768 / 0.87 — dəyişiklik testi sındırır | uyğunluq | BE | unit | `PSTD#theStandardValues_areExactlyTheMeasuredReference` | ✅ |
| MEDIA-PHOTO-012 | Sığdırma cədvəli: 4:3→1024×768, portret→576×768, 16:9→1024×576, 9:16→432×768, 4:1→1024×256, 640×480 dəyişmir (böyütmə yox) | kənar | BE | unit | `PSTD#fit_keepsTheAspect_insideTheBox_neverEnlarges` (8 hal), `PSTD#resize_returnsTheSameImage_whenItAlreadyFits` | ✅ |
| MEDIA-PHOTO-013 | JPEG: baseline, EXIF yoxdur, keyfiyyət 87 (kvantlama cədvəlindən); eyni giriş → eyni baytlar | uyğunluq | BE | unit | `PSTD#writeJpeg_isBaseline_quality87_noExif`, `PSTD#writeJpeg_sameInput_sameBytes` | ✅ |

## Presign

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| MEDIA-PRESIGN-001 | Daxil olmuş → `{userId}/photos/{uuid}.png`, lokal `uploadUrl`; video `.mov` `videos/` | müsbət | BE | inteqrasiya | `HTTP#presign_signedIn_userScopedKey_trustedExtension_localUploadUrl`, `VAL#presign_validImage_returnsUserScopedUrls` | ✅ |
| MEDIA-PRESIGN-002 | Qonaq + draftId → `draft-{id}/…` | müsbət | BE | inteqrasiya | `DRU#draftPresign_returnsDraftScopedUrl_notUserScoped`, `DRH#fullAnonymousFlow_draftThenPresignThenPutThenConfirm_succeeds` | ✅ |
| MEDIA-PRESIGN-003 | CSRF-siz (daxil olmuş da) → 403 | təhlükəsizlik | BE | inteqrasiya | `HTTP#presign_withoutCsrf_isForbidden_evenSignedIn` | ✅ |
| MEDIA-PRESIGN-004 | Qonaq draftId-siz → 400 `media.draft_required` (auth xətası yox) | mənfi | BE | inteqrasiya | `HTTP#presign_anonymousWithoutDraft_is400DraftRequired`, `DRH#presign_anonymousWithoutDraftId_rejectedAsDraftRequired`, `SEC#mediaPresign_anonymousWithCsrfToken_withoutDraftId_rejectedAsBusinessError_notAuth` | 🧪 |
| MEDIA-PRESIGN-005 | `fileSize` yox/0, naməlum `mediaType`, `uploadKey` 3 simvol, draftId `../../1` → 400 `validation.failed` | mənfi | BE | inteqrasiya | `HTTP#presign_validation_requiredFields_typeSizeAndDraftFormat` | ✅ |
| MEDIA-PRESIGN-006 | gif/svg → `unsupported_type`; 10 MB+1 → `image_too_large`; 200 MB+1 → `video_too_large`; `DOCUMENT` (PDF) → `unsupported_type` (2026-10-31-dən bağlı, əvvəl 3 MB+1 → `document_too_large`); tam limit hər formatda keçir | mənfi | BE | inteqrasiya | `HTTP#presign_validation_requiredFields_typeSizeAndDraftFormat`, `VAL#presign_unsupportedContentType_rejected`, `VAL#presign_oversizedImage_rejected`, `VAL#presign_oversizedVideo_rejected`, `VAL#presign_exactImageLimit_acceptsAllSupportedFormats`, `VAL#presign_document_acceptsOnlyPdfWithinLimit` | 🧪 |
| MEDIA-PRESIGN-007 | Daxil olmuşun göndərdiyi draftId nəzərə alınmır | kənar | BE | inteqrasiya | `HTTP#presign_signedIn_ignoresDraftId_keyStaysUserScoped` | ✅ |
| MEDIA-PRESIGN-008 | İstifadəçi limiti: N+1 → 429 `media.presign_rate_limit`; rədd olunan sorğular sayılmır; başqa istifadəçi azad | limit | BE | inteqrasiya | `HTTP#presign_perUserLimit_ninthIs429_rejectedRequestsDoNotCount_otherUserFree`, `VAL#presign_exceedsHourlyQuota_rejectedWithRateLimitCode`, `VAL#presign_rejectedAttempts_doNotCountAgainstQuota`, `PRL#*` | 🧪 |
| MEDIA-PRESIGN-009 | Genişlənmə fayl adından yox, `contentType`-dan | təhlükəsizlik | BE | unit | `CIVT#presignUsesTrustedExtensionAndRejectsOversize` | ✅ |
| MEDIA-PRESIGN-010 | Eyni `uploadKey` → eyni açar (mobil təkrar) | kənar | BE | inteqrasiya | `VAL#presign_sameMobileUploadKey_isDeterministicAndUserScoped` | ✅ |
| MEDIA-PRESIGN-011 | S3 rejimi: `uploads/{id}/photos/…`, 15 dəq, `Content-Type`+`Content-Length` imzada; CDN konfiqurasiyasında CDN URL | müsbət | BE | unit | `AWS#presign_s3_signsAPutUnderUploads_withSignedTypeAndLength_15Minutes`, `AWS#presign_s3_cdnConfigured_publicUrlUsesTheCdn`, `CDN#publicUrlForKey_usesCdnHost_whenConfigured` | ✅ |
| MEDIA-PRESIGN-012 | Ümumi yaddaş/Redis limit store çox instansiyada | limit | BE | inteqrasiya | — (testlər in-memory store ilə) | ❌ |

## Birbaşa PUT (lokal rejim, `/api/media/local/**`)

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| MEDIA-LOCAL-001 | CSRF-siz PUT → 403 | təhlükəsizlik | BE | inteqrasiya | `HTTP#localPut_ownership_csrf_magicBytes_andEmptyBody` | ✅ |
| MEDIA-LOCAL-002 | Anonim → istifadəçi yolu, və ya başqa istifadəçi → 403 `media.path_forbidden` | təhlükəsizlik | BE | inteqrasiya | `HTTP#localPut_ownership_csrf_magicBytes_andEmptyBody` | 🧪 |
| MEDIA-LOCAL-003 | `.gif` açar → 400 `path_invalid`; mətn baytları → `unsupported_type`; boş gövdə → `validation.required`; heç biri yazılmır | mənfi | BE | inteqrasiya | `HTTP#localPut_ownership_csrf_magicBytes_andEmptyBody` | 🧪 |
| MEDIA-LOCAL-004 | Gövdə 10 MB-dan böyük → `image_too_large`, fayl yazılmır | təhlükəsizlik | BE | inteqrasiya | `HTTP#localPut_bodyOverTheImageLimit_isRefused_evenWithAWrongContentLength`, `E2ET#lying about the size: …` | ✅ |
| MEDIA-LOCAL-005 | Sahibin düzgün PUT-u → baytlar eynilə saxlanır | müsbət | BE | inteqrasiya | `HTTP#localPut_ownership_csrf_magicBytes_andEmptyBody` | ✅ |
| MEDIA-LOCAL-006 | Real S3-ə brauzerdən presigned PUT (CORS, imza) | şəbəkə | E2E | e2e | — (stend AWS-siz işləyir) | ❌ |

## Confirm

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| MEDIA-CONFIRM-001 | Düzgün foto → 200, 1600×1200 → 1024×768 JPEG 87 (standart, 2026-10-30-dan; əvvəl keyfiyyət 0.76→0.60, ≤ 250 KB); `mediaType` böyük-kiçik hərfə həssas deyil | müsbət | BE | inteqrasiya + e2e | `HTTP#confirm_signedIn_normalisesToDisplayJpeg_andReturnsItsSize`, `E2ET#a valid photo goes presign → PUT → confirm …` | 🧪 |
| MEDIA-CONFIRM-002 | Kənar host → 400 `url_invalid` | təhlükəsizlik | BE | inteqrasiya | `HTTP#confirm_errors_foreignHost_traversal_otherUser_notUploaded_noCsrf`, `VAL#confirm_foreignHostUrl_rejected` | ✅ |
| MEDIA-CONFIRM-003 | `..` → 400 `path_invalid` | təhlükəsizlik | BE | inteqrasiya | `HTTP#confirm_errors_…`, `VAL#confirm_pathTraversal_rejected` | ✅ |
| MEDIA-CONFIRM-004 | Başqa istifadəçinin qovluğu → 403 `not_authorized` | başqasının resursu | BE | inteqrasiya | `HTTP#confirm_errors_…`, `VAL#confirm_anotherUsersFolder_forbidden` | 🧪 |
| MEDIA-CONFIRM-005 | Yüklənməmiş obyekt → 404 `media.not_found` | tapılmadı | BE | inteqrasiya | `HTTP#confirm_errors_…` | ✅ |
| MEDIA-CONFIRM-006 | Qonaq: öz draftı OK; başqa draftId → 403; istifadəçi açarı → `path_invalid`; draftId-siz → `draft_required`; rədd olunan confirm faylı silmir | başqasının resursu | BE | inteqrasiya | `HTTP#confirm_guest_ownDraftOk_otherDraftForbidden_userKeyPathInvalid`, `DRU#draftConfirm_mismatchedDraftId_forbidden`, `DRU#draftConfirm_nonDraftShapedUrl_rejectedAsPathInvalid`, `DRH#confirm_anonymousWithoutDraftId_rejectedAsDraftRequired` | 🧪 |
| MEDIA-CONFIRM-007 | Saxta MIME (mətn baytları `image/jpeg`) → rədd | təhlükəsizlik | BE + E2E | inteqrasiya + e2e | `VAL#confirm_realStoredImage_passes_thenContentSniffCatchesFakes`, `E2ET#spoofed type: …` | 🧪 |
| MEDIA-CONFIRM-008 | Qısa kənar 600 → 400 `image_dimensions` + `params{width,height,min,max}`; fayl silinir | mənfi | BE + E2E | inteqrasiya + e2e | `HTTP#confirm_rejectedUpload_isDeleted_andTheReasonIsReturned`, `VAL#confirm_tooSmallImage_rejectedByDimensionGate`, `E2ET#a photo below 640 px …` | 🧪 |
| MEDIA-CONFIRM-009 | Kənarlar limitdə, amma > 40 MP → rədd | təhlükəsizlik | BE | inteqrasiya | `VAL#confirm_imageUnderEdgeCapsButOverPixelCap_rejected` | ✅ |
| MEDIA-CONFIRM-010 | Zədəli şəkil → `decode_failed` (unsupported yox) | kənar | BE | inteqrasiya | `VAL#confirm_corruptImageBytes_reportedAsDecodeFailure_notUnsupportedType` | ✅ |
| MEDIA-CONFIRM-011 | EXIF 6 → saxlanan piksel portret (web və birbaşa yükləmə) | müsbət | BE + E2E | inteqrasiya + e2e | `VAL#confirm_exifRotatedPortraitPhoto_isStoredUpright`, `E2ET#an EXIF-rotated photo uploaded directly …`, `E2EL#an EXIF-rotated photo (orientation 6) …`, `EXIF#*` | ✅ |
| MEDIA-CONFIRM-012 | Bulanıq/çərçivəli/skrinşot → öz kodu | mənfi | BE | unit | `QP#rejectsHeavyBlackFrame`, `QP#rejectsScreenshotLetterbox`, `QP#blurryFlatImageFailsSharpness`, `QP#sharpDetailedPhotoPassesHeuristics` | ✅ |
| MEDIA-CONFIRM-016 | Skrinşot yalnız tək rəngli zolaqla: ekran zolağı (yanlarda / yuxarı-aşağı) → skrinşot; kölgəli ağ divar, tavan, döşəmə → keçir (2026-11-16) | mənfi + müsbət | BE + WEB + E2E | unit + e2e | `QP#solidBarsAtTheSides_areAScreenshot`, `QP#solidBlackBarsTopAndBottom_areAScreenshot`, `QP#shadedWhiteWallsAtTheSides_areNotAScreenshot`, `QP#shadedCeilingAndFloor_areNotAScreenshot`, `packages/shared/src/media/imageQuality.test.ts`, E2E-R 4 (Salam Avto: bütün fotolar düşməlidir) | ✅ |
| MEDIA-CONFIRM-017 | Ekran pikselləri: kənardan kənara tək rəngli sətir+sütun payı ≥ 0.33 → skrinşot (status barlı telefon skrinşotu qara və ağ fonda, JPEG də); səmanın dörddə biri ağ olan foto, sensor dənəli foto → keçir (2026-11-22) | mənfi + müsbət | BE + WEB | unit | `QP#phoneScreenshotOnBlack_withAStatusBar_isAScreenshot`, `QP#phoneScreenshotOnWhite_sentAsJpeg_isAScreenshot`, `QP#photoWithAClippedWhiteSkyOverAQuarterOfIt_isNotAScreenshot`, `QP#uniformLineShare_countsOnlyLinesOfOneColourEdgeToEdge`, `packages/shared/src/media/imageQuality.test.ts` «screen pixels» | ✅ |
| MEDIA-CONFIRM-013 | S3: HEAD ölçüsü yalan olsa da yükləmə limitdə kəsilir | təhlükəsizlik | BE | unit | `CIVT#s3DownloadIsBoundedEvenIfHeadSizeIsWrong` | ✅ |
| MEDIA-CONFIRM-014 | CSRF-siz confirm → 403; naməlum `mediaType` → `validation.failed` | təhlükəsizlik | BE | inteqrasiya | `HTTP#confirm_errors_…` | ✅ |
| MEDIA-CONFIRM-015 | Təkrar confirm eyni fayla (normallaşdırılmış JPEG yenidən normallaşdırılır) | kənar | BE | inteqrasiya | — | ❌ |

## Video və kəsmə

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| MEDIA-VIDEO-001 | ≤ 90 s video: confirm dərhal qayıdır, sonra kiçik nüsxə ilə əvəzlənir | müsbət | BE | inteqrasiya | `VCI#confirmUpload_returnsImmediately_thenReplacesVideoWithSmallerCompressedCopy` | ✅ |
| MEDIA-VIDEO-002 | Sıxmanın planlanması uğursuz → yükləmə uğurlu, fayl qalır | şəbəkə | BE | inteqrasiya | `VCI#confirmUpload_compressionSchedulingFails_uploadStillSucceeds_fileKept` | ✅ |
| MEDIA-VIDEO-003 | Sıxma söndürülü → orijinal bayt-bayt eyni | kənar | BE | inteqrasiya | `VCI#confirmUpload_videoCompressDisabled_leavesOriginalByteForByteUntouched` | ✅ |
| MEDIA-VIDEO-004 | > 90 s, trim yox → `video_trim_required` | mənfi | BE | inteqrasiya | `VCI#confirmUpload_videoOver90s_withoutTrim_rejectedAsTrimRequired` | 🧪 |
| MEDIA-VIDEO-005 | > 90 s, düzgün trim → kəsilmiş + sıxılmış video | müsbət | BE + E2E | inteqrasiya + e2e | `VCI#confirmUpload_videoOver90s_withValidTrim_succeedsAndProducesTrimmedCompressedVideo`, `E2EL#a 120 s video is trimmed to the 90 s maximum by the server` | ✅ |
| MEDIA-VIDEO-006 | Trim aralığı hələ > 90 s, və ya mənbədən kənar → `video_trim_invalid` | mənfi | BE | inteqrasiya | `VCI#confirmUpload_videoOver90s_trimRangeStillOver90s_rejectedAsTrimInvalid`, `VCI#confirmUpload_videoOver90s_trimEndBeyondSourceDuration_rejectedAsTrimInvalid` | ✅ |
| MEDIA-VIDEO-007 | Trim sıxması uğursuz → `video_trim_failed`, fayl silinir | şəbəkə | BE | inteqrasiya | `VCI#confirmUpload_videoOver90s_trimCompressionFails_rejectedAsTrimFailed_uploadDeleted` | ✅ |
| MEDIA-VIDEO-008 | > 600 s → `video_duration` (trim olsa da); < 5 s → rədd | mənfi | BE + E2E | inteqrasiya + e2e | `VCI#confirmUpload_videoBeyondRawCeiling_rejectedAsDuration_evenWithTrimProvided`, `E2ET#a 4 s video uploaded directly is refused by confirm` | ✅ |
| MEDIA-VIDEO-009 | ≤ 90 s video-ya trim göndərilsə nəzərə alınmır | kənar | BE | inteqrasiya | `VCI#confirmUpload_videoWithinRange_trimParamsIgnored_fullVideoKept` | ✅ |
| MEDIA-VIDEO-010 | ffmpeg: 1280×720-ə endirir (eni/hündürlüyü), böyütmür, kiçildir, xətada `false`, trim bir keçiddə | müsbət | BE | unit | `VC#compress_*` (7 test) | ✅ |
| MEDIA-VIDEO-011 | Müddət `mvhd`-dən; `moov` yox → xəta; MP4/QuickTime brendləri, HEIC/M4A rədd | kənar | BE | unit | `VP#readsDurationFromMvhd`, `VP#rejectsMissingMoov`, `MB#acceptsMp4AndQuickTimeBrands`, `MB#rejectsHeicAndM4aAsVideo` | ✅ |
| MEDIA-VIDEO-012 | Web: ≤ 90 s video da modal açır; dəyişmədən təsdiq → trim yoxdur; > 90 s → `[0,90]` göndərilir; imtina → heç nə; sərt rədd → modal yox | UI-vəziyyət | WEB | komponent | `S3T#a video already within the limit still opens the trim modal …`, `S3T#confirming without touching the handles …`, `S3T#over the limit: …`, `S3T#cancelling the trim modal …`, `S3T#a hard rejection …` | 🧪 |
| MEDIA-VIDEO-013 | Modal: seçim [min,max] içində, sürüşdürmə qaydaları, emal/yenidən cəhd vəziyyəti, döngü | UI-vəziyyət | WEB | komponent | `VTM#*` (14 test) | ✅ |
| MEDIA-VIDEO-014 | Real brauzer: mp4/mov/səssiz → modal → yüklənir → tam müddət oynayır | müsbət | E2E | e2e | `E2EL#${name}: trim modal → upload → served video plays …` | ✅ |
| MEDIA-VIDEO-015 | Önizləmə lightbox-u trim aralığında oynayır | UI-vəziyyət | WEB | komponent | `MPL#*` (6 test) | ✅ |
| MEDIA-VIDEO-016 | 200 MB video ilə real stenddə vaxt/yaddaş | limit | E2E | e2e | — | ❌ |

## Elana qoşma, təhvil, silmə, su nişanı

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| MEDIA-ATTACH-001 | Qonaq URL-ləri dərcdə dəyişmədən qoşulur; ilk şəkil `is_primary`; sıra saxlanır | müsbət | BE | inteqrasiya | `HTTP#guestPhotos_handedOverAtPublish_keepTheirDraftKey_andSurviveTheOrphanSweep`, `DRU#draftOriginUrl_acceptedByAssertOwnedStorageUrl_sameGateCarCreationUses` | ✅ |
| MEDIA-ATTACH-002 | Kənar host → `url_invalid`; bizim host, səhv forma (`catalog/…`) → `path_invalid` | təhlükəsizlik | BE | inteqrasiya + unit | `HTTP#attach_urlOfAnotherHostOrShape_isRefused`, `AWS#assertOwnedStorageUrl_acceptsOurThreeKeyShapes_refusesEverythingElse` | 🧪 |
| MEDIA-ATTACH-003 | `imageDimensions` verilibsə probe yoxdur; dəyişməyən URL damğa izini saxlayır; yeni URL orijinal qalır | kənar | BE | unit | `CSM#attachMedia_usesProvidedDimensionsInsteadOfProbing`, `CSM#attachMedia_carriesSystemWatermarkProvenanceForUnchangedUrlOnly`, `CSM#attachMedia_keepsEveryFreshUrlOriginalForModeration` | ✅ |
| MEDIA-ATTACH-004 | Elan silinir → onun faylları saxlancdan silinir | müsbət | BE | inteqrasiya | `HTTP#deletingAListing_purgesItsStoredFiles` | ✅ |
| MEDIA-ATTACH-005 | Dərcdə su nişanı: hər şəkil bir dəfə, `system_watermarked=true`, ikinci çağırış heç nəyi dəyişmir | müsbət | BE | inteqrasiya | `HTTP#publicationWatermark_stampsEachPhotoOnce_marksProvenance_andIsIdempotent`, `VAL#watermark_downscalesListingPhotoAndReducesStoredBytes` | 🧪 |
| MEDIA-ATTACH-006 | Su nişanı uğursuz (fayl yoxdur) → dərc bloklanır | şəbəkə | BE | inteqrasiya + unit | `HTTP#publicationWatermark_missingFile_blocksPublication`, `LMP#aiApprove_trustedSeller_watermarkFailureBlocksPublication` | ✅ |
| MEDIA-ATTACH-007 | Real brauzer: yarat → moderasiya → ictimai səhifədə bütün şəkillər + oynayan video; rədd → gizli | müsbət | E2E | e2e | `E2EL#approved: …`, `E2EL#rejected: …` | ✅ |
| MEDIA-ATTACH-008 | Redaktədə çıxarılan şəklin faylı (sətir silinir, fayl təmizləmə işinə qalır) | kənar | BE | inteqrasiya | — | ❌ |
| MEDIA-ATTACH-009 | Köhnə multipart endpoint-i **yoxdur** (2026-10-31 silindi, INV-001): DEALER `.html` adlı JPEG göndərir → 404; köhnə delete → 404 | təhlükəsizlik | BE | inteqrasiya | `HTTP#legacyMultipartUploadAndDelete_areGone` | ✅ |
| MEDIA-ATTACH-010 | ~~Köhnə delete: sahib silir, yad 403, yox 404~~ — endpoint silindi (MEDIA-ATTACH-009) | — | BE | — | test silindi | 🚫 |
| MEDIA-ATTACH-011 | ~~Köhnə delete ADMIN rolu ilə~~ — endpoint silindi (MEDIA-ADMIN-002 bağlandı) | — | BE | — | `HTTP#legacyMultipartUploadAndDelete_areGone` | ✅ |

## Təhlükəsizlik (audit halları — hamısı koddan və testlə təsdiqləndi)

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| MEDIA-SEC-001 | Dərc olunmuş qonaq şəkli; yad şəxs URL-dəki draftId ilə `confirm(mediaType=VIDEO)` → şəkil **qalmalıdır** | təhlükəsizlik | BE + E2E | inteqrasiya + e2e | `HTTP#guestPhotoOnALiveListing_strangerConfirmAsVideo_mustNotDeleteIt`, `E2EG#MEDIA-SEC-001: …` — düzəldildi (fix/media-security) | 🧪 |
| MEDIA-SEC-002 | Dərc olunmuş qonaq şəkli; yad şəxs draftId + `uploadKey`=fayl ID ilə presign + PUT → bayt **dəyişməməlidir** | təhlükəsizlik | BE + E2E | inteqrasiya + e2e | `HTTP#guestPhotoOnALiveListing_strangerPresignWithItsKey_mustNotOverwriteIt`, `E2EG#MEDIA-SEC-002: …` — düzəldildi (fix/media-security) | 🧪 |
| MEDIA-SEC-003 | Sahib eyni `uploadKey` ilə moderasiyadan keçmiş, damğalı canlı şəkli əvəzləyə **bilməməlidir** | təhlükəsizlik | BE | inteqrasiya | `HTTP#ownerReusesUploadKey_mustNotReplaceAModeratedWatermarkedPhoto` — düzəldildi (fix/media-security) | 🧪 |
| MEDIA-SEC-004 | A istifadəçisi B-nin URL-lərini qoşa **bilməməlidir**; A elanı silir → B-nin faylları **qalmalıdır** | başqasının resursu | BE + E2E | inteqrasiya + e2e | `HTTP#attachingSomeoneElsesUploads_mustBeRefused_soDeletingTheListingCannotDeleteThem`, `E2EG#MEDIA-SEC-004: …` — düzəldildi (fix/media-security) | 🧪 |
| MEDIA-SEC-005 | Presign + PUT olunub, confirm olunmayıb (600 px) URL qoşula **bilməməlidir** | təhlükəsizlik | BE | inteqrasiya | `HTTP#attachingANeverConfirmedUpload_mustBeRefused` — düzəldildi (fix/media-security) | 🧪 |
| MEDIA-SEC-006 | Biznes müraciətində kənar `logoUrl` və başqasının sənəd URL-i → 400 olmalıdır | təhlükəsizlik | BE | inteqrasiya | `HTTP#businessApplication_foreignLogoAndDocuments_mustBeRefused` — düzəldildi (fix/media-security) | 🧪 |
| MEDIA-SEC-007 | Salon qaralamasında kənar `logoUrl` → 400 olmalıdır | təhlükəsizlik | BE | inteqrasiya | `HTTP#salonDraft_foreignLogo_mustBeRefused` — düzəldildi (fix/media-security) | 🧪 |
| MEDIA-SEC-008 | `toReadableUrl` ixtiyari açar (`uploads/42/documents/secret.pdf`, `backups/db.sql`) üçün imzalı GET verməməlidir | təhlükəsizlik | BE | unit | `AWS#readableUrl_signsOnlyTheOwnersOwnDocuments` — düzəldildi (fix/media-security) | 🧪 |
| MEDIA-SEC-009 | `https://evil-<bucket>.s3…/uploads/5/photos/a.jpg` bizim saxlanc sayılmamalıdır | təhlükəsizlik | BE | unit | `AWS#lookAlikeBucketUrl_mustBeRefused` — düzəldildi (fix/media-security) | 🧪 |

### Yükləmə qeydiyyatı (`media_uploads`, V110 — 2026-10-26)

`REG` = `media/MediaUploadRegistryTest.java`.

| ID | Hal (verilib → edilir → gözlənilir) | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| MEDIA-REG-001 | Öz PENDING açarının təkrar presign-i icazəlidir; başqasının və ya təsdiqlənmiş açar heç vaxt yenidən verilmir | təhlükəsizlik | BE | inteqrasiya | `REG#presign_retryOfOwnPendingIsAllowed_anythingElseIsNeverHandedOutAgain` | ✅ |
| MEDIA-REG-002 | Yükləmə (lokal PUT) yalnız presign olunmuş PENDING açara | təhlükəsizlik | BE | inteqrasiya | `REG#upload_onlyAPresignedPendingKey`, `HTTP#localPut_ownership_csrf_magicBytes_andEmptyBody` | 🧪 |
| MEDIA-REG-003 | Təsdiq: yalnız sahib; elana bağlı fayl heç vaxt; presign olunmamış açar → 404 | təhlükəsizlik | BE | inteqrasiya | `REG#confirm_ownerOnly_neverAnAttachedUpload_neverOneThatWasNeverPresigned` | ✅ |
| MEDIA-REG-004 | Qonaq qaralaması yalnız öz draftId-si ilə təsdiqlənir, dərc edən hesab onu götürür; sonra URL-dəki draftId heç nə açmır | təhlükəsizlik | BE | inteqrasiya | `REG#draft_confirmByItsDraftOnly_thenClaimedByThePublishingAccount` | ✅ |
| MEDIA-REG-005 | Elana bağlama: elan sahibi və ya saxlayan istifadəçi (admin) — yalnız təsdiqlənmiş, yalnız bir elana | başqasının resursu | BE | inteqrasiya | `REG#attach_ownerOrActingUserOnly_confirmedOnly_oneListingOnly` | ✅ |
| MEDIA-REG-006 | Elan silinəndə yalnız onun öz faylları (köhnə elanlar: sahibin prefiksi və ya `cars/{id}/`) | başqasının resursu | BE | inteqrasiya | `REG#delete_onlyTheListingsOwnFiles` | ✅ |
| MEDIA-REG-007 | Loqo/sənəd: sahibin öz təsdiqlənmiş, düzgün növdə yükləməsi | təhlükəsizlik | BE | inteqrasiya | `REG#logoAndDocuments_ownConfirmedUploadOfTheRightKind` | ✅ |
| MEDIA-REG-008 | Rədd olunmuş yükləmə qeyddən silinir, elana bağlı olan heç vaxt | kənar | BE | inteqrasiya | `REG#aRefusedUploadIsForgotten_anAttachedOneNever` | ✅ |
| MEDIA-SEC-010 | Sənəd üçün imzalı GET: 30 dəq, yalnız S3 rejimində; lokal URL dəyişmir | müsbət | BE | unit | `AWS#readableUrl_signsAPresignFlowDocument_30Minutes_andLeavesOtherUrlsAlone` | ✅ |
| MEDIA-SEC-011 | Mobil endpoint-lər: Bearer → istifadəçi; Bearer-siz → `draftId` tələb (400 `media.draft_required`); cookie giriş sayılmır; CSRF lazım deyil; qonaq yalnız IMAGE/VIDEO (LOGO/COVER/DOCUMENT → `media.unsupported_type`); `import-url` Bearer-siz 401 (2026-11-02-dən; əvvəl hamısı Bearer-siz 401) | təhlükəsizlik | BE | inteqrasiya | `HTTP#mobile_bearerOrDraft_noCsrf_guestKindsOnly_discardScoped`, `SEC#mobileMedia*`, `MMCT#*` | ✅ |
| MEDIA-SEC-012 | Mobil `discard`: başqasının URL-i → 403; başqa qonaq draft-ı ilə istifadəçi faylı → 400 `media.path_invalid`; öz URL-i → 204 + fayl silinir; qonaq öz draft-ı ilə | başqasının resursu | BE | inteqrasiya + unit | `HTTP#mobile_bearerOrDraft_…`, `MMCT#discard_*`, `VAL#discard_ownedPendingUpload_deletesStoredObject`, `VAL#discard_anotherUsersUpload_isForbidden` | ✅ |
| MEDIA-SEC-013 | App qonağının yüklədiyi şəkillər (draft) dərcdə elana qoşulur | müsbət | BE | inteqrasiya | `HTTP#appGuestPhotos_uploadedBeforeSignIn_areHandedOverAtPublish` | ✅ |

## URL-dən idxal

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| MEDIA-IMPORT-001 | Anonim → 401 | auth yoxdur | BE | inteqrasiya | `HTTP#importUrl_anonymous401_ssrfHostsRefused` | ✅ |
| MEDIA-IMPORT-002 | 127.0.0.1, 169.254.169.254, 10.x, localhost, metadata.google.internal → `url_forbidden_host` | təhlükəsizlik | BE | inteqrasiya | `HTTP#importUrl_anonymous401_ssrfHostsRefused` | 🧪 |
| MEDIA-IMPORT-003 | ftp://, file://, URL olmayan → `url_invalid` | mənfi | BE | inteqrasiya | `HTTP#importUrl_anonymous401_ssrfHostsRefused` | ✅ |
| MEDIA-IMPORT-004 | Kənar şəkil idxalı (müsbət): elan şəkli 3000×2000 + EXIF → saxlanan 1024×683, EXIF yoxdur, `media_uploads` CONFIRMED; kiçik şəkil → `image_dimensions`, nə fayl, nə qeyd qalır | müsbət | BE | inteqrasiya | `HTTP#importUrl_listingPhoto_isStoredInTheListingStandard_withoutExif`, `HTTP#importUrl_aRefusedImage_isNotKept` (endirmə əvəzlənir; real şəbəkə idxalı `CIVT`-dəki opsional test şərtlə skip olunur) | 🧪 |
| MEDIA-IMPORT-005 | Yönləndirmə metadata ünvanına / şəxsi ünvana həll olunan ada, limitdən böyük gövdə, 404 | təhlükəsizlik | BE | unit (lokal HTTP server) | `RemoteImageFetcherTest#aRedirectToTheMetadataAddress_isRefused`, `#aRedirectToANameThatResolvesPrivate_isRefusedByTheSameGuard`, `#aBodyPastTheLimit_isCutOff`, `#aMissingFile_isAFetchFailure` | ✅ |

## Sahibsiz faylların təmizlənməsi

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| MEDIA-ORPHAN-001 | Söndürülü → heç nəyə toxunmur; dry-run → tapır, silmir | müsbət | BE | inteqrasiya | `ORPH#disabled_touchesNothing_evenForOldUnreferencedFiles`, `ORPH#enabledDryRun_findsButNeverDeletes_oldUnreferencedFile` | ✅ |
| MEDIA-ORPHAN-002 | Köhnə, istinadsız → silinir; təzə → qalır; istinadlı → qalır; `cars/…` heç vaxt | müsbət | BE | inteqrasiya | `ORPH#enabledLive_*` (5 test; açarlar qeydə alınmış) | 🧪 |
| MEDIA-ORPHAN-003 | Qonaq draft faylı: dərc olunub → qalır; atılıb → silinir | müsbət | BE | inteqrasiya | `HTTP#guestPhotos_handedOverAtPublish_keepTheirDraftKey_andSurviveTheOrphanSweep` | 🧪 |
| MEDIA-ORPHAN-004 | İstinad yoxlaması bütün cədvəllərdə (car_media, dealers, business_applications, verification, brand authorization; jsonb və mətn) | müsbət | BE | inteqrasiya | `REF#*` (15 test) | ✅ |
| MEDIA-ORPHAN-005 | S3 rejimində siyahı/sil (paginator) | şəbəkə | BE | inteqrasiya | — (S3 mock yoxdur) | ❌ |
| MEDIA-ORPHAN-006 | Defolt: iş açıq, dry-run söndürülü, 48 saat (əvvəl söndürülü + dry-run) | uyğunluq | BE | inteqrasiya | `HTTP#sweep_isOnByDefault_andDeletesForReal` | ✅ |
| MEDIA-ORPHAN-007 | Redaktədə elandan çıxarılan şəkil: faylı və `media_uploads` qeydi silinir, elanda qalanlar qalır | müsbət | BE | inteqrasiya | `HTTP#sweep_aPhotoDroppedFromAnEditedListing_isDeleted_withItsRow_theKeptOnesStay` | 🧪 (`forgetSwept` söndürüldü → test sındı) |
| MEDIA-ORPHAN-008 | Web `/discard`: öz bağlanmamış yükləmə → 204, fayl+qeyd dərhal silinir; elandakı şəkil → 4xx, qalır; yad → 403; CSRF-siz → 403 | təhlükəsizlik | BE | inteqrasiya | `HTTP#discard_web_signedIn_removedBeforePublishing_…` | 🧪 (`requireConfirmable` söndürüldü → test sındı) |
| MEDIA-ORPHAN-009 | Web `/discard` qonaq: yalnız öz draft-ı; draftId-siz → `media.draft_required`; başqa draft → 403 | təhlükəsizlik | BE | inteqrasiya | `HTTP#discard_web_guest_ownDraftOnly` | ✅ |
| MEDIA-ORPHAN-010 | Web forma: bu ziyarətdə yüklənmiş şəkil silinəndə `discardUpload(url, draftId)`; elanın mövcud şəkli silinəndə çağırılmır | müsbət | WEB | unit | `S3S#removing a photo uploaded on this visit …` (2 hal) | ✅ |
| MEDIA-ORPHAN-011 | `discardUpload` gövdəsi `{publicUrl, draftId?}`; xəta atılmır, real səbəb log-a yazılır | şəbəkə | WEB | unit | `UMUT#discardUpload …` (2 test) | ✅ |
| MEDIA-ORPHAN-012 | Mobil qaralama: silinmiş link (404/403) → `queued`, yenidən yüklənir; qalanlar `uploaded`; elanın mövcud mediası yoxlanmır | müsbət | MOB | unit | `LMCT#a reopened draft whose upload the server swept …`, `LMCT#a listing's existing media is never checked …` | ✅ |
| MEDIA-ORPHAN-013 | Mobil `isStored`: 404/403 → yox; 200 → var; şəbəkə xətası → var | şəbəkə | MOB | inteqrasiya (real Dio) | `AMF#isStored: …` | ✅ |
| MEDIA-ORPHAN-014 | Paylaşılan bucket: bu mühitin `media_uploads` qeydi olmayan köhnə, istinadsız foto/video/qonaq faylı **silinmir**; yanındakı öz sahibsiz faylı silinir, qeydi də gedir | təhlükəsizlik | BE | inteqrasiya | `ORPH#enabledLive_keepsOldUnreferencedFile_thatThisEnvironmentNeverUploaded`, `ORPH#enabledLive_sharedStorage_deletesOnlyItsOwnOrphan_andForgetsItsRow` | 🧪 (qeydiyyat yoxlaması söndürüldü → hər iki test sındı) |

## Qaydalar (dəyişməz — yalnız test olunur)

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| MEDIA-RULE-001 | Web `LISTING_MEDIA` = backend `ListingMediaLimits` (3–25, 1 video, 10/200 MB, 640…10 000, 5…90/600, tiplər) | uyğunluq | WEB | unit | `LMR#3–25 photos, 1 video, …` | ✅ |
| MEDIA-RULE-002 | Klient şəkil: jpeg/png/webp, düz 640 px qəbul; boş; 10 MB qəbul, +1 rədd (decode-dan əvvəl) | kənar | WEB | unit | `LMR#accepts jpeg, png and webp at exactly 640 px …`, `LMR#empty file → empty; 10 MB is ok, …` | 🧪 |
| MEDIA-RULE-003 | Klient: MIME səhv, baytlar səhv, MIME↔bayt uyğunsuz → type; MIME yoxdursa baytlar qərar verir | mənfi | WEB | unit | `LMR#wrong declared type, wrong bytes, …` | 🧪 |
| MEDIA-RULE-004 | Klient: 639 qısa və ya 10 001 uzun kənar → dimensions; 10 000×640 qəbul | kənar | WEB | unit | `LMR#short edge 639 or long edge 10001 → dimensions` | 🧪 |
| MEDIA-RULE-005 | Klient keyfiyyət: blur/framed/screenshot; decode xətası → type | mənfi | WEB | unit | `LMR#quality heuristic %s → that error`, `LMR#a decoder failure is reported as type, …` | ✅ |
| MEDIA-RULE-006 | 40 MP brauzerdə də: 8000×5000 keçir, 8000×6000 → dimensions (MEDIA-PARITY-003 bağlandı, 2026-10-31) | uyğunluq | WEB | unit | `LMR#40 MP cap, same as the server: …` | ✅ |
| MEDIA-RULE-014 | 60 MB seçim yalnız ölçüsünə görə rədd olunur — açılmır, başlıq da oxunmur | təhlükəsizlik | WEB | unit | `LMR#a 60 MB pick is refused from its size alone …` | ✅ |
| MEDIA-RULE-007 | Magic bytes (klient = `MediaMagicBytes`): jpeg/png/webp; gif/svg/pdf/mətn yox; mp4 brendləri, qt, HEIC/M4A (major və uyğun brend) rədd | təhlükəsizlik | WEB + BE | unit | `LMR#jpeg, png, webp are recognised; …`, `LMR#mp4 brands → video/mp4, …`, `MB#*` | 🧪 |
| MEDIA-RULE-008 | Klient video: mp4/mov; boş; 200 MB+1; webm, HEIC baytları, mətn → type | mənfi | WEB | unit | `LMR#mp4 and mov with matching bytes pass; …`, `LMR#webm/avi declared, …` | ✅ |
| MEDIA-RULE-009 | Video müddət təsnifatı: 5 / 90 / 90+ / 600 / 600+ | kənar | WEB | unit | `VMFT#classifyVideoDuration *` (8 test) | ✅ |
| MEDIA-RULE-010 | Hər xəta öz `listing.media.*` mətninə | i18n | WEB | unit | `LMR#every image/video error maps to …` | ✅ |
| MEDIA-RULE-011 | Örtük (klient və server): ≥ 1010×323, ≤ 10 000, ≤ 40 MP, 10 MB, saxta/kəsilmiş fayl | mənfi | WEB + BE | unit + inteqrasiya | `VDI#*`, `CIVT#*`, `CUH#putAndConfirmEnforceBackendRulesWithoutFrontend`, `VAL#confirm_coverPhoto_*` | ✅ |
| MEDIA-RULE-012 | Logo qısa kənar ≥ 120, keyfiyyət yoxlaması yox; LOGO/COVER presign qəbul | müsbət | BE | inteqrasiya | `VAL#presign_logoAndCoverMediaTypes_accepted` | ⚠️ logo confirm ölçü həddinin öz testi yoxdur |
| MEDIA-RULE-013 | Real brauzer: JPG/PNG/WebP/640 qəbul; 600×450 və 45 MP rədd; 12 MB dərhal rədd (heç nə göndərilmir, 2026-10-30-dan); .jpg adlı mətn və PDF rədd; dublikat rədd | müsbət | E2E | e2e | `E2EL#JPG, PNG, WebP and an exactly-640px photo …`, `E2EL#rejects ${name} …`, `E2EL#a 12 MB photo is refused at once …`, `E2EL#a text file named .jpg and a PDF …`, `E2EL#the same photo twice …` | ✅ |
| MEDIA-RULE-015 | Server, web/admin və app nüsxələrindəki limitlər eynidir (elan şəkli/video, örtük, logo); üç növ öz qaydasını saxlayır (örtük və logo 640 həddinə tabe deyil; 1024×768, 352×352) | uyğunluq | BE + WEB + MOB | unit | `MediaLimitsParityTest#*` | ✅ |

## Web — yükləmə klienti (`useMediaUpload`)

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| MEDIA-WEB-001 | Daxil olmuş: presign gövdəsində draftId yoxdur; S3 PUT yalnız `Content-Type`, cookie/CSRF yox; confirm; ölçülər keşə | müsbət | WEB | unit | `UMUT#signed-in: presign body has no draftId; …` | 🧪 |
| MEDIA-WEB-002 | Qonaq: eyni draftId presign və confirm-də | uyğunluq | WEB | unit | `UMUT#guest: the same draftId goes into presign AND confirm` | 🧪 |
| MEDIA-WEB-003 | Lokal saxlanc: PUT cookie + `X-XSRF-TOKEN` | müsbət | WEB | unit | `UMUT#local storage (no AWS): …` | ✅ |
| MEDIA-WEB-004 | Video trim → confirm-də trim sahələri; trimsiz → yox | müsbət | WEB | unit | `UMUT#video with a trim range: …` | ✅ |
| MEDIA-WEB-005 | COVER brauzerdə yoxlanır, rədd → heç bir sorğu | mənfi | WEB | unit | `UMUT#COVER is validated in the browser before any request; …` | ✅ |
| MEDIA-WEB-006 | PUT 5xx/şəbəkə → 2 təkrar; davamlı → `MediaPutError(network)`, confirm yox | şəbəkə | WEB | unit | `UMUT#PUT 5xx and network failures are retried twice …`, `UMUT#PUT keeps failing → MediaPutError …` | 🧪 |
| MEDIA-WEB-007 | `createMediaDraft`, `importMediaFromUrl` sorğu formaları | müsbət | WEB | unit | `UMUT#createMediaDraft posts /media/draft …` | ✅ |
| MEDIA-WEB-008 | Xəta səbəbi: şəbəkə vs saxlanc; backend kodu ölçü ilə ("600×450") | UI-vəziyyət | WEB | unit | `UMUT#dropped connection vs storage refusal are told apart`, `UMUT#a backend media code becomes its own text, …` | ✅ |
| MEDIA-WEB-009 | Mətni olan kodlar fallback-a düşmür | i18n | WEB | unit | `UMUT#%s has a specific message (not the fallback)` | ✅ |
| MEDIA-WEB-012 | PUT 4xx təkrarlanmamalıdır (indi 3 dəfə) | şəbəkə | WEB | unit | `UMUT#PUT 4xx (expired/invalid signature) is not retried — BUG MEDIA-WEB-012` (`it.fails`) | 🐞 |

## Web — media addımı ekranı (`Step3Media`)

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| MEDIA-WEB-013 | İlk vəziyyət: 3 bucaq slotu, 0/3, min-şəkil xəbərdarlığı, "Şəkil əlavə et", xəta yox | UI-vəziyyət | WEB | komponent | `S3S#first render: …` | ✅ |
| MEDIA-WEB-014 | Yüklənir: blob dərhal, "Yüklənir…", sonra real URL, blob sərbəst | UI-vəziyyət | WEB | komponent | `S3S#in flight: …` | ✅ |
| MEDIA-WEB-015 | 3 şəkil: 3/3, xəbərdarlıq yox, bir "Əsas şəkil" | UI-vəziyyət | WEB | komponent | `S3S#three photos: …` | ✅ |
| MEDIA-WEB-016 | Klient rəddi: real səbəb, plitə silinir, yükləmə yox | UI-vəziyyət | WEB | komponent | `S3S#a photo the rules refuse: …` | ✅ |
| MEDIA-WEB-017 | Dublikat → mətn, yükləmə yox | mənfi | WEB | komponent | `S3S#the same photo twice: …` | 🧪 |
| MEDIA-WEB-018 | Cəmi > 25 → mətn, heç nə əlavə olunmur | limit | WEB | komponent | `S3S#more than 25 in total: …` | 🧪 |
| MEDIA-WEB-019 | Server rəddi → server səbəbi, plitə gedir; partiyada bir xəta qalanları dayandırmır | şəbəkə | WEB | komponent | `S3S#server refuses (e.g. 400 media.image_blurry): …`, `S3S#one failure in a batch does not stop the rest` | 🧪 |
| MEDIA-WEB-021 | Sil və "Əsas şəkil et" formadakı sıranı dəyişir | müsbət | WEB | komponent + e2e | `S3S#remove and set-primary change the form order …`, `E2EG#… several + primary …` | ✅ |
| MEDIA-WEB-022 | Qonaq/daxil olmuş eyni çağırış, yalnız draftId fərqli | uyğunluq | WEB | komponent | `S3S#auth state %s: …`, `S3T#an image upload threads the same draftId …` | 🧪 |
| MEDIA-WEB-023 | Draft mint uğursuz → partiyanın plitələri silinir, xəta | şəbəkə | WEB | komponent | `S3T#handleUploadImages clears every blob tile …`, `S3T#a rejected draftId mint on confirm throws …` | ✅ |
| MEDIA-WEB-024 | en dili | i18n | WEB | komponent | `S3S#en: the step speaks English` | ✅ |
| MEDIA-WEB-025 | ru dili ekranda | i18n | WEB | komponent | — (açar pariteti MEDIA-I18N-001 ilə) | ⚠️ yalnız açar səviyyəsində |
| MEDIA-WEB-026 | a11y: plitə düymələrinin adı var | a11y | WEB | komponent | `S3S#a11y: every tile action has an accessible name` | ✅ |
| MEDIA-WEB-027 | a11y: klaviatura ilə sıra dəyişmə (dnd-kit `KeyboardSensor` yoxdur) | a11y | WEB | komponent | — (funksiya yoxdur; FLOW §9) | ❌ |
| MEDIA-WEB-028 | Yüklənmə zamanı ikinci seçim / təkrar klik | təkrar klik | WEB | komponent | — | ❌ |
| MEDIA-WEB-030 | Adi 16:9 telefon şəkli (1920×1080) qəbul olunur — 2026-10-30-dan orijinal serverə gedir, brauzerdə kiçiltmə yoxdur (`resizeImage.ts` silindi) | mənfi | WEB + BE + E2E | inteqrasiya + e2e | `HTTP#photos_signedIn_rawSixteenByNine_…`, `E2EG#MEDIA-WEB-030: …` | ✅ |
| MEDIA-WEB-031 | 40 MP-dan böyük orijinal (9000×5000) brauzerdə rədd edilir (ölçü yoxlamasından sonra, bir decode) (serverlə eyni limit), "çox kiçik və ya çox böyük" | təhlükəsizlik | WEB + E2E | unit + e2e | `listing-media.spec.ts` (photo-too-many-pixels); server də rədd edir (`MEDIA-PHOTO-006` ilə eyni yol) | ✅ |
| MEDIA-X-001 | Qonaq qiyməti yazandan sonra yaradılış formasında **qalmalıdır** (indi `price-assessment` 401 → refresh 401 → `/login`) — sahibi listing-agent | uyğunluq | E2E | e2e | `E2EG#MEDIA-X-001: …`; mövcud `E2EC#guest fills the whole form …` də bu səbəbdən düşür — düzəldildi (fix/price-assessment-guest: qiymət yoxlaması yalnız daxil olmuş istifadəçidə); real brauzerdə keçir | ✅ |

## Web — logo/örtük (`FileUpload`)

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| MEDIA-FU-001 | Dərhal rejim: seçim yüklənir, URL commit olunur | müsbət | WEB | komponent | `FUT#immediate mode: …` | ✅ |
| MEDIA-FU-002 | `deferUpload`: seçim yalnız önizləmə; `flush()` yükləyir və URL qaytarır | müsbət | WEB | komponent | `FUT#deferUpload: a pick only previews; …` | 🧪 |
| MEDIA-FU-003 | `validateFile` rəddi və yükləmə xətası real mətnlə | UI-vəziyyət | WEB | komponent | `FUT#validateFile rejection …`, `FUT#an upload failure surfaces the thrown reason, …` | ✅ |
| MEDIA-FU-004 | http olmayan link lokalda rədd | təhlükəsizlik | WEB | komponent | `FUT#a pasted non-http link is refused locally …` | 🧪 |
| MEDIA-FU-005 | Link: brauzer fetch → yükləmə; CORS xətası → `import-url` | müsbət | WEB | komponent | `FUT#a pasted link: …`, `FUT#CORS failure on a pasted link → server-side import-url` | ✅ |
| MEDIA-FU-010 | Link: yükləmə **rədd olunanda** (dublikat, kiçik) `import-url`-ə keçmir; yapışdırılan fayl `validateFile`-dan keçir (INV-017) | təhlükəsizlik | WEB | komponent | `FUT#a pasted link that the upload refuses is NOT re-sent …`, `FUT#a pasted link goes through validateFile …` | 🧪 (köhnə kodla sındı) |
| MEDIA-FU-006 | maxFiles dolanda əlavə zonası gizlənir | limit | WEB | komponent | `FUT#maxFiles reached: …` | ⚠️ `maxReached` mətni yoxlanmır |
| MEDIA-WEB-020 | Qonaq `/avtosalonlar/qosul`-da logo linki yapışdırır → səhifədə **qalmalıdır** (indi `import-url` 401 → `/login`, forma itir) | UI-vəziyyət | WEB + E2E | komponent + e2e | `FUT#deferUpload: a pasted link is also deferred until flush() — BUG MEDIA-WEB-020` (`it.fails`), `E2EG#MEDIA-WEB-020: …` — **qismən**: AUTH-WEB-061-dən sonra qonaq səhifədə qalır, forma itmir (e2e keçir); amma yapışdırılmış link hələ də gecikdirilmir — qonaq üçün `import-url` 401, loqo idxal olunmur (`FUT` testi hələ 🐞) | ⚠️ |
| MEDIA-FU-007 | Link sahəsinin label-i (yalnız placeholder) | a11y | WEB | komponent | — | ❌ |
| MEDIA-FU-008 | Biznes müraciəti tam axını (fayl seç → OTP → flush → submit) | müsbət | E2E | e2e | — (mövcud `business-*` spec-lər dealer-agent-indir; media addımı ayrıca yoxlanmayıb) | ❌ |
| MEDIA-FU-009 | Örtük nisbəti 2020:646 ± 5 % brauzerdə: 2216×709, ±5 % kənarları keçir; 1508×401, 2020×1000, 3000×646, 1010×1010 → `error.media.cover_ratio` | mənfi | WEB | unit | `VDI#accepts %sx%s (the 2020:646 banner ratio …)`, `VDI#rejects %sx%s: not the banner ratio` | ✅ |
| MEDIA-DEALER-001 | Standart sabitlənib: loqo 352, örtük nisbəti 2020/646, tolerans 5 % | uyğunluq | BE | unit | `DIS#theStandardValues_areTheMeasuredReference` | ✅ |
| MEDIA-DEALER-002 | Loqo: enli şəffaf PNG → 352×352 JPEG, ağ fon, kənarları kəsilmir; kiçik loqo mərkəzdə, böyüdülmür; EXIF yox | müsbət | BE | unit + inteqrasiya | `DIS#logo_*` (2), `HTTP#logo_isStoredAs352SquareJpeg_withoutExif` | ✅ |
| MEDIA-DEALER-003 | Örtük nisbəti serverdə (10 hal, ±5 % kənarları) + `CIV` rəddi `media.cover_ratio` | mənfi | BE | unit | `DIS#coverRatio_is2020by646_plusMinus5Percent`, `CIVT#rejectsAnotherRatio` | ✅ |
| MEDIA-DEALER-004 | Örtük metadata itkisiz silinir: JPEG (APP1/APP13/şərh gedir, ICC/Adobe qalır, şəkil baytları eyni), PNG (orijinala bayt-bayt), WebP (EXIF/XMP + bayraqlar, RIFF ölçüsü) | təhlükəsizlik | BE | unit | `DIS#cover_jpeg_*`, `DIS#cover_png_*`, `DIS#cover_webp_*` | ✅ |
| MEDIA-DEALER-005 | EXIF fırlanmalı JPEG örtük düz çevrilir, EXIF qalmır | kənar | BE | unit | `DIS#cover_jpegWithExifRotation_isTurnedUpright_andHasNoExif` | ✅ |
| MEDIA-DEALER-006 | Örtük real axında: piksellər dəyişmir, EXIF gedir; kvadrat örtük → `media.cover_ratio`, fayl silinir | müsbət | BE | inteqrasiya | `HTTP#cover_keepsItsPixels_losesItsExif_andMustBeTheBannerRatio` | ✅ |
| MEDIA-DEALER-007 | `IMAGE` kimi təsdiqlənmiş fayl `COVER` kimi istifadə olunanda yenidən yoxlanır (ölçü və ya nisbət rəddi), keçəndə qeyd `COVER` olur | təhlükəsizlik | BE | inteqrasiya | `HTTP#aPhotoConfirmedAsImage_usedAsACover_isCheckedAsACover_notLetThrough` | 🧪 (yoxlama söndürüldü → test sındı) |

## Admin

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| MEDIA-ADMIN-003 | presign (CSRF, cookie) → S3 PUT (cookie/CSRF yox) → confirm | müsbət | ADMIN | unit | `ADM#presign (CSRF, cookies) → S3 PUT …` | 🧪 |
| MEDIA-ADMIN-004 | Lokal PUT cookie + CSRF; uğursuz PUT-dan sonra confirm yox | müsbət | ADMIN | unit | `ADM#local storage: …`, `ADM#a failing step stops the chain …` | ✅ |
| MEDIA-ADMIN-005 | `import-url` sorğusu | müsbət | ADMIN | unit | `ADM#importMediaFromUrl posts url + mediaType …` | ✅ |
| MEDIA-ADMIN-001 | Rədd olunan presign/confirm/import-da serverin kodu xətada qalır və öz mətni ilə göstərilir (`AdminMediaError`, `adminMediaErrorMessage`) | UI-vəziyyət | ADMIN | unit | `ADM#a refused confirm keeps the server reason …`, `ADM#a refused import and a refused presign keep their codes too` | ✅ (2026-10-31) |
| MEDIA-ADMIN-006 | Admin elan videosu (INV-015) — 2026-11-25-dən admin saytın formasındadır, video saytın kəsmə axını ilə (≤ 90 s bütöv, uzun video → kəsmə pəncərəsi, rədd səbəbi, silmə) | müsbət | ADMIN | komponent | `S3T`, `S3S`, `VTM` (əvvəl `AdminListingVideoField.test.tsx`, fayl silindi) | ✅ |
| MEDIA-ADMIN-007 | Admin redaktəsi sahibin videosunu **saxlayır** (əvvəl hər saxlamada silinirdi, INV-018); silinmiş video göndərilmir | reqressiya | ADMIN | unit | `packages/listing-form/src/create-listing/listingFormSchema.test.ts#editing a saved listing re-sends what it has` (əvvəl `AdminListingVideoField.test.tsx`) | ✅ |
| MEDIA-ADMIN-008 | Admin video klienti kəsməni confirm-ə ötürür | müsbət | ADMIN | unit | `ADM#a video is confirmed with its trim range` | ✅ |
| MEDIA-ADMIN-006 | Admin elan səhifələri (`/cars/new`, `/cars/:id/edit` — saytın forması) və `DealerFormModal` media UI (1280); 2026-11-25-dək `CarFormModal` | vizual | ADMIN | vizual | — | ❌ |

## Mobil

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| MEDIA-MOB-001 | Video: presign gövdəsi (`uploadKey`=sha256), PUT bayt+başlıqlar, confirm gövdəsi (2026-10-30-dan foto `/photos`-a gedir — MEDIA-PHOTO-009) | müsbət | MOB | inteqrasiya (real Dio) | `AMF#video: presign body, PUT bytes + headers, confirm body` | ✅ |
| MEDIA-MOB-002 | Video: `VIDEO`; kəsmə seçilməyibsə trim sahəsi getmir, seçilibsə confirm-ə gedir | uyğunluq | MOB | inteqrasiya | `AMF#video: mediaType VIDEO, …`, `AMU#a trim range on the asset is threaded through to confirm` | ✅ |
| MEDIA-MOB-003 | Eyni fayl təkrarı → eyni `uploadKey`; açar 64 hex | kənar | MOB | unit + inteqrasiya | `AMF#a retry of the same picked file …`, `AMU#upload retry key is stable, opaque, and API-valid` | 🧪 |
| MEDIA-MOB-004 | Confirm rədd → xəta kodu ilə çağırana; `discard` çağırılır | şəbəkə | MOB | inteqrasiya | `AMF#video confirm refused (400 media.image_blurry): …` | 🧪 |
| MEDIA-MOB-005 | PUT uğursuz → confirm yox, `discard`; `discard` də uğursuz olsa əsl xəta qalır | şəbəkə | MOB | inteqrasiya | `AMF#PUT fails (storage 403 / offline): …`, `AMF#discard failing too …` | ✅ |
| MEDIA-MOB-006 | Natamam presign → FormatException, PUT yox | kənar | MOB | inteqrasiya | `AMF#an incomplete presign answer …` | ✅ |
| MEDIA-MOB-007 | Ləğv → sorğu ləğv, confirm yox | təkrar klik | MOB | inteqrasiya | `AMF#cancelled before the PUT: …`, `LMCT#cancelled upload cannot transition to uploaded` | 🧪 |
| MEDIA-MOB-008 | Klient limitləri (MIME, 10/200 MB), dublikat (eyni yol/məzmun), bərpa | mənfi | MOB | unit | `LMA#*`, `LMCT#rejects duplicate, invalid MIME, and oversized assets`, `LMCT#rejects a re-picked photo …`, `LMCT#restores confirmed uploads …` | ✅ |
| MEDIA-MOB-009 | Daxil olmuş və qonaq seçimi dərhal real yüklənir (2026-11-02-dən; əvvəl qonaq 550 ms simulyasiya) | müsbət | MOB | unit | `LMCO#an authenticated author auto-uploads …`, `LMCO#a guest author (no session yet) auto-uploads a photo for real too …` | ✅ |
| MEDIA-MOB-013 | Qonaq: `draft` bir dəfə (eyni vaxtda seçilən fayllar bir sorğuda birləşir), `draftId` presign/confirm/`photos?draftId`/discard-a gedir; daxil olmuşda heç vaxt | müsbət | MOB | inteqrasiya (real Dio) | `AMU#an anonymous upload mints a draft once …`, `AMU#a second anonymous upload …`, `AMU#concurrent first anonymous uploads …`, `AMU#an anonymous photo goes to /photos …`, `AMU#a signed-in photo …`, `AMU#an anonymous discard carries the draftId`, `AMU#authenticated upload never mints …` | ✅ |
| MEDIA-MOB-010 | Media bölməsi 320 px overflow-suz, bucaq siyahısı, ilk şəkil əsas | vizual | MOB | widget | `LMCO#media controls and queue render without overflow at 320px`, `LMCO#the required-angle checklist advances …`, `LMCO#only the first photo gets the primary-photo badge` | ✅ |
| MEDIA-MOB-011 | Şəxsi qovluq: yalnız sahib/elan qovluğu, yaratma/redaktə ayrı | təhlükəsizlik | MOB | unit | `PFS#*` | ✅ |
| MEDIA-MOB-012 | Rədd olunan yükləmə `failed` (qırmızı + ikon), göndərmə bloklanır | UI-vəziyyət | MOB | widget | `LMFR#a refused upload is marked failed …` | ✅ |
| MEDIA-MOB-020 | Server səbəbi istifadəçiyə göstərilir (web-in mətni): bulanıq; ölçüdə real ölçü + aralıq; en/ru; tanınmayan kod → ümumi mətn; hər kodun mətni; şəbəkə; səbəb yenidən cəhddə silinir, ləğvdə yoxdur (2026-11-02-dən; əvvəl itirdi) | UI-vəziyyət | MOB | widget + unit | `LMFR#the server reason (media.image_blurry) is shown to the user`, `LMFR#a too-small photo shows its real size …`, `LMFR#the reason follows the app language …`, `LMFR#a code with no text …`, `LMFT#*` | ✅ |
| MEDIA-MOB-021 | Qonaq OTP-dən sonra `uploadPending` → hamısı yüklənir → göndərmə | müsbət | MOB | widget | — (`listing_form_screen_test.dart` bu yolu yükləmə ilə birlikdə yoxlamır) | ❌ |
| MEDIA-MOB-022 | Seçilən video əvvəl kəsmə ekranına düşür; 5 s-dən qısa / 600 s-dən uzun dərhal rədd; tam aralıq → orijinal kəsilmədən; aralıq → trim confirm-ə; confirm rəddi namizədi saxlayır; ləğv heç nə əlavə etmir | uyğunluq | MOB | unit | `LMCO#a picked video never uploads straight away …`, `LMCO#a video outside the raw-eligible duration window …`, `LMCO#… trim range threaded through`, `LMCO#… untouched source …`, `LMCO#a failed confirm leaves the trim candidate …`, `LMCO#cancelling a trim candidate …` | ✅ |
| MEDIA-MOB-025 | Kəsmə ekranının real görüntüsü (video decode, tutacaqlar, mətnlər) | vizual | MOB | vizual | iOS simulyator (2026-10-16 ilk budaqda, 2026-11-02 təkrar); widget testi yoxdur — `video_player` platforma kanalı testdə işləmir | ⚠️ yalnız əl ilə |
| MEDIA-MOB-023 | Mobil qaranlıq tema / böyük şrift media bölməsində | vizual | MOB | widget | — | ❌ |
| MEDIA-MOB-024 | Real cihazda kamera/qalereya seçimi | vizual | MOB | vizual | — (tap avtomatlaşdırması yoxdur) | ❌ |
| MEDIA-MOB-030 | Biznes/salon logosu `LOGO` kimi presign → PUT → confirm, təsdiqlənmiş URL | müsbət | MOB | inteqrasiya | `LCU#business application: logo goes …`, `LCU#salon profile: logo goes …` | ✅ |
| MEDIA-MOB-031 | Logo confirm rəddi → `Failure` | şəbəkə | MOB | inteqrasiya | `LCU#…: a refused confirm comes back as a Failure, …` (2) | ✅ |
| MEDIA-PARITY-004 | Mobil örtük `COVER` qaydası ilə yüklənir (2026-10-31-dək `IMAGE` idi) | uyğunluq | MOB | inteqrasiya | `LCU#…: a cover is uploaded under the cover rules (COVER, like web) — MEDIA-PARITY-004 fixed` (×2) | 🧪 (`IMAGE`-ə qaytarıldı → test sındı) |
| MEDIA-MOB-032 | Növ fayl adından yox, baytlardan: `.png` adlı WebP → `image/webp` (presign və PUT) | uyğunluq | MOB | inteqrasiya | `LCU#…: the type comes from the bytes, not the name …` (×2), `DIF#sniff: …` | ✅ |
| MEDIA-WEB-033 | Web və admin də: `.jpg` adlı PNG loqo/örtük/elan fotosu qəbul olunur və `image/png` kimi presign/PUT/POST edilir (2026-11-15; əvvəl «Dəstəklənməyən fayl formatı») | uyğunluq | WEB/ADM | vahid + e2e | `sniffMedia.test`, `listingMediaRules.test#the bytes decide…`, `validateDealerImageFile.test#takes the type from the bytes…`, `useMediaUpload.test#the declared type comes from the bytes…`, admin `upload.test#a PNG saved as .jpg…`, `dealer-flow-audit.spec#A4` | ✅ |
| MEDIA-MOB-033 | 10 MB-dan böyük, boş və ya şəkil olmayan loqo/örtük → öz kodu ilə `ValidationFailure`, heç bir sorğu getmir | mənfi | MOB | inteqrasiya | `LCU#…: over 10 MB, empty or not an image …` (×2) | ✅ |
| MEDIA-MOB-034 | Serverin rədd kodu saxlanır və səbəb kimi göstərilir: hər media kodunun öz mətni (az/en/ru), başqa kodlar ümumi mətnə | UI-vəziyyət | MOB | unit + inteqrasiya | `DIF#$locale: every media code has its own message …` (×3), `LCU#…: the server's refusal keeps its code …` (×2) | ✅ |

## i18n

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| MEDIA-I18N-001 | `listing.media.*`/`media.*` açarları az/en/ru-da eyni | i18n | WEB | unit | `MI18N#the same listing.media.* / media.* keys …` | ✅ |
| MEDIA-I18N-002 | Boş mətn yox; en/ru-da tərcüməsiz az mətni yox; placeholder-lər saxlanır | i18n | WEB | unit | `MI18N#%s: no media text is blank`, `MI18N#%s: no media text left identical …`, `MI18N#%s: every placeholder …` | ✅ |
| MEDIA-I18N-003 | 21 media xəta kodunun hər dildə mətni; `image_dimensions`-da {width,height,min,max} | i18n | WEB | unit | `MI18N#%s: every media error code with a message has it`, `MI18N#%s: image_dimensions text …` | ✅ |
| MEDIA-I18N-004 | `video_trim_required/invalid/failed`, `draft_required`, `draft_rate_limit` mətni olmalıdır (indi generic) | i18n | WEB | unit | `MI18N#%s: trim and guest-draft codes have a message too — BUG MEDIA-I18N-004` (`it.fails` ×3), `UMUT#… — BUG MEDIA-I18N-004` (×5) | 🐞 |
| ~~MEDIA-I18N-005~~ | `document_too_large` mətni 10 MB deyir, server limiti 3 MB idi — sənəd yükləməsi bağlandığı üçün (INV-006) kod artıq atılmır, mətn köhnə klientlər üçün qalır | i18n | WEB | unit | `MI18N#%s: document_too_large states the real 3 MB limit — BUG MEDIA-I18N-005` (×3, `it.fails` qalır) | ➖ aktual deyil |
| MEDIA-I18N-006 | Mobil ARB media açarları az/en/ru | i18n | MOB | unit | — | ❌ |

## Vizual (real brauzer, stend, 1280 + 390)

Ekran görüntüləri: `/private/tmp/claude-501/-Users-rahib-Desktop-generals-cars/f2dc5586-51a9-48b1-9a7b-b24034f91654/scratchpad/media-visual/` (`E2E_SHOT_DIR` ilə `E2EG`), qonaq olaraq.

| ID | Hal | Növ | Platforma | Səviyyə | Test | Vəziyyət |
|---|---|---|---|---|---|---|
| MEDIA-VIS-001 | Boş: məlumat banneri (SMS kodu), 0/3 çipləri, 3 bucaq illüstrasiyası + "Şəkil əlavə et", video bloku, sarı xəbərdarlıq; 390-da 2 sütun | vizual | E2E | vizual (1280 + 390) | `E2EG` → `empty-*.png` | ✅ |
| MEDIA-VIS-002 | Yüklənir: ilk slotda tutqun önizləmə + spinner + "Yüklənir…", video düyməsi solğun (deaktiv) | vizual | E2E | vizual (1280 + 390) | `E2EG` → `uploading-*.png` | ⚠️ bucaq siyahısı yükləmə bitmədən "1/3" göstərir |
| MEDIA-VIS-003 | Xəta (600×450): qırmızı alert real mətnlə | vizual | E2E | vizual (1280 + 390) | `E2EG` → `error-too-small-*.png` | ⚠️ MEDIA-VIS-010 |
| MEDIA-VIS-004 | Çox böyük (45 MP): eyni "çox kiçik və ya çox böyük" mətni (səbəb resize, MEDIA-WEB-030) | vizual | E2E | vizual (1280 + 390) | `E2EG` → `error-too-large-*.png` | ⚠️ mətn real səbəbi demir |
| MEDIA-VIS-005 | Bir neçə şəkil: "Sıranı dəyişmək üçün…" ipucu, "Əsas şəkil" nişanı; 390-da ulduz/zibil ikonları həmişə görünür, 1280-də hover | vizual | E2E | vizual (1280 + 390) | `E2EG` → `several-photos-*.png`, `reordered-primary-*.png` | ✅ |
| MEDIA-VIS-006 | Kəsmə modalı: başlıq, izah, önizləmə + play, "Seçilib: 10s / 90s maks.", filmstrip, İmtina / "Təsdiqlə və yüklə"; 390-da ekrana sığır | vizual | E2E | vizual (1280 + 390) | `E2EG` → `trim-modal-*.png` | ✅ |
| MEDIA-VIS-007 | Qonaq qiymət yazdıqdan sonra `/login` ekranı (MEDIA-X-001) | vizual | E2E | vizual (1280) | `E2EG` → `guest-after-price-entered-1280.png` | 🐞 |
| MEDIA-VIS-008 | 16:9 şəkil rəddi | vizual | E2E | vizual (1280) | `E2EG` → `wide-16x9-photo-1280.png` | 🐞 |
| MEDIA-VIS-009 | Biznes müraciəti, qonaq link yapışdırandan sonra `/login` | vizual | E2E | vizual (1280) | `E2EG` → `business-guest-paste-url-1280.png` | 🐞 |
| MEDIA-VIS-010 | Xəta alert-i şəkil slotlarına yaxın olmalıdır (indi ~445 px aşağıda, video blokundan sonra; 1280×900-də slotlara baxan istifadəçi görmür) | vizual | E2E | vizual | `E2EG` log: `1280: add-photo y=1164, alert y=1608`; `390: 1665 / 2149` | ⚠️ ölçülüb, qərar lazımdır |
| MEDIA-VIS-011 | 390-da `scrollIntoView` başlığı yapışqan irəliləyiş paneli altında qalır (`scroll-margin` yoxdur) | vizual | E2E | vizual (390) | `E2EG` → `empty-390.png` | ⚠️ |

## Bütün yükləmə yerləri — audit tapıntıları (2026-10-31)

Mənbə: [`UPLOAD-INVENTORY.md`](UPLOAD-INVENTORY.md) §4. INV-013…016 mövcud MEDIA-ADMIN-001, MEDIA-MOB-020 və qərar
gözləyən iki işdir (admin video, app qalereya videosu) — orada qeyd olunub.

| ID | Hal | Növ | Status |
|---|---|---|---|
| MEDIA-INV-001 | Köhnə `POST /api/cars/{id}/media` yoxdur (404) — standartdan yan keçən, fayl adından uzantı götürən yol bağlıdır | təhlükəsizlik | ✅ `HTTP#legacyMultipartUploadAndDelete_areGone` |
| MEDIA-INV-002 | `import-url` istifadəçi limitinə tabedir (presign sayğacı), limitdən sonra 429 | təhlükəsizlik | 🧪 `HTTP#importUrl_sharesThePerUserLimit_everyAttemptCounts` |
| MEDIA-INV-003 | `import-url` DNS rebinding: yoxlanmış ünvandan başqasına qoşulmur | təhlükəsizlik | ✅ `RemoteImageFetcherTest` (9 hal) |
| MEDIA-INV-004 | `import-url` `mediaType` yalnız IMAGE/LOGO/COVER; VIDEO/DOCUMENT/digər → `media.unsupported_type` | təhlükəsizlik | 🧪 `HTTP#importUrl_onlyImageKinds_nothingIsDownloadedForAnotherKind` |
| MEDIA-INV-005 | Qonaq draft presign yalnız IMAGE/VIDEO; LOGO/COVER/DOCUMENT → rədd | təhlükəsizlik | 🧪 `HTTP#guest_mayUploadOnlyListingPhotosAndVideo` |
| MEDIA-INV-006 | `DOCUMENT` presign və confirm bağlıdır (web və app, PDF də) → `media.unsupported_type`, heç nə qeydə alınmır; şəkil `DOCUMENT` kimi təsdiqlənə bilmir və toxunulmaz qalır; köhnə sənədlərin oxunması işləyir | təhlükəsizlik | 🧪 `HTTP#documentUpload_isClosed_onWebAndApp_andAPhotoCannotBeConfirmedAsOne`, `MSV#presign_document_isClosed_evenForAPdfWithinTheOldLimit`, `AWS#readableUrl_signsOnlyTheOwnersOwnDocuments` |
| MEDIA-INV-007 | `import-url` ilə elan şəkli saxlananda 1024×768 çərçivə JPEG 87, EXIF yoxdur, keyfiyyət yoxlanır | standart | 🧪 `HTTP#importUrl_listingPhoto_isStoredInTheListingStandard_withoutExif`, `#importUrl_aRefusedImage_isNotKept` |
| MEDIA-INV-008 | Web salon profilində səhv nisbətli örtük yükləmədən əvvəl `error.media.cover_ratio` ilə rədd | paritet | ✅ `VDI` (cover), `SVV` `validateFile` |
| MEDIA-INV-009 | Admin diler formasında loqo/örtük öz qaydası ilə yoxlanır (kənar, nisbət) | paritet | ✅ `VDI`, `ADF` `validateFile` |
| MEDIA-INV-010 | Ortaq `validateLogoFile`: < 120 px loqo yükləmədən əvvəl rədd (web, admin; app eyni rəqəmlər) | paritet | 🧪 `VDI#logo upload validation`, `dealer_image_file_test.dart`, `logo_cover_upload_test.dart` |
| MEDIA-INV-011 | Kataloq şəkil URL-ləri: qərar (yükləmə və ya yalnız https + öz host) və onun testi | standart | 🚫 təxirə salınıb (owner, 2026-10-31) |
| MEDIA-INV-012 | `import-url` alınmayanda real səbəb log-da (host/query-siz) | keyfiyyət | ✅ kod oxunuşu (`RIF` log) |

## Mutasiya yoxlamaları (🧪)

Hər biri: qoruyucu söndürüldü → göstərilən test(lər) uğursuz oldu → `git checkout` ilə bərpa, `git diff` təmiz.
Skriptlər: `scratchpad/media_mutate.py` (BE), `media_mutate_web.py` (WEB/shared/ui); mobil və admin eyni üsulla.

| Mutasiya | Söndürülən qoruyucu | Öldürən test |
|---|---|---|
| B01 | confirm: istifadəçi prefiksi | `HTTP#confirm_errors_…` |
| B02 | confirm: draft prefiksi | `HTTP#confirm_guest_ownDraftOk_…` |
| B03 | draft IP limiti | `HTTP#draft_perIpLimit_…`, `DRL` |
| B04 | presign istifadəçi limiti | `HTTP#presign_perUserLimit_…` |
| B05 | lokal PUT sahib prefiksi | `HTTP#localPut_ownership_…` |
| B06 | lokal PUT magic bytes | `HTTP#localPut_ownership_…` |
| B07 | min kənar 640 (müvəqqəti, dəyişməz qayda) | `HTTP#confirm_rejectedUpload_…`, `VAL#confirm_tooSmallImage_…` |
| B08 | rədd olunan yükləmənin silinməsi | `HTTP#confirm_rejectedUpload_…` |
| B09 | qoşmada açar forması | `HTTP#attach_urlOfAnotherHostOrShape_…`, `AWS` |
| B10 | SSRF host/DNS | `HTTP#importUrl_…` |
| B11 | presign şəkil ölçüsü (müvəqqəti) | `HTTP#presign_validation_…` |
| B12 | təmizləmədə istinad yoxlaması | `HTTP#guestPhotos_…`, `ORPH` |
| B13 | confirm-də normallaşdırma | `HTTP#confirm_signedIn_normalises…` |
| B14 | köhnə delete sahiblik | `AWS#legacyDeleteMedia_…` |
| B15 | confirm magic bytes | `VAL#confirm_realStoredImage_…` |
| B16 | > 90 s trim tələbi (müvəqqəti) | `VCI` |
| B17 | anonim presign draftId tələbi | `HTTP#presign_anonymousWithoutDraft_…`, `DRH` |
| B18 | su nişanının təkrarlanmaması | `HTTP#publicationWatermark_stampsEachPhotoOnce_…` |
| W01 | şəkil yükləməsinə draftId | `S3T`, `S3S#auth state %s` |
| W02 | tam aralıqda trim göndərməmək | `S3T#confirming without touching …` |
| W03 | dublikat yoxlaması | `S3S#the same photo twice` |
| W04 | 25 şəkil ön yoxlaması | `S3S#more than 25 …` |
| W05 | uğursuz yükləmədə plitənin silinməsi | `S3S#server refuses …`, `S3S#one failure …` |
| W06 | confirm-də draftId | `UMUT#guest: …` |
| W07 | S3 PUT cookie-siz | `UMUT#signed-in: …` |
| W08 | PUT təkrarı | `UMUT#PUT 5xx …`, `UMUT#PUT keeps failing …` |
| W09 | klient min kənar (müvəqqəti) | `LMR#short edge 639 …`, `LMR#accepts jpeg, png and webp …` |
| W10 | MIME ↔ bayt uyğunluğu | `LMR#wrong declared type, …` |
| W11 | HEIC brendlərinin rəddi | `LMR#mp4 brands → …` (ilk cəhddə **sağ qaldı** → `ftyp('heic','isom')` halı əlavə edildi → öldürüldü) |
| W12 | klient 10 MB (müvəqqəti) | `LMR#empty file → empty; 10 MB …` |
| W13 | `FileUpload` deferUpload | `FUT#deferUpload: a pick only previews …` |
| W14 | `FileUpload` http olmayan link | `FUT#a pasted non-http link …` |
| A01 | mobil `uploadKey` | `AMF` |
| A02 | mobil xətada `discard` | `AMF` |
| A03 | mobil IMAGE/VIDEO | `AMF` |
| A04 | mobil ləğvin bağlanması | `AMF` |
| X01 | admin CSRF başlığı | `ADM` |

## Komandalar və nəticələr (2026-10-25)

- BE (yeni): `mvn -q -f backend/pom.xml test -Dtest='MediaHttpIntegrationTest,MediaServiceAwsModeTest'` → 36 test, 0 uğursuz, 9 deaktiv (🐞).
- BE (bütün media + əlaqəli): `mvn -q -f backend/pom.xml test -Dtest='com.cars.media.*Test,SecurityConfigIntegrationTest,CarServiceOrderListingIntegrationTest'` → 224 test, 0 uğursuz, 11 skip (9 🐞 `_BUG` + `CIVT#realCoverFixturesThroughUploadConfirmation`, `CIVT#realTurboImport` — şərtli skip).
- BE 🐞: `… -Dtest='MediaHttpIntegrationTest#*_BUG,MediaServiceAwsModeTest#*_BUG' -Djunit.jupiter.conditions.deactivate='org.junit.*DisabledCondition'` → 9/9 uğursuz (gözlənilən; səbəblər: fayl silindi, bayt dəyişdi, 200 əvəzinə 400, imza verildi, istisna atılmadı).
- WEB: `cd apps/public && npx vitest run src/shared/hooks/useMediaUpload.test.ts` və `cd packages/listing-form && npx vitest run` (2026-11-25-dən create-listing testləri paketdədir; əvvəl: `src/modules/dashboard/components/create-listing` → 15 fayl, 141 test keçirdi);
  `cd packages/shared && npx vitest run src/media` → 3 fayl, 38; `cd packages/ui && npx vitest run src/components/listing-media src/components/file-upload` → 2 fayl, 15;
  `cd apps/admin && npx vitest run src/shared/media` → 1 fayl, 5. Cəmi 14 `it.fails` (🐞) — keçməsi xətanın hələ olduğunu təsdiq edir.
- MOB: `cd apps/mobile && flutter test test/features/listings test/features/business test/features/salon` → 323 keçdi, 3 skip (🐞); `--run-skipped` ilə 🐞 faylları uğursuz (gözlənilən). Qeyd: `pubspec.yaml`-da `assets/qa/` qovluğu bu worktree-də yoxdur (xəbərdarlıq, testlərə təsir etmir).
- E2E (stend 13000/18080, bu budaqdan qaldırılıb): `E2E_PUBLIC_URL=http://localhost:13000 E2E_ADMIN_URL=http://localhost:13001 npx playwright test tests/public/media/ --project=public` → 30/30 (22 mövcud + 8 yeni; 6-sı `test.fail` 🐞). Mövcud `E2EC#guest fills the whole form …` isə MEDIA-X-001 üzündən **düşür** (bu budaqda dəyişdirilmədi). `E2E_EXPECT_BUGS=0` ilə 6 🐞 testi adi test kimi uğursuz oldu, hər biri real səbəblə.
- Mutasiya: BE 18/18, WEB 14/14 (W11 testi gücləndirildikdən sonra), MOB 4/4, ADMIN 1/1 öldürüldü; hər mutasiyadan sonra `git diff` təmiz.
