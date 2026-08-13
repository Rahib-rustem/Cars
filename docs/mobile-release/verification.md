# Release verification evidence

Tarix: 2026-08-13

## Keçən avtomatlaşdırılmış yoxlamalar

- `flutter analyze` — clean.
- `flutter test` — 128 test keçdi.
- `flutter test integration_test/app_smoke_test.dart -d <iPhone 17 Pro Max> --flavor dev`
  — iOS 26.5 Simulator, 1 test keçdi.
- `flutter build ios --simulator --debug --flavor dev --target lib/main_dev.dart`
  — `Runner.app` uğurla yaradıldı.
- Backend focused push suite:
  `MobilePushDeliveryServiceTest`, `NotificationServicePushEventTest`,
  `PushSubscriptionServiceTest`, `NotificationServiceTest` — keçdi.
- Native XML/plist, privacy config və deterministic brand asset yoxlamaları — keçdi.

## Lokal mühit məhdudiyyəti

Android SDK lokal maşında mövcud olmadığı üçün lokal APK build başlanmadı. Android
build və emulator integration job-ları `.github/workflows/ci.yml` daxilində qalır
və branch push-dan sonra GitHub Actions nəticəsi release sübutuna əlavə edilməlidir.

## Hələ tələb olunan xarici sübut

Task 6.7-də checkbox kimi açıq saxlanılan store console, real-device, signing
restore, monitoring owner və production approval maddələri release ticket olmadan
tamamlanmış hesab edilmir.

