# Avtoline Mobile — Flutter Master Plan

> Status (2026-08-17): kod tam. `apps/mobile/` — Flutter + Dart, `tasks/phase-6-mobile-app/`-in
> 1-6-cı fazaları tam bağlıdır (`[x]`), `codex/mobile-foundation` branch-i (112 commit) `main`-ə
> merge olunub. Yalnız 7-ci faza (real store buraxılışı — ikon/screenshot aktivləri, real
> Firebase layihəsi, TestFlight/Internal Testing smoke, production approval) açıq qalıb; bu, kod
> işi deyil, əməliyyat/biznes tapşırığıdır (bax `tasks/phase-6-mobile-app/07-release-and-operations.md`
> və `docs/mobile-release/`). Aşağıdakı plan tarixi arxiv kimi saxlanılır — qərar/prinsiplər
> hələ də etibarlıdır, "hədəf" kimi yazılmış hissələr artıq tikilmiş vəziyyəti təsvir edir.

## 1. Dəyişməz prinsiplər

- Bir task tam test və review olunmadan növbəti task başlanmır.
- Backend müqaviləsi təxmin edilmir; real controller/DTO və generasiya olunan OpenAPI əsasdır.
- Auth tokenləri log, analytics, crash report və plain storage-a düşmür.
- Hər feature AZ/RU/EN, accessibility, loading/empty/error/offline vəziyyətləri ilə tamamlanır.
- UI mobil-first və Avtoline dizayn sistemi ilə uyğun hazırlanır; platforma konvensiyaları pozulmur.
- Generated kod əl ilə redaktə edilmir. Domen və təqdimat qatları generated API qatından ayrılır.
- Yeni dependency yalnız əsaslandırma, aktiv maintenance və security yoxlamasından sonra əlavə olunur.
- Heç bir secret, keystore, provisioning profile və service credential Git-ə daxil edilmir.
- Task yalnız acceptance criteria, avtomatlaşdırılmış testlər və sənəd yenilənməsi keçdikdə `[x]` olur.

## 2. Hədəf arxitektura

```text
apps/mobile/
├── lib/
│   ├── app/              # bootstrap, router, theme, localization
│   ├── core/             # network, auth, errors, storage, observability
│   ├── api_generated/    # OpenAPI-dən yaranan kod
│   ├── features/         # feature-first presentation/domain/data qatları
│   └── shared/           # ümumi widget və modellər
├── test/                 # unit + widget
├── integration_test/     # kritik real flow-lar
├── android/
└── ios/
```

Arxitektura qaydası: feature-first, dependency inversion, immutable modellər, typed routing,
mərkəzləşdirilmiş error mapping və repository sərhədi. State management seçimi ilk task-da ADR
ilə təsdiqlənir; tətbiqin müxtəlif hissələrində fərqli yanaşmalar qarışdırılmır.

## 3. Məhsul sərhədi

MVP aşağıdakı ardıcıllıqla qurulur:

1. Anonim katalog, axtarış, filtr və elan detalı.
2. SMS OTP auth və təhlükəsiz session lifecycle.
3. Seçilmişlər, telefon göstərmə və inquiry/mesajlaşma.
4. Hesab və profil, hesabın tətbiqdən silinməsi.
5. Elan yaratma/redaktə, kamera/qalereya və media upload.
6. Avtosalon/İdxalçı üçün mövcud elanların və inquiry-lərin idarəsi.

Admin panel mobil tətbiqin əhatəsinə daxil deyil. CMS məlumat səhifələri native görünüş və ya
təhlükəsiz in-app web görünüşü barədə ayrıca qərardan sonra əlavə olunur.

## 4. Backend-dən əvvəl həll ediləcək müqavilələr

- Native auth üçün Bearer access token və rotating refresh token endpoint-ləri.
- Refresh token-in Keychain/Android Keystore-backed secure storage-da saxlanması.
- Cookie/CSRF web axınının dəyişmədən qalması; native auth üçün ayrıca təhlükəsizlik sərhədi.
- OpenAPI artifact generasiyası və breaking-change CI yoxlaması.
- `user_devices`/`push_subscriptions`: bir istifadəçiyə çox cihaz, token rotation və revoke.
- Minimum app version, maintenance mode və backward-compatible API siyasəti.
- Media presign → PUT → confirm axınının mobil contract testləri.

## 5. Environment və buraxılış

- Ayrı `dev`, `staging`, `production` flavors və bundle/package identifikatorları.
- Production build yalnız qorunan CI environment-dən imzalanır.
- Android Play App Signing; lokal upload key təhlükəsiz backup olunur.
- iOS signing və provisioning materialları repository-dən kənarda saxlanılır.
- TestFlight və Play Internal Testing keçmədən production buraxılış yoxdur.
- Privacy/data-safety formaları real SDK və toplanan məlumatlarla uyğun olmalıdır.

## 6. Keyfiyyət qapıları

Hər task üçün məcburidir:

```text
dart format --set-exit-if-changed .
flutter analyze --fatal-infos --fatal-warnings
flutter test --coverage
kritik flow üçün integration_test
dependency və secret scan
Android debug build + iOS simulator build
```

Əlavə qəbul meyarları:

- kritik domen məntiqi unit testlərlə örtülür;
- əsas ekranlarda widget/golden test tətbiq olunur;
- auth, media və migration flow-larında integration test məcburidir;
- crash-free launch, şəbəkə kəsilməsi və expired-session ssenariləri yoxlanır;
- minimum touch target, screen reader label, dynamic text və contrast yoxlanır.

## 7. İcra sırası

| Sıra | Task sənədi | Nəticə |
|---|---|---|
| 1 | `01-decisions-and-contracts.md` | ADR-lər, MVP sərhədi, API contract |
| 2 | `02-backend-mobile-readiness.md` | Native auth, devices, OpenAPI, version policy |
| 3 | `03-flutter-foundation.md` | Flutter scaffold, flavors, core architecture |
| 4 | `04-catalog-and-auth.md` | Read-only katalog və tam session lifecycle |
| 5 | `05-user-features.md` | Favorites, inquiry, profil və hesab silmə |
| 6 | `06-listing-and-business.md` | Media, elan idarəsi, Avtosalon/İdxalçı |
| 7 | `07-release-and-operations.md` | Push, observability, store və rollout |

Task board: [`../tasks/phase-6-mobile-app/README.md`](../tasks/phase-6-mobile-app/README.md).

Qəbul edilmiş qərarlar: [`adr/mobile/README.md`](./adr/mobile/README.md). API baseline:
[`MOBILE_API_CONTRACT.md`](./MOBILE_API_CONTRACT.md).
Security/data flows: [`MOBILE_DATA_FLOWS.md`](./MOBILE_DATA_FLOWS.md).

## 8. Açıq qərarlar

- Analytics/crash provider və data residency tələbləri.
- Push provider layihələrinin environment ayrılığı və credential ownership-i.

Bu qərarlar task icrası zamanı səssiz fərziyyə ilə bağlanmır; ADR yazılıb təsdiqlənir.
