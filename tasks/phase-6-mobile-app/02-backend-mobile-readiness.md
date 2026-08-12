# Task 6.2 — Backend mobile readiness

> Status: `[x]` tamamlanıb — 2026-08-12.

## Auth və security

- [x] Cookie auth-a toxunmadan native Bearer auth contract-ı əlavə edilsin.
- [x] OTP/login access + rotating refresh token qaytarsın; raw token DB/log-da saxlanmasın.
- [x] Refresh reuse, revoke-one-device, revoke-all və disabled-user testləri yazılsın.
- [x] Native endpoint-lər üçün CSRF və CORS davranışı security review-dan keçsin.
- [x] Rate limit device/user/IP səviyyəsində test edilsin.

## Contract və cihazlar

- [x] Versioned OpenAPI artifact CI-də yoxlanılsın və generator tərəfindən validate edilsin.
- [x] Flutter client generation reproducible command-la təmin edilsin.
- [x] `push_subscriptions` modeli multi-device, platform, locale, app version və revoke dəstəkləsin.
- [x] Device register/refresh/delete endpoint-ləri authorization testləri ilə yazılsın.
- [x] Minimum supported app version və maintenance response contract-ı əlavə edilsin.
- [x] Presign/PUT/confirm media flow-u contract testlə təsdiqlənsin.

## Acceptance criteria

- [x] Web cookie auth regression testləri keçir.
- [x] Native auth integration testləri token expiry/rotation/reuse ssenarilərini örtür.
- [x] OpenAPI-dən Dart client manual dəyişikliksiz generasiya olunur.
- [x] Heç bir mobil secret və token loglarda görünmür.
