# Task 6.7 — Release və operations

- [x] FCM/APNs token lifecycle, revoke və notification routing tamamlansın.
- [x] Crash reporting, performance və analytics privacy review ilə əlavə edilsin.
- [x] PII/token redaction avtomatlaşdırılmış testlə yoxlanılsın.
- [ ] App icon, splash, store screenshots və AZ/RU/EN metadata hazırlansın.
- [ ] App Store privacy və Play Data Safety formaları real SDK-larla uyğun doldurulsun.
- [ ] TestFlight/Internal Testing smoke və upgrade testləri keçirilsin.
- [x] Phased rollout, rollback, kill switch və minimum-version runbook yazılsın.
- [ ] Signing materiallarının backup/rotation proseduru yoxlanılsın.
- [ ] Real Firebase layihəsi yaradılıb qoşulsun (aşağıdakı qeydə bax — kod
      tərəfi hazırdır, amma hazırda real layihəyə qoşulmayıb).

> **Qeyd (2026-08-15 statusu):** yuxarıdakı FCM/APNs, crash reporting və
> PII/redaction bəndləri yalnız kodun/arxitekturanın fake-lərlə test
> olunduğunu təsdiqləyir. `google-services.json` (Android) və
> `GoogleService-Info.plist` (iOS) reponun heç bir yerində yoxdur, kodda
> sabit `FirebaseOptions` də verilməyib — `Firebase.initializeApp()`
> çağırışları (`push_messaging_gateway.dart`, `push_open_source.dart`)
> `try/catch` ilə səssizcə fail olur. Nəticədə push bildirişlər,
> Crashlytics, Analytics və Performance monitoring hazırda nə Android-də,
> nə iOS-da real işləmir. Bunu düzəltmək kod işi deyil — Firebase
> Console-da real layihə yaradıb Android/iOS app-larını əlavə etmək,
> config fayllarını yükləyib flavor-lara uyğun yerləşdirmək (+ iOS push
> üçün Apple Developer hesabından APNs Auth Key yükləmək) lazımdır.

## Release gate

- [ ] CI yaşıl, kritik bug yoxdur, security review bağlanıb.
- [ ] Real cihaz matrisi üzrə smoke test tamamlanıb.
- [ ] Köhnə app versiyası ilə backend backward compatibility yoxlanıb.
- [ ] Monitoring dashboard və incident owner təyin edilib.
- [ ] Production buraxılış üçün yazılı approval var.

## Verification map

- Token lifecycle və explicit permission:
  `push_lifecycle_coordinator.dart`, `push_device_repository_impl.dart`,
  `push_lifecycle_coordinator_test.dart`.
- Provider delivery və invalid-token revoke:
  `FirebaseMobilePushGateway`, `MobilePushDeliveryService`,
  `MobilePushDeliveryServiceTest`.
- Təhlükəsiz route payload və category routing:
  `NotificationServicePushEventTest`, `notification_route_resolver_test.dart`.
- Consent-gated Crashlytics/Performance/Analytics:
  `core/telemetry/`, native default-off flag-ları və
  `verify-mobile-privacy-config.sh` CI gate-i.
- PII/token redaction: `telemetry_sanitizer_test.dart` və
  `network_stack_test.dart`.
- Icon/splash: `generate-mobile-brand-assets.sh`; iOS simulator build ilə asset
  catalog yoxlanıb.
- Kill switch/minimum version: `AppBootstrapController`, `AppBootstrapGate`,
  timeout/fail-open/update/maintenance testləri.
- Rollout/rollback: `docs/mobile-release/release-runbook.md`.

## Xarici release gate-ləri

Aşağıdakılar repository daxilində təkbaşına sübut edilə bilməz və production
buraxılışdan əvvəl release ticket-də bağlanmalıdır:

- Store screenshot-ların production build və real seed data ilə çəkilməsi.
- App Store Privacy və Play Data Safety formalarının console-da göndərilməsi.
- TestFlight və Play Internal Testing upgrade smoke.
- Minimum bir real iOS və Android cihaz matrisi.
- Signing backup restore məşqi və audit qeydi.
- Monitoring dashboard URL-i, incident owner-lər və yazılı production approval.
- Real Firebase layihəsinin yaradılması, Android/iOS app-larının əlavə
  edilməsi, `google-services.json`/`GoogleService-Info.plist` config
  fayllarının flavor-lara görə yerləşdirilməsi və iOS üçün APNs Auth
  Key-in Firebase-ə yüklənməsi.
