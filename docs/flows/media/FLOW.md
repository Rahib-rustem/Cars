# Media axını (FLOW)

> Sahib: `media-agent` (`.claude/agents/media-agent.md`). Format: `docs/flows/README.md`.
> Bütün hallar və testlər: [`CASES.md`](CASES.md). **Bütün yükləmə yerlərinin siyahısı, ümumi standart (S1–S11) və
> uyğunluq matrisi:** [`UPLOAD-INVENTORY.md`](UPLOAD-INVENTORY.md) — yeni yükləmə yeri əvvəl oraya yazılır. Son yoxlama: **2026-10-25**, budaq
> `docs/media-flow-and-cases` (= `dev` + auth pilot sənədləri). Köhnə `docs/MEDIA.md` — dizayn qeydi
> (TUS/HLS/Lambda kimi heç vaxt qurulmamış şeyləri təsvir edir); ziddiyyət olarsa bu fayl düzdür.
> Sətir nömrələri bu commit-dəki kod üçündür.

Qısaltmalar: `MS` = `backend/src/main/java/com/cars/media/MediaService.java`,
`MPC` = `…/media/MediaPresignController.java`, `MMC` = `…/media/MobileMediaController.java`,
`LMC` = `…/media/LocalMediaController.java`, `RIF` = `…/media/RemoteImageFetcher.java` (import-url endirməsi),
`OJ` = `…/media/OrphanedMediaCleanupJob.java`, `MRC` = `…/media/MediaReferenceChecker.java`,
`LML` = `…/media/ListingMediaLimits.java`, `CIV` = `…/media/CoverImageValidator.java`,
`CS` = `backend/src/main/java/com/cars/car/CarService.java`, `SC` = `…/config/SecurityConfig.java`,
`BAS` = `…/dealer/BusinessApplicationService.java`, `DSS` = `…/dealer/DealerSalonService.java`,
`S3M` = `packages/listing-form/src/create-listing/Step3Media.tsx`,
`UMU` = `packages/listing-form/src/api/mediaApi.ts` (saytın `apps/public/src/shared/hooks/useMediaUpload.ts` faylı ona bağlanır; yükləmə vəziyyəti hook-u `packages/listing-form/src/media/useMediaUpload.ts`), `CLV` = `apps/public/src/modules/dashboard/views/CreateListingView.tsx`,
`VMF` = `packages/shared/src/media/validateMediaFile.ts`,
`FU` = `packages/ui/src/components/file-upload/FileUpload.tsx`,
`ALMU` = `apps/mobile/lib/src/features/listings/data/api_listing_media_uploader.dart`.

---

## 1. Məqsəd və sərhədlər

Media domeni **faylın** brauzerdən/tətbiqdən saxlanca qədər yolu və orada qalmasına cavabdehdir:
elan şəkli: xam faylın **tək** `POST /photos` sorğusu (server saxlayır, yoxlayır, normallaşdırır);
video/logo/örtük/sənəd: presign → birbaşa PUT (S3 və ya lokal) → confirm (yenidən yoxlama, normallaşdırma, video sıxma/kəsmə),
qonaq `draft-{uuid}` yükləmələri, IP/istifadəçi limitləri, idxal (`import-url`), logo/örtük/sənəd
yükləmələri, dərc anında su nişanı (`watermarkApprovedListing`), sahibsiz faylların təmizlənməsi,
oxuma üçün imzalı link (`toReadableUrl`), web `Step3Media`/`VideoTrimModal`/`FileUpload`, admin
`upload.ts`, mobil `ApiListingMediaUploader` və logo/örtük yükləmələri.

**Media-ya aid deyil (sahibi):**

| Mövzu | Sahib | Media-nın payı |
|---|---|---|
| Elanın yaradılması/redaktəsi/silinməsi (`CarService`) | `listing-agent` | `assertOwnedStorageUrl`, `extractS3Key`, `probeDimensions` (`CS:801,821,814,834`), silmədə `deleteStoredObject` (`CS:609-615`) |
| Moderasiya, video kadr çıxarma (`ModerationVideoFrameExtractor`) | `moderation-agent` | təsdiqdə `watermarkApprovedListing` (`ai/ListingModerationService.java:248`, `admin/AdminService.java:163`, `CS:372`) |
| Biznes müraciəti / salon profili | `dealer-agent` | örtüklər `confirmUpload(...,"COVER")` ilə yoxlanır (`BAS:79-84`, `DSS:427-431`); yeni logo / sənəd sahibin öz təsdiqlənmiş LOGO / DOCUMENT yükləməsi olmalıdır (MEDIA-SEC-006/007, 2026-10-26) |
| CSRF cookie, sessiya | `auth-agent` | qonaq üçün `ensureCsrf()` → `GET /api/auth/csrf` (`CLV:197-214`) |
| Yaradılış formasında qiymət yoxlaması (`usePriceAssessment`) | `listing-agent` | qonağı `/login`-ə atır → media axını qırılır (🐞 MEDIA-X-001, §9) |

## 2. Giriş nöqtələri

### 2.1 Backend endpoint-ləri

| Metod | Yol | Kod | Auth (`SC`) | CSRF | Limit |
|---|---|---|---|---|---|
| POST | `/api/media/draft` | `MPC:34` | permitAll (`SC:193`) | **tələb** | IP: `app.media.draft.ip-max`/`ip-window-minutes` (`MS:153-159`) |
| POST | `/api/media/photos?draftId=` | `MPC.uploadPhoto` | permitAll (`SC:193`) | tələb | presign ilə **eyni** sayğaclar (istifadəçi / draft IP); gövdə = xam fayl, `Content-Length` > 10 MB → dərhal `media.image_too_large`, oxuma 10 MB-da kəsilir |
| POST | `/api/media/presign` | `MPC:40` | permitAll (`SC:193`) | tələb | daxil olmuş: istifadəçi `app.media.presign.user-max`; qonaq: draft IP limiti (mint ilə **ortaq** sayğac) |
| POST | `/api/media/confirm` | `MPC:58` | permitAll (`SC:193`) | tələb | **limit yoxdur** (`MediaDraftRateLimiter` javadoc-u əksini deyir, §9) |
| POST | `/api/media/import-url` | `MPC:132` | authenticated (`SC:214` anyRequest) + `@PreAuthorize DEALER/BUYER/ADMIN` | tələb | presign ilə **ortaq** istifadəçi limiti, hər cəhd sayılır (2026-10-31-dək limit yox idi); yalnız IMAGE/LOGO/COVER |
| PUT | `/api/media/local/{key}` | `LMC:30` | permitAll (`SC:194`); yalnız `app.aws.enabled=false` olanda mövcuddur | tələb | ölçü limiti gövdədə (`LMC:57-63`) |
| GET/HEAD | `/media/files/**` | `config/LocalMediaConfig.java` | permitAll (`SC:185-186`) | — | — |
| ~~POST~~ | ~~`/api/cars/{carId}/media`~~ (köhnə multipart) | — | **silindi 2026-10-31** (UPLOAD-INVENTORY INV-001): fayl adından uzantı, PDF elan mediasına, standart/qeydiyyat yox; heç bir klient çağırmırdı | — | — |
| ~~DELETE~~ | ~~`/api/cars/{carId}/media/{mediaId}`~~ (köhnə) | — | **silindi 2026-10-31** (MEDIA-ADMIN-002) | — | — |
| POST | `/api/mobile/v1/media/photos` | `MMC.uploadPhoto` | permitAll (`SC`) | yox | daxil olmuş: istifadəçi limiti; qonaq: `?draftId=` (UUID) + draft IP limiti; web `/photos` ilə eyni |
| POST | `/api/mobile/v1/media/presign` | `MMC.presign` | permitAll (`SC`) | yox | Bearer → istifadəçi; Bearer-siz → `draftId` tələb (qonaq yalnız IMAGE/VIDEO) |
| POST | `/api/mobile/v1/media/confirm` | `MMC.confirm` | permitAll (`SC`) | yox | trim sahələri ötürülür (2026-11-02-dən; əvvəl ötürülmürdü) |
| POST | `/api/media/discard` | `MPC.discard` | permitAll (`SC:193`) | tələb | — ; gövdə `{publicUrl, draftId?}`; yalnız öz, elana **bağlanmamış** yükləmə (qonaq öz draft-ı); elandakı şəkil rədd olunur |
| POST | `/api/mobile/v1/media/discard` | `MMC.discard` | permitAll (`SC`) | yox | gövdə `{publicUrl, draftId?}` — web ilə eyni |
| POST | `/api/mobile/v1/media/draft` | `MMC.createDraft` | permitAll (`SC`) | yox | IP limiti, web `/api/media/draft` ilə eyni (2026-11-02-dən; əvvəl yox idi) |

Media-nı **saxlayan** (domenin istehlakçısı olan) endpoint-lər: `POST/PUT /api/cars` (`imageUrls`, `videoUrl`,
`imageDimensions`), `POST /api/dealers/me/business-application` (`logoUrl`, `coverPhotoUrls`, `documents`),
`PUT /api/dealers/me/salon` və `/submit` (`logoUrl`, `coverPhotoUrls`, `documents`), mobil ekvivalentləri.

### 2.2 Web (apps/public)

| Yer | Fayl | Qeyd |
|---|---|---|
| `/elanlar/yarat` media addımı | `S3M` (+ `ListingMediaGallery`, `PhotoUploadSlots`, `VideoUploadSlot`, `MediaPreviewLightbox` — `packages/ui/src/components/listing-media/`) | qonaq və daxil olmuş eyni kod; fərq yalnız `ensureDraftId` |
| Video kəsmə | `create-listing/VideoTrimModal.tsx` | hər etibarlı seçimdə açılır |
| Draft | `CLV:197-214` `ensureDraftId` → `ensureCsrf()` → `POST /media/draft`; paralel çağırışlar bir draft paylaşır; xətada promise sıfırlanır | daxil olmuşda `undefined` |
| HTTP | `UMU` (`uploadFileViaPresign`, `createMediaDraft`, `importMediaFromUrl`, `resolveMediaUploadErrorMessage`) | |
| Elan redaktəsi | `EditListingView` → eyni `Step3Media` | |
| Logo/örtük | `FileUpload` (`FU`) → `BusinessApplicationView` (`/avtosalonlar/qosul`), `SalonVerificationView` (kabinet) | `deferUpload`: fayllar submit-ə qədər yüklənmir; **link yapışdırmaq gecikdirilmir** (🐞 MEDIA-WEB-020) |

### 2.3 Mobil (apps/mobile)

| Ekran / sinif | Fayl |
|---|---|
| Elan forması media bölməsi | `features/listings/presentation/widgets/listing_media_section.dart` |
| Koordinator | `presentation/listing_media_coordinator.dart` (qonaq və daxil olmuş eyni: seçimdə real yükləmə; video əvvəl `trimCandidate` olur) |
| Video kəsmə | `presentation/widgets/listing_video_trim_screen.dart` (zaman xətti, başlanğıc/son tutacaqları, təkrarlanan önizləmə; tam aralıq seçilibsə orijinal kəsilmədən gedir — web kimi) |
| Yükləmə vəziyyəti | `presentation/listing_media_controller.dart` (`queued/uploading/uploaded/failed/cancelled`) |
| HTTP | `ALMU` (qonaqda bir dəfə `draft`, hamısına ötürülür; şəkil `/photos`, video presign `uploadKey = sha256(localId)` → PUT → confirm + trim; xətada `discard`) |
| Seçici | `data/image_picker_listing_media_picker.dart` (kamera 600 s-ə qədər; hər videonun müddəti `video_player` ilə oxunur) |
| Lokal saxlama | `data/private_listing_media_file_store.dart` (sahib/elan qovluğu) |
| Göndərmə | `listing_form_screen.dart:395-404`: qonaq → `InlineOtpSheet` → `uploadPending()` → `readyForSubmit` |
| Logo/örtük | `features/business/data/business_application_repository_impl.dart:81-125`, `features/salon/data/salon_repository_impl.dart:46-…` |

### 2.4 Admin panel (apps/admin)

**Elan — yeni və redaktə** (`/cars/new`, `/cars/:id/edit`, 2026-11-25-dən): saytın formasının özü (`@cars/listing-form`,
`S3M`/`UMU`) — şəkil `/media/photos`-dan (admin-in öz `{adminId}/photos/...` qovluğunda; elana bağlanarkən server
`actingUserId` ilə qəbul edir), video presign/confirm + saytın kəsmə axını, admin klienti
`apps/admin/src/services/client/adminHttp.ts` (sessiyanı panelin tək `trySilentRefresh`-i yeniləyir). Redaktə mövcud
videonu hər saxlamada göndərir (INV-018, `listingToForm` → `formToRequest`). 2026-11-25-dək admin elan forması ayrı idi
(`CarFormModal` + `AdminListingVideoField`, presign ilə) — silindi.
**Diler forması:** `src/shared/media/upload.ts` — eyni presign/PUT/confirm (fetch ilə); `DealerFormModal.tsx:284-288`
(logo/örtük + `import-url`). Xəta: `AdminMediaError` (addım, status, serverin gövdəsi) → `adminMediaErrorMessage` —
serverin kodu öz mətni ilə (2026-10-31-dək `'presign failed'` / `'upload failed'` / `'confirm failed'`, MEDIA-ADMIN-001).
Diler forması loqo/örtüyü `validateLogoFile`/`validateCoverFile` ilə yoxlayır. Siyahı: [`UPLOAD-INVENTORY.md`](UPLOAD-INVENTORY.md) §2.2.

## 3. Axınlar addım-addım

### 3.1 Elan şəkli — web (qonaq və daxil olmuş eynidir)

1. `S3M.handleUploadImages`: ümumi say `> 25` → `listing.media.maxPhotos`, heç nə yüklənmir.
   Hər fayl üçün plitə dərhal yaranır, amma **lokal şəkil göstərilmir** — boz plitədə yalnız "Yüklənir…"
   (`PhotoUploadSlots`: `isUploading` olanda `<img>` çəkilmir).
2. `ensureDraftId()` (bir dəfə): qonaqda `GET /api/auth/csrf` + `POST /api/media/draft` → `{draftId}`; daxil
   olmuşda `undefined`. Xəta → bütün bu partiyanın plitələri silinir, real səbəb göstərilir.
3. Hər fayl ardıcıl, **brauzerdə heç bir kiçiltmə yoxdur**: `validateListingImageFile` (`VMF`) yalnız dərhal cavab
   vermək üçündür — server eynisini yoxlayır. Sıra: boş → **10 MB** → MIME → magic bytes (yalnız 16 bayt) — bunlar
   faylı **açmadan**; yalnız keçəndə **bir** decode: qısa kənar ≥ 640, uzun ≤ 10 000, ≤ 40 MP, keyfiyyət. 10 MB-dan
   böyük foto açılmadan rədd olunur (60 MB seçim səhifəni dondurmur), heç nə göndərilmir.
4. SHA-256 məzmun hash-i ilə dublikat yoxlaması → `listing.media.imageDuplicate`.
5. `uploadListingPhoto(file, draftId)` (`UMU`): **bir** `POST /media/photos?draftId=` sorğusu, gövdə = xam fayl,
   `Content-Type` = faylın tipi (yoxdursa `application/octet-stream`), 120 s timeout →
   `MS.uploadListingPhoto`:
   1. limit (istifadəçi və ya draft IP, presign ilə eyni sayğac); `Content-Length` > 10 MB → `media.image_too_large`
      (gövdə oxunmur); oxuma 10 MB-da kəsilir (`readLimited`).
   2. tip baytlara görə (`MediaMagicBytes`), JPEG/PNG/WebP deyilsə `media.unsupported_type`; sayğac yalnız keçəndə artır.
   3. açarı **server** seçir: `{userId}/photos/{uuid}.ext` və ya `draft-{draftId}/photos/{uuid}.ext` (draftId yalnız UUID),
      `media_uploads`-da PENDING, xam fayl saxlanca (S3 `uploads/<açar>` və ya lokal) yazılır.
   4. presign axınının **eyni** `confirmUploadAt` yolu: `validateStoredObject` (ölçü, magic bytes, qısa kənar ≥ 640,
      uzun ≤ 10 000, ≤ 40 MP, keyfiyyət) → **normallaşdırma** ([elan şəkli standartı](LISTING-PHOTO-STANDARD.md)): EXIF düzəlişi, 1024×768 çərçivəyə sığdırma (nisbət saxlanır), JPEG 87 sabit,
      eyni açara yazılır (orijinal saxlanmır), su nişanı **yoxdur** → CONFIRMED → cavab `{publicUrl, width, height}`.
      İstənilən rədd → fayl saxlancdan silinir, qeyd unudulur, səbəb kodu ilə qayıdır.
6. Uğurda plitə serverin saxladığı nüsxəni göstərir (önizləmə = elanda görünən şəkil), ölçülər modul keşinə
   yazılır və elan göndərilərkən `imageDimensions` kimi ötürülür. Xəta → plitə silinir, `resolveMediaUploadErrorMessage`
   real səbəbi göstərir (şəbəkə / backend kodu); xəbərdarlıq bölmənin **altında** çıxır (⚠️ MEDIA-VIS-010).
7. Sıra/əsas şəkil: `ListingMediaGallery` yalnız formadakı `imageUrls` sırasını dəyişir; ilk URL dərcdə `is_primary`.

### 3.2 Video — web (kəsmə ilə)

1. `S3M.handleUploadVideo` (`S3M:241-249`): `validateListingVideoFile` (`VMF:149-186`: 200 MB, MIME, ftyp brendi —
   HEIC/M4A rədd, `<video>` ilə müddət); 5 s-dən qısa və ya 600 s-dən uzun → xəta, modal açılmır.
2. Hər etibarlı seçimdə `VideoTrimModal` açılır (≤ 90 s olsa da). Defolt seçim `[0, min(müddət, 90)]`.
3. `handleTrimConfirm` (`S3M:255-274`): seçim tam mənbədirsə (±0,05 s) **trim parametri göndərilmir**; əks halda
   `trimStartSeconds/trimEndSeconds` confirm-ə əlavə olunur. Draft eyni.
4. Backend `resolveVideoTrim` (`MS:1579-1616`): mənbə 5…90 s → trim nəzərə alınmır; 90…600 s → trim **tələb**
   (`media.video_trim_required`), aralıq 5…90 s və mənbə daxilində (+0,5 s tolerans) olmalıdır
   (`media.video_trim_invalid`); trim varsa sıxma+kəsmə **sinxron** (`MS:436-443`), uğursuzsa
   `media.video_trim_failed` və fayl silinir; trim yoxdursa sıxma asinxron (`videoCompressionExecutor`, 1–2 axın,
   növbə 50), uğursuzluq yükləməni pozmur (`MS:444-449`).
5. `VideoCompressor`: H.264/AAC, ≤ 1280×720 (böyütmür), CRF 23, 180 s timeout, 80 MB tavan; eyni açara
   `Cache-Control: no-cache` ilə yazılır (`MS:513-535`).
6. Modal yükləmə bitənə qədər "emal olunur" vəziyyətində qalır; xətada "yenidən cəhd" (VideoTrimModal testləri).

### 3.3 Qonaq → dərc (təhvil)

1. Qonağın bütün faylları `draft-{draftId}/…` altında real yüklənir (3.1/3.2).
2. "Elan yayımla" → `PublishOtpModal` (OTP) → sessiya → `POST /api/cars` `imageUrls` = draft URL-ləri (`CLV:265-268`
   blob qalıqlarını süzür).
3. `CS.attachMedia`: bu elanın artıq olan şəkli (redaktə) olduğu kimi qalır; yeni URL üçün
   `MediaService.claimForListing` → `MediaUploadRegistry.claimForListing`: yükləmə CONFIRMED olmalı və elan sahibinə,
   saxlayan istifadəçiyə (admin) və ya qonaq qaralamasına aid olmalıdır; ATTACHED olur (`car_id`), sahib = elan sahibi.
   Əvvəl yalnız URL forması yoxlanırdı (MEDIA-SEC-004/005, 2026-10-26 düzəldildi). Ölçülər `imageDimensions`-dan, yoxdursa
   `probeDimensions`; `car_media` sətri.
4. Fayllar köçürülmür — `draft-{uuid}/photos/{id}.jpg` qalır, amma draftId artıq heç nə açmır: qaralama yükləməsi dərc
   edən hesaba keçib, təsdiq ATTACHED-i rədd edir, qonaq presign-i açarı özü seçir, PUT yalnız PENDING açara
   (MEDIA-SEC-001/002 düzəldildi, §8).
5. **Bu an qonaq axını işləmir:** yaradılış formasındakı qiymət yoxlaması (`usePriceAssessment.tsx:37-53`,
   2026-10-24 dev-ə birləşdi) qonaq üçün `POST /api/cars/price-assessment` → 401 → səssiz refresh 401 →
   `/login`; qonaq formanı itirir (🐞 MEDIA-X-001; real brauzerdə görüldü, mövcud
   `create-listing-edge-cases.spec.ts` guest testi də indi düşür).

### 3.4 Dərc anında su nişanı

`watermarkApprovedListing` (`MS:560-580`) — təsdiqdə (`CS:372`, `AdminService:163`, `ListingModerationService:248`):
hər hələ damğalanmamış şəkil üçün saxlancdan oxu → `ListingPhotoStandard` (1024×768 çərçivə, ölçü dəyişmir) → diaqonal "Avtoline.az" → JPEG 87 eyni açara;
`system_watermarked=true`, ölçülər yenilənir. Bir şəkil uğursuz olsa `false` qaytarır və dərc **bloklanır**.
Təkrar çağırış damğalanmışları atlayır. Redaktədə dəyişməyən URL-lər `systemWatermarked`-i saxlayır (`CS:827`).

### 3.5 Elan silinməsi və sahibsiz fayllar

- `deleteCar`/`deleteCarAsAdmin`/`purgeListing` → `purgeStoredMedia` (`CS:609-615`) hər `car_media.s3_key`-i
  saxlancdan silir — yalnız elanın öz fayllarını (`MediaUploadRegistry.belongsToListing`: qeyd bu elana bağlıdır;
  qeydiyyatdan əvvəlki elanlar üçün sahibin prefiksi və ya `cars/{id}/`); başqasının faylı silinmir (MEDIA-SEC-004).
- Formadan dərcdən əvvəl çıxarılan şəkil/video (bu ziyarətdə yüklənmiş) → web `discardUpload` → `POST /api/media/discard` →
  fayl və qeyd **dərhal** silinir (mobil `remove` → `/api/mobile/v1/media/discard`, əvvəldən var). Elanın mövcud şəkli
  redaktədə çıxarılanda burada silinmir (server də elandakı faylı rədd edir) — elan saxlananda sətri silinir (`CS:860`),
  faylı istinadsız qalır → təmizləmə işi götürür.
- `OJ` (`OJ:77-119`, cron `app.media.orphan-cleanup-cron`, defolt **açıq**, dry-run **söndürülü** — 2026-10-31-dən; əvvəl söndürülü + dry-run idi, heç nə silinmirdi): `uploads/` (və ya lokal
  qovluq) altında `{userId|draft-uuid}/{photos|videos|documents}/…` formalı, `grace-hours`-dan köhnə və `MRC`-ə görə heç
  bir cədvəldə (car_media, dealers logo/cover/pending_profile, business_applications, verification, brand
  authorization) olmayan obyektləri silir; `media_uploads` qeydi də silinir (`forgetSwept`, statusundan asılı olmayaraq —
  redaktədə elandan çıxarılmış ATTACHED şəkil də); `cars/{id}/…` heç vaxt silinmir.
  **Yalnız bu mühitin öz `media_uploads` qeydi olan obyektlər namizəddir** (2026-11-17): qeydi yoxdursa — başqa
  mühitin (dev və prod eyni bucket-i işlədir) və ya qeydiyyatdan (V110) əvvəlki fayldır — toxunulmur, log-da
  `notRegisteredHere` sayılır. Server verdiyi hər açarı əvvəlcə qeydə alır (presign, qonaq draft, `/media/photos`, URL-dən idxal).
- Mobil qaralama yüklənmiş linki telefonda saxlayır: qaralama açılanda `verifyRestoredUploads` hər linki `HEAD` ilə
  yoxlayır, 404/403 olarsa element `queued` olur və telefondakı nüsxədən yenidən yüklənir (şəbəkə xətası "var" sayılır).

### 3.6 Logo / örtük / sənəd

- Web `FileUpload` (`FU`): `deferUpload` ilə fayllar submit-də `flush()` ilə yüklənir (qonaq OTP-dən sonra);
  örtük əvvəl brauzerdə `validateCoverFile` (≥ 1010×323, ≤ 10 MB, magic bytes, **nisbət 2020:646 ± 5 %**), sonra
  `COVER` presign/confirm (`CIV`: eyni hədlər + nisbət (EXIF fırlanmasına görə göstərilən ölçüdə) + 40 MP + kəsilmiş
  JPEG-in rəddi). Logo `LOGO` (qısa kənar ≥ 120, keyfiyyət yoxlaması yox).
- **Saxlanma standartı** (`DealerImageStandard`, [standart §7](LISTING-PHOTO-STANDARD.md)), confirm-də və `import-url`-də eyni:
  loqo → bütünlüklə 352×352 ağ kvadrata sığdırılır (kəsilmir, böyüdülmür, şəffaflıq ağ fona), JPEG 87, metadata yox;
  örtük → piksellərə toxunulmur, yalnız metadata itkisiz silinir (JPEG APP1/APP13/şərh; PNG tEXt/zTXt/iTXt/eXIf/tIME;
  WebP EXIF/XMP + VP8X bayraqları), ICC və Adobe qalır; EXIF fırlanmalı JPEG düz çevrilib 0.92 ilə yenidən yazılır.
- Başqa növ kimi təsdiqlənmiş yükləmə (tətbiqin `IMAGE` kimi göndərdiyi örtük) `COVER`/`LOGO` kimi istifadə olunanda
  **yenidən** həmin növün qaydası ilə yoxlanır və saxlanır, qeyd yeni növü yazır (`reconfirmAs`); əvvəl təsdiqlənmiş
  qeyd cavabı ilə yoxlamasız keçirdi.
- Link yapışdırma (`FU:220-270`): brauzer `fetch` → `validateFile` → `onUploadFile`; `import-url` **yalnız** brauzer linki
  yükləyə bilmədikdə (CORS). 2026-10-31-dək istənilən yükləmə xətası (dublikat, kiçik ölçü) da `import-url`-ə keçirdi (INV-017).
- Loqo brauzerdə `validateLogoFile` (qısa kənar ≥ 120, ≤ 10 MB, magic bytes, 40 MP) — müraciət, salon profili, admin;
  app `checkDealerImageFile(file, isLogo:)` başlıqdan ölçünü oxuyub eyni rəqəmləri yoxlayır (örtükdə EXIF fırlanması üçün
  hər iki istiqamət qəbul olunur, son söz serverindir).
  `deferUpload`-a baxmır → qonaqda `import-url` 401 → `/login`, forma itir (🐞 MEDIA-WEB-020, real brauzerdə görüldü).
- Backend: müraciətdə yeni örtüklər yenidən `confirmUpload(userId, url, "COVER")` (`BAS:79-84`), salonda da
  (`DSS:427-431`). Yeni logo / sənəd URL-i sahibin öz təsdiqlənmiş LOGO / DOCUMENT yükləməsi olmalıdır
  (`requireOwnConfirmedUpload`; əvvəl istənilən sətir saxlanırdı — MEDIA-SEC-006/007).
- Sənəd oxuma: `BAS:240-243` → `toReadableUrls` → `MS.toReadableUrl` (`MS:1223-1245`) URL-dən açarı çıxarır və
  — indi `toReadableOwnDocumentUrls(..., müraciətçi)`: yalnız `{müraciətçi}/documents/` açarları imzalanır, qalanı
  qaytarılmır (əvvəl istənilən açar — MEDIA-SEC-008, yalnız S3 rejimində).
- Mobil: logo `LOGO`, örtük **`COVER`** kimi yüklənir (2026-10-31-dək `IMAGE` idi — MEDIA-PARITY-004 düzəldildi). Yükləmədən
  əvvəl `checkDealerImageFile`: boş / 10 MB-dan böyük / şəkil olmayan fayl öz kodu ilə dərhal rədd, sorğu getmir; növ fayl
  adından yox, baytlardan (`sniffImageContentType`). Seçici yalnız `imageQuality: 95` (iPhone HEIC → JPEG), kiçiltmə yoxdur.
- **Web və admin də baytlardan (2026-11-15):** əvvəl web/admin növü fayl adından götürürdü (`file.type`): loqo/örtük və
  elan foto/video yoxlaması ad ilə baytlar uyğun gəlməyəndə faylı rədd edirdi («Dəstəklənməyən fayl formatı» — real salon
  örtükləri `.jpg` adlı PNG-dir), presign/PUT isə adın növünü bildirirdi. İndi hər yükləmə yolu eyni qaydadadır:
  `contentTypeFromBytes` (`packages/shared/src/media/sniffMedia.ts`) növü baytlardan verir — presign `contentType`, PUT və
  `POST /media/photos` başlığı ondan; yoxlamalar yalnız baytların tanınan şəkil/video olmasına baxır. Ölçü, piksel,
  keyfiyyət qaydaları dəyişməyib. Testlər: `sniffMedia.test.ts`, `listingMediaRules.test.ts`, `validateDealerImageFile.test.ts`,
  `useMediaUpload.test.ts`, admin `upload.test.ts`.
  Rədd səbəbi göstərilir: `dealerImageErrorMessage` hər media kodu üçün öz mətnini verir (əvvəl ümumi "yenilənmədi").
  Köhnə tətbiq versiyası örtüyü hələ `IMAGE` kimi göndərsə, server salonu saxlayanda onu yenidən `COVER` kimi yoxlayır.
- Sənəd (PDF) yükləməsi **bağlıdır** (2026-10-31, INV-006): heç bir forma (web 2026-08-30-dan, app `documents: const []`)
  sənəd göndərmir, presign və confirm `DOCUMENT`-i `media.unsupported_type` ilə rədd edir. Əvvəl daxil olmuş istənilən
  istifadəçi 3 MB PDF saxlaya bilirdi; ölü web `validateBusinessDocumentFile`/`BUSINESS_DOCUMENT_MEDIA` (10 MB, backend
  ilə uyğunsuz) və app `BusinessDocumentValidator` silindi. Köhnə müraciətlərin sənədləri oxunur (yuxarıdakı imzalı link).

### 3.7 URL-dən idxal

`MS.importFromUrl` (`MS:980`) + `RIF` (2026-10-31-dən; əvvəl hər şey `MS`-də idi):
1. Növ: yalnız `IMAGE` (defolt) / `LOGO` / `COVER`, qalanı **endirmədən əvvəl** `media.unsupported_type` (INV-004).
2. URL: http/https və host (`RIF.parsePublicHttpUrl`), sonra presign ilə **ortaq** istifadəçi limiti — hər cəhd sayılır,
   çünki endirmənin özü xərcdir (INV-002).
3. Endirmə (`RIF.fetch`): ad siyahısı (localhost, `*.localhost`, `.local`, `.internal`, metadata, 10/8, 172.16/12,
   192.168/16, 169.254/16); ad **bir dəfə** httpclient5 `DnsResolver`-də həll olunur, hər ünvan yoxlanır (loopback,
   link-local, site-local, multicast, any-local, `0/8`, CGNAT, IPv6 ULA) və qoşulma **həmin** ünvana gedir — DNS rebinding
   bağlıdır (INV-003). Yönləndirmələr əl ilə, ≤ 4, hər addım eyni yoxlamadan; 10 s bağlantı, 25 s cavab; gövdə 10 MB-da
   kəsilir. Xətanın səbəbi host ilə log-a yazılır (yol/query yox).
4. Tip baytlardan (`MediaMagicBytes`), sonra fayl `{userId}/photos/{uuid}` altında **PENDING** yazılır və yüklənmiş faylın
   **eyni confirm yolundan** keçir: ölçü, tip, kənar, 40 MP, keyfiyyət (IMAGE), örtük nisbəti, saxlama standartı
   (elan şəkli 1024×768 JPEG 87, loqo 352×352, örtük metadata-sız). Rədd olunanda fayl və qeyd silinir. 2026-10-31-dək
   idxal olunan elan şəkli standarta salınmırdı (10 MB orijinal, EXIF/GPS, keyfiyyət yoxlaması yox — INV-007).
Mənbə URL heç vaxt saxlanmır.

### 3.8 Mobil yükləmə

1. Seçim → `ListingMediaAsset` (MIME + ölçü yoxlaması: 10 MB / 200 MB, şəkil üçün MD5 dublikat), şəxsi qovluğa kopya.
   Video: müddət seçimdə oxunur; 5 s-dən qısa və ya 600 s-dən uzun → `badDuration` (göndərilmir); say limiti.
2. Video həmişə əvvəl kəsmə ekranına düşür (web `VideoTrimModal` kimi): seçilən aralıq ≤ 90 s; tam aralıq seçilibsə
   (və ≤ 90 s) orijinal kəsilmədən gedir, əks halda `trimStartSeconds/trimEndSeconds` confirm-ə ötürülür, kəsməni server edir.
3. Qonaq və daxil olmuş eyni: seçimdən dərhal sonra `ALMU.upload` (2026-11-02-dən; əvvəl qonaqda 550 ms simulyasiya,
   yükləmə OTP-dən sonra idi). Qonaqda `ALMU` bir dəfə `POST /api/mobile/v1/media/draft` edir və `draftId`-ni hər sorğuya qoyur.
   **şəkil:** bir `POST /api/mobile/v1/media/photos` (qonaqda `?draftId=`; gövdə = fayl axını, `Content-Type`,
   `Content-Length`, 2 dəq göndərmə limiti) → `{publicUrl,width,height}`; telefonda ölçü kiçiltməsi yoxdur (seçicidə yalnız
   `imageQuality: 85` qalır ki, iPhone HEIC əvəzinə JPEG versin). **video:** presign (`uploadKey = sha256(localId)`, təkrarda
   eyni açar) → `PUT` → confirm (+ trim) → `{publicUrl,width,height}`; istənilən xətada `discard` (ən yaxşı cəhd), xəta qalır.
4. Göndərmədə qonaq OTP keçir → `uploadPending()` (yalnız uğursuz/gözləyən elementlər) → `readyForSubmit`; qonaq
   draft-ı dərcdə istifadəçiyə keçir (§3.3).
5. Uğursuz element qırmızı çərçivə + ikon; serverin səbəbi (kod + `params`) elementdə saxlanır (`ListingMediaFailure`) və media
   bölməsində qırmızı mətn kimi göstərilir — hər fərqli səbəb bir dəfə, web-in sözləri ilə (`listingMediaFailureText`, az/en/ru).
   2026-11-02-dən; əvvəl səbəb itirdi (MEDIA-MOB-020).

## 4. Məlumat və vəziyyət modeli

**`car_media`** (`CarMedia.java`; V1 + `V58__car_media_dimensions.sql` + `V70__car_media_system_watermark_provenance.sql`):
`id`, `url` (tam ictimai URL), `s3_key` (`extractS3Key(url)`), `media_type` IMAGE|VIDEO, `is_primary`, `display_order`,
`file_size_bytes`, `content_type` (presign axınında boş), `width`, `height`, `system_watermarked` (default false),
`car_id` FK → cars ON DELETE CASCADE, `created_at`.

**`media_uploads`** (`MediaUpload.java`, `V110__media_uploads.sql`, 2026-10-26): hər yüklənmiş obyektin qeydi —
`storage_key` (unikal, `uploads/`-suz), `owner_user_id` və ya `draft_id`, `media_type`, `status` PENDING → CONFIRMED →
ATTACHED, `car_id`, `width`/`height`, vaxtlar. Presign PENDING yazır, confirm CONFIRMED edir (rədd olunanda sətir silinir),
elana bağlama ATTACHED edir; URL-dən idxal birbaşa CONFIRMED. FK yoxdur (id-lər təkrar istifadə olunmur; yetim sətir zərərsizdir).
Qaydalar: `MediaUploadRegistry` (§8).

Digər URL saxlayan sütunlar (`MRC:45-64`): `dealers.logo_url/cover_photo_url/cover_photo_urls/pending_profile`,
`business_applications.logo_url/cover_photo_urls/documents`, `dealer_verification_requests.documents`,
`dealer_brand_authorizations.documents`.

**Saxlanc açarları:** `uploads/{userId}/{photos|videos|documents}/{id}{ext}`, `uploads/draft-{uuid}/…`,
köhnə `cars/{carId}/{uuid}{ext}`. Lokal rejimdə `uploads/` prefiksi yoxdur (`{storage-path}/{açar}`).
`{id}` = `uploadKey` (32–64 `[A-Za-z0-9_-]`) və ya təsadüfi UUID. Normallaşdırılmış şəkil `.png`/`.webp` açarında da JPEG-dir.

**Limit sayğacları** (`RateLimitStore`: yaddaş və ya Redis): `rl:media-presign-user:{userId}`, `rl:media-draft-ip:{ip}`.

**Web:** `uploadedImageDimensions` modul keşi (URL → ölçü, səhifə ömrü); draftId `CLV`-də ref-də (səhifə ömrü, yenidən
yükləmədə yeni draft). **Mobil:** media faylları sahib/elan qovluğunda, layihə qaralaması `SecureListingDraftStore`-da.

## 5. Qaydalar və limitlər (konfiqurasiya)

| Xassə | Env | Defolt | Təsir |
|---|---|---|---|
| `app.aws.enabled` | `AWS_ENABLED` | false (prod: true) | S3 presign vs lokal PUT (`LMC` yalnız false-da) |
| `app.aws.region` / `app.aws.s3.bucket-name` | `AWS_REGION` / `AWS_S3_BUCKET` | eu-central-1 / cars-media-dev | açar və URL |
| `app.aws.access-key` / `secret-key` | `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | boş | |
| `app.media.cdn-base-url` | `MEDIA_CDN_BASE_URL` | boş | ictimai URL CDN ilə; köhnə S3 URL-ləri də tanınır |
| `app.media.local.storage-path` | `MEDIA_LOCAL_PATH` | `./data/uploads` | lokal saxlanc (stend: `.e2e-stack/uploads`) |
| `app.media.local.public-url` | `MEDIA_LOCAL_PUBLIC_URL` | `http://localhost:8080/media/files` | lokal ictimai URL və "bizim URL" yoxlaması |
| `app.backend.public-url` | `BACKEND_PUBLIC_URL` | `http://localhost:8080` | lokal `uploadUrl` |
| `app.media.video-compress-enabled` | `MEDIA_VIDEO_COMPRESS_ENABLED` | true | false-da trim tələb olunan video **həmişə** `trim_failed` |
| `app.media.ffmpeg-path` | `MEDIA_FFMPEG_PATH` | `ffmpeg` | |
| `app.media.presign.user-max` / `user-window-minutes` | `MEDIA_PRESIGN_USER_MAX` / `…_WINDOW_MINUTES` | 30 / 60 | istifadəçi başına presign |
| `app.media.draft.ip-max` / `ip-window-minutes` | `MEDIA_DRAFT_IP_MAX` / `…_WINDOW_MINUTES` | 60 / 60 | IP başına draft + qonaq presign (ortaq); stenddə hamı bir IP-dir |
| `app.media.orphan-cleanup-enabled` | `MEDIA_ORPHAN_CLEANUP_ENABLED` | **true** (2026-10-31-dən; əvvəl false) | təmizləmə işi |
| `app.media.orphan-cleanup-dry-run` | `MEDIA_ORPHAN_CLEANUP_DRY_RUN` | **false** (əvvəl true) | `true` → yalnız log |
| `app.media.orphan-cleanup-grace-hours` | `MEDIA_ORPHAN_CLEANUP_GRACE_HOURS` | 48 | |
| `app.media.orphan-cleanup-cron` | `MEDIA_ORPHAN_CLEANUP_CRON` | `0 0 4 * * *` | |
| `spring.servlet.multipart.max-file-size` / `max-request-size` | — | 25MB / 30MB | multipart endpoint-i qalmayıb (2026-10-31) — heç bir media yolu istifadə etmir |
| Elan qaydaları (`LML`, web `LISTING_MEDIA`) | kod | 3–25 şəkil, 1 video; 10 MB / 200 MB; 640…10 000 px; ≤ 40 MP (yalnız backend); video 5…90 s, kəsmə ilə 600 s-ə qədər; jpeg/png/webp, mp4/mov | **dəyişməz (owner)** |
| Logo / örtük | kod (`DealerImageStandard`, `CIV`) | logo qısa kənar ≥ 120 → saxlanır 352×352 JPEG 87; örtük ≥ 1010×323, ≤ 10 000, ≤ 40 MP, nisbət 2020:646 ± 5 % → saxlanır olduğu kimi, metadata-sız | [standart §7](LISTING-PHOTO-STANDARD.md) |
| Sənəd | kod | **yükləmə bağlıdır** (2026-10-31, INV-006); əvvəl yalnız PDF, 3 MB | köhnə sənədlər yalnız oxunur |
| Normallaşdırma / su nişanı | kod (`ListingPhotoStandard`) | 1024×768 çərçivə, nisbət saxlanır, JPEG 87 sabit, EXIF yox | [LISTING-PHOTO-STANDARD.md](LISTING-PHOTO-STANDARD.md); dəyişmək yalnız sahibin qərarı ilə |
| Presign ömrü / oxuma linki | kod | PUT 15 dəq, GET 30 dəq | |
| Web PUT təkrarı | kod | 500 ms, 1500 ms | |
| Mobil Dio | kod | connect 15 s, send/receive 30 s | böyük videoda send timeout riski — yoxlanmayıb |

### 5.1 Elan şəkli, örtük, logo — yan-yana (bir baxışda)

Üç növün qaydası **ayrıdır**; eyni olan yalnız təhlükəsizlik hədləridir (ölçü, kənar, piksel, tip).

| | Elan şəkli (`IMAGE`) | Örtük (`COVER`) | Logo (`LOGO`) |
|---|---|---|---|
| Minimum | qısa kənar ≥ 640 px | ≥ 1010 × 323 px | qısa kənar ≥ 120 px |
| Nisbət | sərbəst | 2020:646 ± 5 % (EXIF fırlanmasına görə göstərilən ölçüdə) | sərbəst |
| Maksimum (hamısında eyni) | ≤ 10 MB, kənar ≤ 10 000 px, ≤ 40 MP | eyni | eyni |
| Tip (baytlardan, addan yox) | jpeg / png / webp | eyni | eyni |
| Keyfiyyət yoxlaması (bulanıq / çərçivə / ekran şəkli) | var | yox | yox |
| Saxlanan nüsxə | 1024×768 çərçivəyə kiçildilir, JPEG 87, EXIF yox (`ListingPhotoStandard`) | piksellərə toxunulmur, yalnız metadata silinir (`DealerImageStandard.cleanCover`) | 352×352 ağ kvadrata sığdırılır, JPEG 87 (`DealerImageStandard.encodeLogo`) |
| Say | 3–25 şəkil + 1 video | 1 | 1 |
| Önizləmə | yalnız serverin saxladığı nüsxə (yerli fayl göstərilmir) | forma göndərilənə qədər brauzerdəki yerli fayl (`deferUpload`) | eyni |
| Server qaydası | `MS.assertImageDimensions` + `assertImageQuality` | `CoverImageValidator` | `MS.assertImageDimensions` (≥ 120) |

**Rəqəmlərin yeri — mənbə serverdir.** Klient faylı göndərmədən yoxladığı üçün rəqəmlər üç yerdə yazılıb:
server (`ListingMediaLimits`, `CoverImageValidator`, `DealerImageStandard`), web/admin
(`packages/shared/src/media/constants.ts` — `LISTING_MEDIA`, `validateDealerImageFile.ts` — `COVER_MEDIA` / `LOGO_MEDIA`;
sayt və admin bu bir faylı işlədir) və app (`listing_media_asset.dart`, `core/media/dealer_image_file.dart`).
`MediaLimitsParityTest` (backend) üç nüsxəni tutuşdurur: biri dəyişib digəri unudularsa, test düşür (MEDIA-RULE-015).
App elan şəklinin piksel hədlərini (640 / 10 000 / 40 MP) özü yoxlamır — son söz serverindir.

## 6. Xətalar

Cavab `{status, code, params?, timestamp}`; ölçü xətalarında `params` (məs. `width,height,min,max`). Web mətni:
`resolveMediaUploadErrorMessage` (`UMU:119-131`) → şəbəkə/saxlanc → `getApiErrorMessage` (`ERROR_I18N_KEYS[code] ?? error.<code>`),
tapılmasa fallback "Yükləmə uğursuz oldu. Yenidən cəhd edin.". Mobil: elan mediasında `listingMediaFailureText` — eyni kodlara web-in mətnləri (2026-11-02-dən; əvvəl yalnız qırmızı plitə, MEDIA-MOB-020);
logo/örtükdə `FailureMapper`.

| `ErrorCode` (kod) | HTTP | Nə vaxt | Web-də (az) | Mobildə |
|---|---|---|---|---|
| `MEDIA_DRAFT_REQUIRED` (`media.draft_required`) | 400 | anonim presign/confirm draftId-siz | **generic "Yükləmə uğursuz oldu"** (mətn yoxdur, 🐞 MEDIA-I18N-004) | — |
| `MEDIA_DRAFT_RATE_LIMIT` | 429 | IP limiti | **generic** (🐞 MEDIA-I18N-004) | — |
| `MEDIA_PRESIGN_RATE_LIMIT` | 429 | istifadəçi limiti | mətn var | qırmızı plitə |
| `MEDIA_UNSUPPORTED_TYPE` | 400 | MIME/magic bytes/ölçü 0 | "Dəstəklənməyən fayl formatı" | qırmızı plitə |
| `MEDIA_IMAGE_TOO_LARGE` / `MEDIA_VIDEO_TOO_LARGE` | 400 | 10 MB / 200 MB | "Şəkil çox böyükdür (maks. 10 MB)" / "Video … 200 MB" | qırmızı plitə |
| `MEDIA_DOCUMENT_TOO_LARGE` | — | artıq atılmır (sənəd yükləməsi bağlıdır, INV-006); kod və tərcümə köhnə klientlər üçün qalır | "Sənəd çox böyükdür (maks. 10 MB)" | — |
| `MEDIA_IMAGE_DIMENSIONS` | 400 | kənar/piksel | "Şəklin ölçüsü {w}×{h}px — tələb olunan aralıq …" | qırmızı plitə |
| `MEDIA_COVER_DIMENSIONS` | 400 | örtük | mətn var | `FailureMapper` |
| `MEDIA_IMAGE_BLURRY` / `_FRAMED` / `_SCREENSHOT` | 400 | keyfiyyət | öz mətnləri | qırmızı plitə |
| `MEDIA_VIDEO_DURATION` | 400 | < 5 s və ya > 600 s | "Video 5–90 saniyə arasında olmalıdır" | qırmızı plitə |
| `MEDIA_VIDEO_TRIM_REQUIRED` / `_INVALID` / `_FAILED` | 400 | 3.2 | **generic** (🐞 MEDIA-I18N-004); trim modalında "yenidən cəhd" | qırmızı plitə (trim UI yoxdur) |
| `MEDIA_DECODE_FAILED` / `MEDIA_PROBE_FAILED` / `MEDIA_STORAGE_READ_FAILED` | 400 | zədəli fayl / probe / saxlanc oxunmadı | öz mətnləri | qırmızı plitə |
| `MEDIA_NOT_FOUND` | 404 | confirm, amma obyekt yoxdur | "Media tapılmadı" | qırmızı plitə |
| `MEDIA_NOT_AUTHORIZED` | 403 | başqasının qovluğu/draftı; köhnə delete | "Media əməliyyatına icazə yoxdur" | — |
| `MEDIA_PATH_FORBIDDEN` | 403 | lokal PUT başqa prefiksə | mətn var | — |
| `MEDIA_PATH_INVALID` | 400 | açar forması / `..` | mətn var | — |
| `MEDIA_URL_INVALID` | 400 | bizim saxlanc deyil / idxalda səhv URL | "Keçərsiz şəkil linki" | — |
| `MEDIA_URL_FETCH_FAILED` / `MEDIA_URL_FORBIDDEN_HOST` | 400 | idxal | mətnlər var | — |
| `VALIDATION_FAILED` | 400 | DTO (`@NotBlank`, `@Pattern`, `@Positive`, `uploadKey` 32–64) | fallback | — |
| `VALIDATION_REQUIRED` | 400 | lokal PUT boş gövdə | fallback | — |
| `AUTH_FORBIDDEN` | 403 | CSRF yoxdur | klient tokeni yeniləyib bir dəfə təkrarlayır | — |
| `AUTH_UNAUTHORIZED` | 401 | `import-url` qonaq, mobil Bearer-siz | **`/login`-ə yönləndirmə** (🐞 MEDIA-WEB-020) | — |
| (cavab yoxdur) | — | PUT şəbəkə | "…internet bağlantısı" (`listing.media.uploadFailedNetwork`) | qırmızı plitə |

## 7. Web ↔ mobil uyğunluğu

| Funksiya | Web | Mobil | Fərq / səbəb |
|---|---|---|---|
| Qonaq yükləməsi | real, `draft-{uuid}` | real, `draft-{uuid}`, seçimdə (2026-11-02-dən) | eyni |
| Video kəsmə | modal, 600 s-ə qədər | kəsmə ekranı, 600 s-ə qədər (2026-11-02-dən) | eyni qaydalar; web 2 dəfə PUT təkrarı edir |
| Brauzer/klient yoxlaması | magic bytes, ölçü, keyfiyyət, dublikat | MIME + ölçü + dublikat (MD5); ölçü/keyfiyyət yalnız serverdə | |
| 40 MP limiti | brauzerdə dərhal (`validateListingImageFile`, ölçü yoxlamasından sonra) | yoxdur | server həmişə yoxlayır |
| Geniş (16:9) şəkil | qəbul — orijinal serverə gedir | qəbul — orijinal serverə gedir (əvvəl seçici 1024 px-ə kiçildib 1024×576 edirdi → rədd) | — |
| Şəkil yükləmə yolu | `POST /api/media/photos` (tək sorğu) | `POST /api/mobile/v1/media/photos` (tək sorğu) | eyni server kodu |
| Təkrar cəhd | şəkil: yox (xəta göstərilir, istifadəçi yenidən seçir); video: PUT 2 dəfə | şəkil: yeni açar; video: eyni `uploadKey` | |
| Formadan çıxarılan yükləmə | `POST /api/media/discard` (dərhal) | `discard` (dərhal) | eyni |
| Köhnəlmiş qaralama linki | — (web qaralama saxlamır) | açılanda `HEAD` yoxlaması, silinibsə yenidən yüklənir | |
| Xəta səbəbi | göstərilir (5 kod istisna) | göstərilir (2026-11-02-dən); `video_trim_*` → kəsmə xətası mətni, `draft_rate_limit` → limit mətni, `draft_required` → ümumi mətn | mobil web-in mətnsiz 3 kodunu da göstərir (MEDIA-I18N-004 web-də açıq) |
| Örtük qaydası | `COVER` | `COVER` (2026-10-31-dən) | eyni |
| Logo | `LOGO` | `LOGO` | |
| Link ilə idxal | var (FileUpload) | yoxdur | |
| Auth | cookie + CSRF | Bearer, CSRF yox | |
| az/en/ru | ✅ (`mediaI18n.test.ts`) | ARB (yoxlanmayıb, ❌) | |

## 8. Təhlükəsizlik

| Təhdid | Müdafiə (kod) | Test |
|---|---|---|
| Saxta `Content-Type` | confirm-də magic bytes (`MS:1442-1445`), lokal PUT-da da (`LMC:68`) | MEDIA-CONFIRM-007 🧪 |
| Ölçü yalanı | S3 imzasında `Content-Length`; confirm-də HEAD + məhdud yükləmə (`MS:1388-1406,1618-1636`); lokalda gövdə kəsilir | MEDIA-LOCAL-004 🧪, MEDIA-CONFIRM-010 |
| Dekompressiya bombası | 40 MP + kənar limiti decode-dan əvvəl | MEDIA-RULE-006 |
| Başqasının yüklənməsini təsdiq/silmə (müəllif kimi) | prefiks yoxlaması (`MS:1288,1307`) | MEDIA-CONFIRM-004/006 🧪 |
| Yol keçidi (`..`) | `MS:1285`, `LMC:54` | MEDIA-CONFIRM-003 |
| CSRF | permitAll olsa da CSRF tələb olunur | MEDIA-DRAFT-002, MEDIA-PRESIGN-003, MEDIA-LOCAL-001 |
| Qonaq spam | IP limiti (mint + presign ortaq) | MEDIA-DRAFT-003 🧪 |
| Saxlanc doldurma | istifadəçi limiti + təmizləmə işi | MEDIA-PRESIGN-008 🧪, MEDIA-ORPHAN-* |
| SSRF (`import-url`) | `RIF`: ad siyahısı; ünvan **bir dəfə** httpclient5 `DnsResolver`-də həll olunur və yoxlanır, qoşulma həmin ünvana (DNS rebinding bağlı, 2026-10-31); əl ilə yönləndirmə; ölçü | MEDIA-IMPORT-002 🧪, MEDIA-IMPORT-005, `RemoteImageFetcherTest` |
| Sərbəst növ / qonaq növləri | `import-url` yalnız IMAGE/LOGO/COVER; qonaq yalnız IMAGE/VIDEO (presign + confirm) | MEDIA-INV-004/005 🧪 |
| Dərc olunmuş qonaq şəklinin silinməsi | `media_uploads` qeydiyyatı (V110, `MediaUploadRegistry`): təsdiq yalnız sahibin PENDING/CONFIRMED yükləməsinə; ATTACHED (elanda) heç vaxt; dərc edəndə qaralama yükləməsi hesaba keçir, URL-dəki draftId daha heç nə açmır | MEDIA-SEC-001 🧪, MEDIA-REG-003/004 |
| Dərc olunmuş qonaq şəklinin dəyişdirilməsi | qonaq presign-ində açarı həmişə server təyin edir (`uploadKey` nəzərə alınmır); lokal PUT yalnız presign olunmuş PENDING açara; S3-də yalnız yeni açara presign | MEDIA-SEC-002 🧪, MEDIA-REG-002 |
| Moderasiyadan keçmiş, damğalı şəklin dəyişdirilməsi (sahib) | `uploadKey` yalnız öz PENDING (tamamlanmamış) yükləməsinin təkrarı üçün; təsdiqlənmiş və ya elandakı açar üçün yeni təsadüfi açar verilir, qeydiyyat da onu yenidən PENDING etmir | MEDIA-SEC-003 🧪, MEDIA-REG-001 |
| Başqasının fayllarını elana qoşmaq / sildirmək | elana yalnız elan sahibinin və ya saxlayan istifadəçinin (admin) təsdiqlənmiş yükləməsi, yalnız bir elana; silmədə yalnız elanın öz faylları | MEDIA-SEC-004 🧪, MEDIA-REG-005/006 |
| Təsdiqlənməmiş faylın qoşulması | qoşmada CONFIRMED tələb olunur | MEDIA-SEC-005 🧪 |
| Logo/sənəd URL-i | yeni dəyər sahibin öz təsdiqlənmiş LOGO / DOCUMENT yükləməsi olmalıdır (`BAS`, `DSS`) | MEDIA-SEC-006/007 🧪, MEDIA-REG-007 |
| İxtiyari açar üçün imzalı oxuma linki | yalnız `toReadableOwnDocumentUrl(url, sahib)` — `{sahib}/documents/` açarı; imzasız `toReadableUrl` artıq private | MEDIA-SEC-008 🧪 |
| Oxşar adlı kənar bucket | yalnız kanonik host və CDN; `contains` şərti silindi | MEDIA-SEC-009 🧪 |

**Açıq risklər:** prod-da S3 bucket/CloudFront siyasəti (ictimai oxuma, CORS) koddan görünmür — **yoxlanmayıb**;
prod mühitində `MEDIA_ORPHAN_CLEANUP_*` dəyişənləri ilə defolt (açıq, real silmə) üstələnib-üstələnmədiyi — yoxlanmayıb.

## 9. Məlum boşluqlar və qərarlar

**Qərarlar (owner):** elan media qaydaları dəyişməzdir; qonaq və daxil olmuş eyni mexanizm (`c443d606`); trim modalı
həmişə açılır; S3 açar sahibliyi "struktur" sayılırdı (agent təsvirində "qəbul edilmiş güzəşt") — **MEDIA-SEC-001/002/004
bu güzəştin real zərərini göstərir, owner qərarı yenilənməlidir.**

**Açıq (🐞 — CASES.md, FLOW-HEALTH.md).** MEDIA-SEC-001…009 2026-10-26-da düzəldildi (§8, §10):

| ID | Problem | Yer | Bir sətirlik təklif |
|---|---|---|---|
| MEDIA-X-001 | qonaq qiymət yazan kimi `/login`-ə atılır (media axını qırılır) | `usePriceAssessment.tsx:38`, `SC` (qayda yoxdur) — **listing-agent / auth-agent** | `POST /api/cars/price-assessment`-i permitAll et və ya çağırışı `skipAuthRedirect` ilə et |
| MEDIA-WEB-020 | qonaq logo linki yapışdıranda `/login`-ə atılır | `FU:217-255` | `deferUpload`-da linki pending kimi saxla, `flush()`-da yüklə |
| MEDIA-WEB-012 | PUT 4xx də təkrarlanır | `UMU:79-101` | 4xx-i `catch`-dan kənarda at (və ya `catch`-da `MediaPutError(server,<500)`-ü yenidən at) |
| MEDIA-I18N-004 | 5 media kodunun mətni yoxdur | `errorMessages.ts`, `mapApiError.ts` | az/en/ru `error.media.video_trim_*`, `draft_required`, `draft_rate_limit` əlavə et |
| MEDIA-I18N-005 | sənəd limiti mətndə 10 MB, kodda 3 MB | `errorMessages.ts` | mətni 3 MB et |
| ~~MEDIA-MOB-020~~ | düzəldildi 2026-11-02 (fix/mobile-upload-failure-reason) | — | — |
| ~~MEDIA-PARITY-004~~ | düzəldildi 2026-10-31 (fix/mobile-cover-as-cover) | — | — |
| ~~MEDIA-ADMIN-001~~ | düzəldildi 2026-10-31 (`AdminMediaError`) | — | — |
| ~~MEDIA-ADMIN-002~~ | düzəldildi 2026-10-31 — köhnə endpoint silindi | — | — |
| INV-011 | açıq qalan yeganə: kataloq şəkilləri (təxirə salınıb). INV-014 (app xəta səbəbi) və INV-016 (app video kəsmə) 2026-11-02 bağlandı, INV-006 (sənəd) bağlandı, qalan INV-001…020 düzəldildi | [`UPLOAD-INVENTORY.md` §4](UPLOAD-INVENTORY.md) | oradakı təkliflər |

**Zəif yerlər (qərar lazımdır):** `MediaDraftRateLimiter` javadoc-u confirm-in də sayıldığını deyir, sayılmır; xəta mesajı
şəkil slotlarından ~450 px aşağıda (video blokundan sonra) çıxır — 1280-də ekrandan kənarda qala bilər (MEDIA-VIS-010);
yükləmə gedərkən bucaq siyahısı artıq "1/3" göstərir; `PhotoUploadSlots`-da klaviatura ilə sıra dəyişmə yoxdur (yalnız
"Əsas şəkil et"); `FileUpload` link sahəsinin label-i yoxdur (yalnız placeholder); stend public
tətbiqi WebSocket-i `ws://localhost:8080`-ə (real dev portu) açır (e2e infrastruktur, media yox).

**Yoxlanmayıb:** prod S3/CloudFront siyasətləri və CORS; Redis limit store; real S3-də presign PUT-un brauzerdən işləməsi
(stend lokal saxlancdadır); ffmpeg-in prod konteynerdə mövcudluğu; mobil ekranların real cihazda görünüşü (tap avtomatlaşdırması
yoxdur — yalnız widget testləri); mobil ARB media açarlarının az/en/ru pariteti; 200 MB videonun mobil Dio timeout-larına sığması.

**Ən yaxşı təcrübə yoxlaması (2026-10-25):** birbaşa presigned PUT + server tərəfində confirm AWS-in tövsiyə etdiyi modeldir —
dəyişməyə ehtiyac yoxdur. Üzərinə yazmanın qarşısı üçün S3 **conditional writes** (`If-None-Match: *`, 2024-08-dən) presigned
URL-lə işləyir (başlıq imzaya daxil edilməlidir, SigV4) və bucket siyasəti ilə məcburi edilə bilər
([AWS: conditional writes](https://docs.aws.amazon.com/AmazonS3/latest/userguide/conditional-writes.md),
[enforce](https://docs.aws.amazon.com/AmazonS3/latest/userguide/conditional-writes-enforce.html),
[elan](https://aws.amazon.com/about-aws/whats-new/2024/08/amazon-s3-conditional-writes)) — MEDIA-SEC-002/003 üçün ən ucuz
müdafiə. Lokal `LMC` üçün ekvivalent: `Files.write(..., CREATE_NEW)`.

## 10. Dəyişiklik tarixçəsi

| Tarix | Əvvəl → indi | Commit |
|---|---|---|
| 2026-11-25 | Web yükləmə kodu saytda idi (`apps/public/src/shared/hooks/useMediaUpload.ts`, `…/components/create-listing/Step3Media.tsx`) → `@cars/listing-form` paketinə köçdü (`src/api/mediaApi.ts`, `src/media/useMediaUpload.ts`, `src/create-listing/Step3Media.tsx`), admin də eyni kodu işlədəcək. **Davranış dəyişməyib:** sorğular, retry, CSRF, timeout, ölçü keşi eynidir (mexaniki diff ilə yoxlanıb); `S3M`/`UMU` sətir istinadları yeni fayllara uyğunlaşdırıldı. Foto standartı dəyişməyib | feat/shared-listing-form |
| 2026-11-22 | **Skrinşot yoxlaması (ekran pikselləri).** Kənardan 8 %-lik sabit zolağa baxılırdı; telefon skrinşotunda status bar (saat, batareya) həmin zolağın içində olduğu üçün zolaq "tək rəngli" sayılmırdı → real Chromium-da çəkilmiş 84 həqiqi skrinşotdan 67-si keçirdi (telefonda qara/ağ fonlu baxış 40/40, sosial şəbəkə postu 20/20, saytımızın elan səhifəsi 4/4). İndi əlavə qayda: kənardan kənara tək rəngli piksel sətirləri/hündürlük + sütunları/en (kanal üzrə fərq ≤ 6, şəkil ən çox 2048 px-ə qədər **hamarlaşdırmadan** seçilir — kamera səs-küyü qalsın) ≥ **0.33** → skrinşot (`SCREEN_LINE_SHARE`, web `imageQuality.ts` ilə eyni). Ölçmə: 798 real elan fotosu ≤ 0.25, gecə ekspozisiyasına qaraldılmış nüsxələri ≤ 0.28; skrinşotlar ≥ 0.36 (PNG və WhatsApp kimi JPEG q70, 1600 px). **Əvvəl → indi:** skrinşot rədd 17/84 → 80/84 (JPEG nüsxələrdə də 80/84); real foto rədd 8/798 → 8/798 (16-11 divar düzəlişindən sonra; ondan əvvəl 19/798) (7 ağ çərçivəli kollaj + 1 video skrinşotu, əvvəlki kimi), qaraldılmış 1 → 1, 1.4× işıqlandırılmış 18 → 18; yalnız 1.9× həddən artıq işıqlandırılmış (səması tamamilə ağ) nüsxələrdə 41 → 46. Web və backend 5 dəstin hər faylında eyni qərar verir. **Tutulmayan:** saytın (ağ fonlu səhifə) skrinşotu — ağ səthləri piksel-piksel ağ studiya / həddən artıq işıqlı fotoya bənzəyir; "tək rəngli blok" qaydası sınandı və işıqlı fotolarda 66/798 səhv rədd verdiyi üçün götürülmədi. Ölçü, keyfiyyət, foto standartı dəyişməyib | feat/screenshot-pixel-check |
| 2026-11-16 | Skrinşot yoxlaması (`looksLikeScreenshot`, web `imageQuality.ts` + server `MediaImageQualityProbe`) yalnız kənar zolağın dispersiyasına (< 120) baxırdı — studiyada çəkilmiş real salon fotolarında kənarlardakı ağ divar, ağ tavan və döşəmə "ekran zolağı" sayılırdı (Salam Avto-nun hər elanında 6 fotodan 2-si «Skrinşot və ekran şəkilləri qəbul edilmir» ilə düşürdü) → əlavə şərt: zolağın piksellərinin ≥ 85 %-i medianın ±4 daxilində olmalıdır (ekran zolağı tək rəngdir). Ölçülüb: 393 real fotoda divarlar 0.43–0.67, həqiqi video skrinşotunun zolaqları 0.89–1.00. Qayda yalnız sərtləşib — əvvəl keçən heç bir foto indi rədd olunmur; ölçü, keyfiyyət, foto standartı dəyişməyib | fix/dealer-audit-followups |
| 2026-11-02 | App-da elan şəkli/videosu rədd olunanda plitə yalnız qırmızı olurdu, səbəb (`media.image_blurry`, ölçü və s.) `ListingMediaController.upload`-da itirdi → kod və `params` elementdə saxlanır, media bölməsində web-in mətni göstərilir (az/en/ru; şəkil ölçüsündə real ölçü və aralıq; şəbəkə kəsilməsi öz mətni; tanınmayan kod ümumi mətn); yenidən cəhd səbəbi silir, ləğvdə səbəb yoxdur (MEDIA-MOB-020, INV-014) | fix/mobile-upload-failure-reason |
| 2026-10-24 | Yaradılış formasında qiymət yoxlaması yox idi → var; qonaq üçün 401 → `/login` (media axınını qırır, MEDIA-X-001) | `a1b97590` (listing-agent) |
| 2026-10-12 | Qonaq yükləmələri təxirə salınırdı → `draft-{uuid}` ilə dərhal real; video kəsmə | `c443d606` |
| 2026-10-25 | Media üçün yalnız köhnəlmiş `docs/MEDIA.md` var idi → bu FLOW.md + CASES.md; **kodda davranış dəyişikliyi yoxdur**; yeni testlər, 🐞 qeydləri | bu budaq |
| 2026-10-26 | Server yükləməni yalnız URL ilə tanıyırdı — qonaq şəklini yad şəxs silə/dəyişə, sahib damğalı şəkli dəyişə, başqasının və ya təsdiqlənməmiş faylı elana qoşmaq, logo/sənəd kimi istənilən URL yazmaq, istənilən açara imzalı link almaq, oxşar bucket host-u keçirmək olurdu (MEDIA-SEC-001…009) → `media_uploads` qeydiyyatı (V110): presign PENDING, confirm CONFIRMED, elana bağlama ATTACHED; hər addımda sahib və vəziyyət yoxlanır. Köhnə dərc olunmuş qonaq şəkilləri də qorunur (qeydi yoxdur → təsdiq 404, yeni yükləmə yalnız yeni açara) — məlumat köçürməsi lazım deyil. Qonaq fayllarının dərcdə köçürülməsi planlaşdırılmışdı, lazım olmadı (yuxarıdakı qatlar kifayətdir). S3 `If-None-Match` əlavə edilmədi: təsdiqlənmiş/elandakı açara heç vaxt presign verilmir, köhnə 15 dəq-lik link moderasiyaya qədər bitir. | fix/media-security |
| 2026-10-26 | Web 16:9 telefon şəklini (1920×1080) 1024×576-ya kiçildib "çox kiçik" deyə rədd edirdi (server də kiçildilmiş faylı yoxlayır) → kiçiltmə qısa kənarı 640-da saxlayır (1138×640); 40 MP limiti orijinalda, kiçiltmədən əvvəl yoxlanır (əvvəl 45 MP şəkil təsadüfən, "çox kiçik" kimi rədd olunurdu). Qaydalar (640 px, 10 000 px, 40 MP, 10 MB, keyfiyyət) dəyişməyib (MEDIA-WEB-030) | fix/photo-16x9 |
| 2026-10-30 | Elan şəkli brauzerdə (və mobil seçicidə) 1024 px-ə kiçildilir, sonra presign → PUT → confirm ilə gedirdi: iki yerdə emal, 3 sorğu, önizləmə lokal fayl idi; 16:9 xətası (MEDIA-WEB-030) buradan çıxırdı, mobil seçici də 16:9-u 1024×576 edib rədd etdirirdi → **xam fayl tək `POST /api/media/photos` (mobil `/api/mobile/v1/media/photos`)**: server saxlayır, yoxlayır, normallaşdırır, cavabda saxlanan nüsxə; plitə cavaba qədər yalnız "Yüklənir…" göstərir. `resizeImage.ts` silindi. 10 MB-dan böyük foto artıq kiçildilmir — dərhal rədd. Qaydalar (640 px, 10 000 px, 40 MP, 10 MB, keyfiyyət, 1024/250 KB nüsxə) dəyişməyib; video/logo/örtük/sənəd presign ilə qalır, köhnə mobil versiyalar üçün foto presign-i də işləyir | feature/server-side-photo-upload |
| 2026-10-30 | Saxlanan elan şəkli: uzun tərəf 1024 px, JPEG 0.76→0.60 pilləli, ≤ 250 KB (lazım olsa ölçü də kiçilirdi) — ölçülməmiş təxmin idi (portret 768×1024, keyfiyyət dəyişkən) → **1024×768 çərçivə, nisbət saxlanır, böyütmə yox, JPEG 87 sabit, EXIF yox** — bazarın aparıcı elan saytında ölçülüb (30+ şəkil: 1024×768, 16:9 1024×576, portret 576×768, q≈87, orta 153 KB). Qalereya 660 / kart 460×343 versiyaları və diler loqosu növbəti mərhələdir. Tək mənbə `ListingPhotoStandard`, `ListingPhotoStandardTest` sabitləyir, `listing-photo-standard` agenti qoruyur; sənəd [LISTING-PHOTO-STANDARD.md](LISTING-PHOTO-STANDARD.md). Yükləmə qaydaları (640/10 000/40 MP/10 MB) dəyişməyib; köhnə şəkillər yenidən emal edilməyib | feature/server-side-photo-upload |
| 2026-10-31 | Web: 40 MP yoxlaması (`checkOriginalListingImagePixels`) 10 MB yoxlamasından **əvvəl** şəkli tam açırdı — 60 MB / 100 MP seçim zəif telefonda səhifəni dondura bilərdi, şəkil də iki dəfə açılırdı → 40 MP `validateListingImageFile`-ın içinə köçdü: əvvəl ölçü və tip (açmadan), sonra bir decode. Qaydalar dəyişməyib; MEDIA-PARITY-003 bağlandı | fix/photo-size-check-first |
| 2026-10-31 | Təmizləmə işi defolt **söndürülü + dry-run** idi və heç bir mühitdə açılmamışdı — atılmış forma, formadan silinən, redaktədə elandan çıxarılan fayllar **heç vaxt silinmirdi**; web formadan silinəndə serverə heç nə demirdi → iş defolt açıq və real silir (48 saat + bütün cədvəllərdə istinad yoxlaması), silinən faylın `media_uploads` qeydi də gedir; web üçün `POST /api/media/discard` (bu ziyarətdə yüklənmiş, elana bağlanmamış fayl dərhal silinir); mobil qaralama açılanda silinmiş linki aşkar edib telefondakı nüsxədən yenidən yükləyir | fix/media-orphan-cleanup |
| 2026-10-31 | Loqo və örtük yükləndiyi kimi saxlanırdı (10 MB loqo, EXIF/GPS ilə); örtüyün nisbəti yoxlanmırdı (1508×401 də keçirdi — testdə qəsdən "flexible ratio" idi); tətbiqin `IMAGE` kimi yüklədiyi örtük salonda `COVER` yoxlamasını keçirdi → mənbədə ölçülmüş standart: loqo 352×352 JPEG 87, örtük piksel olaraq olduğu kimi + metadata itkisiz silinir + nisbət 2020:646 ± 5 % (web və server); başqa növ kimi təsdiqlənmiş yükləmə həmin növ kimi yenidən yoxlanır. Mövcud loqo/örtüklər yenidən emal edilməyib | fix/dealer-logo-cover-standard |
| 2026-10-31 | Mobil örtüyü `IMAGE` kimi yükləyirdi (elan şəkli qaydaları, örtük qaydası keçilirdi), növü fayl adından təxmin edirdi (`.png` deyilsə `image/jpeg`), loqo/örtük rəddinin səbəbini göstərmirdi → örtük `COVER`, növ baytlardan, boş/10 MB+/şəkil olmayan fayl sorğusuz rədd, hər media kodunun öz mətni (az/en/ru), seçici HEIC əvəzinə JPEG verir | fix/mobile-cover-as-cover |
| 2026-10-31 | Bütün layihədə fayl yükləmə auditi: hər yükləmə yeri (web, app, admin, backend) bir cədvəldə, hamısına aid ümumi standart S1–S11, uyğunluq matrisi, 16 tapıntı (INV-001…016) → yeni [`UPLOAD-INVENTORY.md`](UPLOAD-INVENTORY.md). Kod dəyişməyib | docs/upload-inventory-audit |
| 2026-10-31 | Yükləmə auditinin düzəlişləri: köhnə multipart endpoint-ləri silindi; `import-url` — ortaq limit, yalnız şəkil növləri, DNS bir dəfə həll olunur (`RemoteImageFetcher`), idxal faylı yüklənmiş faylın confirm yolundan keçir (elan şəkli də standarta düşür); qonaq yalnız IMAGE/VIDEO; link yapışdırmada rədd olunan fayl `import-url`-ə keçmir; ortaq `validateLogoFile` (web, admin, app); admin elan videosu + redaktədə video itməsi düzəldildi; admin xətaları real səbəblə; mobil OpenAPI kontraktı yeniləndi | docs/upload-inventory-audit |
| 2026-11-02 | App-da video kəsmə yox idi (qalereyadan > 90 s video serverdə rədd olunurdu, müddət seçimdə yoxlanmırdı), qonaq heç nə yükləmirdi (550 ms simulyasiya, real yükləmə OTP-dən sonra) → kəsmə ekranı (web qaydaları: 5–90 s, 600 s-ə qədər kəsmə ilə), müddət seçimdə oxunur; qonaq seçimdə real yükləyir: mobil `draft`, `photos?draftId=`, presign/confirm/discard `draftId` ilə, qonaq yalnız IMAGE/VIDEO (web ilə eyni servis). Kod 2026-10-16-da `feature/mobile-media-parity`-də yazılmışdı, dev-ə birləşdirilməmişdi; indi qonaq şəkli web kimi `/photos`-dan gedir (orada presign idi) | feat/mobile-video-trim |
| 2026-10-31 | Sənəd (PDF) yükləməsi heç bir formada yox idi, amma presign `DOCUMENT` (3 MB PDF) daxil olmuş hər kəsə açıq idi → presign və confirm `DOCUMENT`-i rədd edir (`UPLOADABLE_KINDS`), köhnə sənədlər oxunur; ölü web/app sənəd yoxlaması silindi (INV-006) | fix/close-document-upload |
| 2026-11-17 | Dev və prod eyni bucket-i (`cars-media-dev`) işlədir; təmizləmə işi yalnız **öz bazasında** istinad axtarırdı → prod-un işi (bazasında elan yoxdur) dev-in bütün elan şəkillərini sahibsiz sayıb sildi, dev kartları şəkilsiz qaldı (46/46 şəkil 403, yeni yükləmə isə 200 — icazə yox, silinmə); dev-in işi də prod fayllarını silə bilərdi → iş yalnız bu mühitin `media_uploads` qeydi olan obyektləri silir, qalanlarına toxunmur. Qeydiyyatdan əvvəlki köhnə sahibsiz fayllar artıq avtomatik silinmir (2026-10-31-dən əvvəlki kimi). Prod-da qüvvəyə minməsi üçün deploy lazımdır; o vaxta qədər prod-da `MEDIA_ORPHAN_CLEANUP_ENABLED=false`. Silinmiş dev şəkilləri qayıtmır (bucket versioning yoxdursa). Bucket-lərin ayrılması (TODO-7) yenə də lazımdır | fix/media-cleanup-own-uploads |
| 2026-11-27 | `ListingMediaLimits.MIN_COVER_EDGE_PX = 300` heç vaxt işləmirdi (örtük `CoverImageValidator`-a gedir, ≥ 1010×323), oxuyanı çaşdırırdı; örtük yoxlamasında 10 000 əllə yazılmışdı; server / web / app rəqəmləri əllə üç yerdə idi, tutuşduran test yox idi → sabit silindi, örtük `MAX_IMAGE_EDGE_PX`-i işlədir (davranış eynidir), `MediaLimitsParityTest` əlavə olundu, §5.1 müqayisə cədvəli | chore/media-rules-single-table |
