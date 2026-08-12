# Task 6.2 — Backend mobile readiness

> Status: `[~]` davam edir — native auth baseline tamamlanıb; token/device lifecycle davam edir.

## Auth və security

- [x] Cookie auth-a toxunmadan native Bearer auth contract-ı əlavə edilsin.
- [ ] OTP/login access + rotating refresh token qaytarsın; raw token DB/log-da saxlanmasın.
- [ ] Refresh reuse, revoke-one-device, revoke-all və disabled-user testləri yazılsın.
- [ ] Native endpoint-lər üçün CSRF və CORS davranışı security review-dan keçsin.
- [ ] Rate limit device/user/IP səviyyəsində test edilsin.

## Contract və cihazlar

- [x] Versioned OpenAPI artifact CI-də yoxlanılsın və generator tərəfindən validate edilsin.
- [x] Flutter client generation reproducible command-la təmin edilsin.
- [ ] `push_subscriptions` modeli multi-device, platform, locale, app version və revoke dəstəkləsin.
- [ ] Device register/refresh/delete endpoint-ləri authorization testləri ilə yazılsın.
- [ ] Minimum supported app version və maintenance response contract-ı əlavə edilsin.
- [ ] Presign/PUT/confirm media flow-u contract testlə təsdiqlənsin.

## Acceptance criteria

- [ ] Web cookie auth regression testləri keçir.
- [ ] Native auth integration testləri token expiry/rotation/reuse ssenarilərini örtür.
- [ ] OpenAPI-dən Dart client manual dəyişikliksiz generasiya olunur.
- [ ] Heç bir mobil secret və token loglarda görünmür.
