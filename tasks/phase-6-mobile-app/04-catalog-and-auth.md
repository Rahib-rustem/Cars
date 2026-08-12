# Task 6.4 — Katalog və auth

> Status: `[~]` davam edir — Task 6.3 CI qəbulu tamamlanıb.

## Katalog

- [x] Home/katalog, filter, pagination və listing detail repository-ləri yazılsın.
- [x] Loading, skeleton, empty, retry, offline və partial-data vəziyyətləri hazırlansın.
- [ ] Şəkil cache-i memory/disk limitləri ilə qurulsun; video lifecycle idarə edilsin.
- [ ] Telefon reveal və share/deep-link davranışı test edilsin.

## Auth

- [ ] SMS OTP send/verify UX-i rate-limit və expiry mesajları ilə yazılsın.
- [ ] Access token yalnız memory-də, refresh token secure storage-da saxlanılsın.
- [ ] Single-flight refresh və concurrent 401 replay təhlükəsiz qurulsun.
- [ ] Logout, revoke, expired refresh və disabled account axınları yazılsın.
- [ ] App restart/background/foreground session testləri əlavə edilsin.

## Acceptance criteria

- [ ] Anonim katalog auth-dan asılı deyil.
- [ ] Token heç bir log/screenshot/analytics payload-da yoxdur.
- [ ] 320px-dən böyük dəstəklənən ekranlarda overflow yoxdur.
- [ ] AZ/RU/EN və accessibility yoxlamaları keçir.
