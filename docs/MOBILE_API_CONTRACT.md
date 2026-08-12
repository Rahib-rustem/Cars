# Mobile API Contract Inventory

> Status: Task 6.1 baseline. Bu sənəd real backend controller/security kodunun inventarıdır;
> native endpoint-lər Task 6.2-də implement edilənədək hazır contract hesab edilmir.

## 1. Hazır public imkanlar

| Capability | Mövcud API | Mobile qeydi |
|---|---|---|
| Listing search/detail | `GET /api/cars`, `/api/cars/{id}`, `/api/cars/slug/{slug}` | Anonim işləyir |
| Cities/catalog | `GET /api/cities/**`, `/api/vehicle/**` | Filter forması üçün |
| Dealers/showrooms | `GET /api/dealers/**` | Anonim profil/list |
| Content | `GET /api/content/**` | Hüquqi/help content |
| View count | `POST /api/cars/{id}/view` | Anonim, fire-and-forget |

## 2. Hazır, amma cookie auth-a bağlı imkanlar

- `/api/auth/otp/send`, `/api/auth/otp/verify`, `/api/auth/refresh`, `/api/auth/logout`,
  `/api/auth/me`.
- `/api/account/**`, favorites və inquiries.
- `/api/cars` create/update və dashboard əməliyyatları.
- `/api/media/presign`, `/api/media/confirm`, upload və listing attach axını.
- `/api/auth/ws-ticket` və WebSocket notification axını.

Hazır `JwtAuthFilter` yalnız `ACCESS_TOKEN` cookie oxuyur; Authorization Bearer oxumur. Login,
OTP verify və refresh tokenləri response body-yə vermir. Buna görə mövcud auth API native tətbiq
üçün birbaşa istifadə edilmir.

## 3. Task 6.2-də əlavə olunacaq native contract

Təklif olunan namespace: `/api/mobile/v1`.

| Method/path | Məqsəd |
|---|---|
| `POST /auth/otp/send` | OTP göndərilməsi; generic/rate-limit-safe cavab |
| `POST /auth/otp/verify` | access token, refresh token, expiry və user qaytarır |
| `POST /auth/refresh` | refresh rotation; yeni token pair qaytarır |
| `POST /auth/logout` | cari device session revoke |
| `POST /auth/logout-all` | bütün user session-larını revoke edir |
| `GET /auth/me` | cari user və role/business type |
| `POST /devices` | push/device qeydiyyatı və token upsert |
| `DELETE /devices/{deviceId}` | cihaz/push subscription revoke |
| `GET /app-config` | minimum version, maintenance və feature gates |

DTO-larda raw database entity və daxili authorization məlumatı qaytarılmır. Error cavabları
mövcud platform error envelope-u ilə uyğun, machine-readable `code` daşımalıdır.

## 4. Cross-cutting contract

- Pagination: server-in hazır response formatı OpenAPI-də tam təsvir olunur.
- Locale: `Accept-Language: az|ru|en`; unsupported dildə `az` fallback.
- Time: bütün timestamp-lər UTC ISO-8601; UI Asia/Baku/user locale ilə göstərir.
- Money: amount + ISO currency; formatted string source-of-truth deyil.
- Idempotency: listing submit və kritik mutasiyalar üçün idempotency key strategiyası.
- Version: app version/build/platform headers yalnız compatibility və support üçün istifadə olunur.
- Observability: request correlation ID; token/OTP/PII redaction məcburidir.

## 5. Task 6.2 contract test matrisi

- OTP success, expiry, wrong code, per-phone və per-IP limits.
- Access expiry + successful single refresh.
- Concurrent refresh və revoked-token reuse.
- Disabled/deleted user və role upgrade.
- Current-device logout və logout-all.
- Device token upsert/rotation/ownership/revoke.
- Old supported app, blocked old app və maintenance mode.
- Media presign/PUT/confirm: MIME, size, ownership, retry və orphan cleanup.
