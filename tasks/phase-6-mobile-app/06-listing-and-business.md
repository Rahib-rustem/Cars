# Task 6.6 — Elan və biznes funksiyaları

- [x] Create/edit form server catalog-u və eyni validation contract-ını istifadə etsin.
- [x] Kamera/qalereya permission UX-i və metadata privacy siyasəti yazılsın.
- [x] Şəkil/video sıralama, progress, cancel, retry və orphan cleanup qurulsun.
- [x] Presign → upload → confirm → listing submit ardıcıllığı idempotent olsun.
- [x] Draft bərpası schema version ilə təhlükəsiz saxlanılsın.
- [x] Avtosalon/İdxalçı roluna uyğun listing və inquiry idarəsi qurulsun.
- [x] İdxalçı “Sifarişlə” və təsdiqlənmiş marka qaydaları UI/backend-də eyni olsun.
- [ ] Biznes müraciyət axını (Avtosalon/İdxalçı olmaq üçün) mobildə qurulsun.
- [ ] Salon profili (verification) qurma/redaktə/preview axını mobildə qurulsun.
- [ ] Biznes hesab üçün dashboard/statistika icmalı mobildə web ilə paritetdə olsun.

> **Qeyd (2026-08-16 statusu):** yuxarıdakı ilk iki bənd yalnız *artıq*
> təsdiqlənmiş Avtosalon/İdxalçı hesabının elan/sorğu idarəsini əhatə edir —
> bu, mobildə tam işləyir və test olunub. Amma **adi istifadəçinin Avtosalon/
> İdxalçı olmaq üçün müraciyət etdiyi, sonra profilini qurduğu bütün axın
> mobildə heç yoxdur.** Web-də bunlar ayrı-ayrı, kifayət qədər böyük
> modullardır:
>
> - **Biznes müraciyəti** — `apps/public/src/modules/dashboard/views/BusinessApplicationView.tsx`
>   (448 sətir): Avtosalon/İdxalçı tip seçimi, şirkət məlumatları, idxalçı
>   üçün marka seçimi, sənəd yükləmə, status paneli (gözləmədə/təsdiqlənib/
>   rədd edilib). Route-lar: `/account/business`, `/dashboard/importer`.
> - **Salon profili (verification)** — `apps/public/src/modules/dashboard/views/SalonVerificationView.tsx`
>   (805 sətir!) + `SalonPreviewView.tsx` (126 sətir): şirkət adı, təsvir,
>   loqo, 5-ə qədər cover şəkil, veb-sayt, bir neçə ünvan, iş saatları,
>   vergi/qeydiyyat nömrəsi, sənədlər, xüsusiyyət seçimləri (kredit/trade-in/
>   zəmanət/test-drive), draft/submit/activate/deactivate axını. Mobildə bu
>   analoji ölçüdə bir feature olardı — elan yaratma formasının təkrarına
>   yaxın həcmdə. Route: `/dashboard/verification` (+ `/preview`).
> - **Dashboard icmalı** — `apps/public/src/modules/dashboard/views/DashboardView.tsx`
>   (176 sətir): StatCard-larla KPI-lar, son 5 elan, son 3 sorğu. Mobil
>   Profil ekranı hazırda yalnız ümumi/aktiv/gözləyən say göstərir (`profile_screen.dart`)
>   — bu, web-in tam icmalının kiçik hissəsidir.
> - **Hesab tənzimləmələri** (`DealerAccountView.tsx`, 219 sətir) — əsasən
>   yalnız email/şifrə dəyişikliyidir (şirkət məlumatları Salon profilinə
>   aiddir, bu fayla yox); mobilin mövcud Profil formu bunu artıq kifayət
>   qədər əhatə edir, əlavə iş ehtiyacı aşağı prioritetlidir.
>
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
