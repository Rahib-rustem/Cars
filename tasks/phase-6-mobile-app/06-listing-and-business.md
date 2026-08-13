# Task 6.6 — Elan və biznes funksiyaları

- [x] Create/edit form server catalog-u və eyni validation contract-ını istifadə etsin.
- [x] Kamera/qalereya permission UX-i və metadata privacy siyasəti yazılsın.
- [x] Şəkil/video sıralama, progress, cancel, retry və orphan cleanup qurulsun.
- [x] Presign → upload → confirm → listing submit ardıcıllığı idempotent olsun.
- [x] Draft bərpası schema version ilə təhlükəsiz saxlanılsın.
- [x] Avtosalon/İdxalçı roluna uyğun listing və inquiry idarəsi qurulsun.
- [x] İdxalçı “Sifarişlə” və təsdiqlənmiş marka qaydaları UI/backend-də eyni olsun.

## Acceptance criteria

- [x] App kill/network switch/upload retry testləri keçir.
- [x] Yanlış MIME, böyük fayl və ownership xətaları düzgün göstərilir.
- [x] Duplicate listing və duplicate upload yaranmır.
- [x] Buyer/Showroom/Importer authorization matrisi integration testlə örtülür.

## Verification map

- Catalog cascade, edit hydration və canonical validation:
  `listing_form_controller_test.dart`, `listing_repository_impl_test.dart`,
  `listing_request_mapper_test.dart`, `CarServiceIntegrationTest`.
- Permission/privacy, responsive media UX, order/progress/cancel/retry:
  `listing_media_coordinator_test.dart`, `listing_media_controller_test.dart`,
  `listing_media_step.dart` (320 px widget coverage daxil olmaqla).
- App-kill restore və schema migration: `secure_listing_draft_store_test.dart`;
  interrupted upload confirmed/queued bərpası `listing_media_controller_test.dart`.
- Upload/listing idempotency: stabil SHA-256 `uploadKey`, user-scoped deterministic
  presign, durable `Idempotency-Key`, PostgreSQL unique constraint və concurrent
  submit testləri (`api_listing_media_uploader_test.dart`,
  `MediaServiceValidationTest`, `listing_submit_controller_test.dart`,
  `CarServiceIntegrationTest`).
- MIME/ölçü/ownership və orphan cleanup: `listing_media_asset_test.dart`,
  `MediaServiceValidationTest`, `MobileMediaControllerTest`.
- Buyer/Showroom/Importer listing və inquiry matrisi:
  `CarServiceOrderListingIntegrationTest`, `InquiryServiceTest`,
  `MobileListingPolicyServiceTest`; mobil UI server policy-si ilə təsdiqlənmiş
  marka, məcburi “Sifarişlə” və 3/7 şəkil qaydasını tətbiq edir.
