# Mobile smoke və upgrade matrisi

## Device matrisi

| Platform | Minimum | Cari | Form factor |
|---|---:|---:|---|
| iOS | 15 | son stabil iOS | kiçik və 6.7/6.9-inch iPhone |
| Android | API 28 | son stabil API | 360dp və böyük phone |

Ən azı bir real iOS və bir real Android cihaz məcburidir; simulator/emulator əlavə
sübutdur, real cihazı əvəz etmir.

## Clean-install smoke

- App launch/splash, AZ/RU/EN locale və accessibility text scaling.
- Anonim katalog, filter, pagination, detail, media və deep link.
- OTP login/rate-limit, session restart və logout.
- Push icazəsi: not determined, allowed, denied; foreground/background/terminated tap.
- Favorites sync, inquiry send/reply/unread.
- Listing create/edit/draft restore/upload retry/mark sold/delete.
- Buyer/Showroom/Importer permission və “Sifarişlə” qaydaları.
- Offline/reconnect və maintenance/minimum-version ekranı.

## Upgrade smoke

Əvvəlki production versiyası qurulur, auth/draft/favorite yaradılır və yeni build
üzərinə update edilir. Session, secure storage schema, draft migration, cached data
və deep links yoxlanır. Downgrade data mutation üçün dəstəklənmir; rollback artifact
backend contract-a uyğun işləməlidir.

## Sübut

Hər sətir üçün device/OS/build, tarix, tester, nəticə və screenshot/video linki
release ticket-də saxlanılır. Failure-lar severity və owner olmadan bağlanmır.

