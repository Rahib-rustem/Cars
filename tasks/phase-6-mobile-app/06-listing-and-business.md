# Task 6.6 — Elan və biznes funksiyaları

- [x] Create/edit form server catalog-u və eyni validation contract-ını istifadə etsin.
- [x] Kamera/qalereya permission UX-i və metadata privacy siyasəti yazılsın.
- [x] Şəkil/video sıralama, progress, cancel, retry və orphan cleanup qurulsun.
- [x] Presign → upload → confirm → listing submit ardıcıllığı idempotent olsun.
- [x] Draft bərpası schema version ilə təhlükəsiz saxlanılsın.
- [x] Avtosalon/İdxalçı roluna uyğun listing və inquiry idarəsi qurulsun.
- [x] İdxalçı “Sifarişlə” və təsdiqlənmiş marka qaydaları UI/backend-də eyni olsun.
- [x] Biznes müraciyət axını (Avtosalon/İdxalçı olmaq üçün) mobildə qurulsun.
- [x] Salon profili (verification) qurma/redaktə/preview axını mobildə qurulsun.
- [x] Biznes hesab üçün dashboard/statistika icmalı mobildə web ilə paritetdə olsun.

> **Qeyd (2026-08-16, tamamlandı):** yuxarıdakı üç bənd bitib. Backend tərəfdə
> web-in mövcud `DealerSalonService`/`DashboardService` (heç bir yeni biznes
> məntiqi yazılmadı) `/api/mobile/v1/dealer/me/salon*` (`MobileSalonController`)
> və `/api/mobile/v1/dashboard/*` (`MobileDashboardController`) ilə mobil
> Bearer-token namespace-inə güzgülənib; `SecurityConfig`-də hər ikisi üçün
> aydın `hasRole('DEALER')` qaydası əlavə olunub (fail-closed `denyAll()`-dan
> əvvəl). Mobildə iki yeni feature modulu:
>
> - **`lib/src/features/salon/`** — tam Salon profili forması: loqo/örtük
>   şəkil yükləmə (presign/confirm, `MobileMediaApi`, LOGO/IMAGE mediaType),
>   çoxlu ünvan, şəhər seçici (mövcud `listingCatalogRepositoryProvider`
>   üzərindən), iş saatları, əlaqə sahələri, xidmət seçimləri, draft/submit/
>   activate/deactivate — backend-in tam eyni state machine-i və
>   completeness qaydaları (`isComplete` backend-in `isProfileComplete`-i ilə
>   eyni). Route: `/business/salon`.
> - **`lib/src/features/dashboard/`** — KPI kartları (aktiv/gözləyən/baxış/
>   bu ay sorğular), son 5 elan, son 3 sorğu (mövcud `InquiryThread` modeli
>   təkrar istifadə olunub). Web-dən fərqli olaraq 3 bölmə **müstəqil**
>   yüklənir (hər birinin öz loading/error state-i) — birinin uğursuz olması
>   digərlərini gizlətmir (web-in all-or-nothing `Promise.all`-ından şüurlu
>   yayınma). Route: `/dashboard`.
>
> Hər iki ekrana Profil ekranından giriş kartları əlavə olunub (yalnız
> `profile.isDealer` olanda görünür). Backend+mobil testlər yazılıb (Mockito
> controller testləri, repository/controller/screen widget testləri) və tam
> suit yaşıl keçir. `DealerAccountView.tsx`-in emailin/şifrənin dəyişdirilməsi
> hissəsi hələ də aşağı prioritet olaraq qalır — mobilin mövcud Profil forması
> kifayət qədər əhatə edir.
> MyListingsView/InquiriesView/CreateListingView/EditListingView-in mobil
> qarşılıqları (`managed_listings_screen.dart`, `inquiries_screen.dart`,
> `listing_form_screen.dart`) artıq mövcuddur və işləyir — təkrar qurmaq
> lazım deyil.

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
