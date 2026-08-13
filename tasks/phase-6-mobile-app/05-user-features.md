# Task 6.5 — İstifadəçi funksiyaları

- [x] Favorites optimistic update, rollback və cihazlararası sync ilə yazılsın.
- [x] Inquiry list/detail/send, unread state və realtime reconnect qurulsun.
- [x] Background push-dan düzgün inquiry/listing deep link-i açılsın.
- [x] Profil məlumatları, validation və server error mapping tamamlansın.
- [x] Hesabın silinməsi tətbiq daxilindən və təhlükəsiz re-auth ilə mümkün olsun.
- [x] Privacy/terms keçidləri və data-consent mətnləri real davranışla uyğun olsun.

## Acceptance criteria

- [x] Kritik flow-lar unit/widget/integration testlərlə örtülür.
- [x] Duplicate submit və zəif şəbəkə ssenariləri təhlükəsizdir.
- [x] Push açıq, bağlı və icazəsi rədd edilmiş vəziyyətlərdə UX düzgündür.
- [x] Hesab silindikdən sonra local/secure cache təmizlənir.

## Verification map

- Kritik flow-ların tam örtülməsi: `favorites_repository_impl_test.dart`,
  `favorites_controller_test.dart`, `inquiries_repository_impl_test.dart`,
  `inquiry_controllers_test.dart`, `profile_repository_impl_test.dart`,
  `profile_controller_test.dart`, `profile_screen_test.dart` (tam hesab silmə
  axını), `notification_navigation_coordinator_test.dart` (push→deep-link),
  `push_device_repository_impl_test.dart`; real cihazda uçdan-uca
  `integration_test/critical_flows_test.dart` (login → favorite → inquiry →
  profil yadda saxlama → hesab silmə, real dev backend-ə qarşı).
- Duplicate submit/zəif şəbəkə: `favorites_controller_test.dart` (pending-tap
  bloklanması), `inquiry_controllers_test.dart` (retry eyni idempotency
  key-i təkrar istifadə edir, yeni mesaj yeni key alır), backend-də
  `InquiryServiceTest` (`postMessage_withSubmissionKey_isIdempotentOnRetry`,
  DB unique constraint testi) və `MobileInquirySubmissionServiceTest`
  (constraint pozulanda mövcud thread-i bərpa edir).
- Push UX vəziyyətləri (granted/denied/not-determined + settings redirect):
  `push_lifecycle_coordinator_test.dart` (`status` observable),
  `home_screen_test.dart` (üç vəziyyətin UI branching-i və settings açılışı).
- Hesab silindikdən sonra təmizlənmə (push device revoke, listing draft-ları,
  telemetry consent, session): `profile_screen_test.dart`,
  `secure_listing_draft_store_test.dart`
  (`clearAllForOwner`), `session_controller_test.dart`.
