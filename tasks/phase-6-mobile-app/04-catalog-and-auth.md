# Task 6.4 — Katalog və auth

> Status: `[x]` tamamlandı — 2026-08-13. API, responsive UI və session lifecycle qəbulu keçib.

## Katalog

- [x] Home/katalog, filter, pagination və listing detail repository-ləri yazılsın.
- [x] Loading, skeleton, empty, retry, offline və partial-data vəziyyətləri hazırlansın.
- [x] Şəkil cache-i memory/disk limitləri ilə qurulsun; video lifecycle idarə edilsin.
- [x] Telefon reveal və share/deep-link davranışı test edilsin.

## Auth

- [x] SMS OTP send/verify UX-i rate-limit və expiry mesajları ilə yazılsın.
- [x] Access token yalnız memory-də, refresh token secure storage-da saxlanılsın.
- [x] Single-flight refresh və concurrent 401 replay təhlükəsiz qurulsun.
- [x] Logout, revoke, expired refresh və disabled account axınları yazılsın.
- [x] App restart/background/foreground session testləri əlavə edilsin.

## Acceptance criteria

- [x] Anonim katalog auth-dan asılı deyil.
- [x] Token heç bir log/screenshot/analytics payload-da yoxdur.
- [x] 320px-dən böyük dəstəklənən ekranlarda overflow yoxdur.
- [x] AZ/RU/EN və accessibility yoxlamaları keçir.
