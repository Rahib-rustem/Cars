# Mobile API Contract Inventory

> Status: Native `/api/mobile/v1` contract tam implement olunub və canlıdır (§3) — bu, "gələcək
> task" planı deyil, artıq mövcud API-nin icmalıdır. Tam, avtomatik generasiya olunan, həmişə
> real kodla sinxron contract üçün `docs/openapi/mobile-v1.json`-a bax (`MobileOpenApiContractTest`
> hər dəyişiklikdə bunun real runtime contract-la eyni qaldığını təsdiqləyir — bax §5).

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
OTP verify və refresh tokenləri response body-yə vermir — buna görə bu web-only auth API native
tətbiq üçün birbaşa istifadə edilmir; native tətbiq öz, ayrıca `/api/mobile/v1/auth` contract-ını
istifadə edir (§3).

## 3. Canlı native contract — `/api/mobile/v1`

Bütün controller-lər `com.cars.mobile`/`com.cars.auth`/`com.cars.media`/`com.cars.config`/
`com.cars.notification` paketlərində, `backend/src/main/java/...`-da yerləşir və hər biri öz
test faylına malikdir (§5). Əsas namespace-lər:

| Namespace | Controller | Məqsəd |
|---|---|---|
| `/auth/**` | `MobileAuthController` | OTP send/verify, refresh rotation, logout/logout-all |
| `/catalog/**` | `MobileCatalogController` | Marka/model/elan axtarışı, listing/detail |
| `/listings/**` | `MobileListingController` | Elan yaratma/redaktə, sahiblik yoxlaması |
| `/account/**` | `MobileAccountController` | Profil, parametrlər |
| `/devices` | `MobileDeviceController` | Push/device qeydiyyatı, revoke |
| `/app-config` | `MobileAppConfigController` | min version, maintenance, feature gates |
| `/dealers/**`, `/dashboard/**` | `MobileDealerController`, `MobileDashboardController` | Avtosalon profili, KPI icmalı və analitika (`/dashboard/stats?period=7d\|30d` — `current`/`previous`; `/dashboard/listings/{id}/stats?days=1..90`; 2026-11-05) |
| `/notifications/preferences[/{category}]` | `MobileNotificationController` | Söndürülə bilən bildirişlər (dilerin həftəlik hesabatı; 2026-11-05) |
| `/dashboard/inquiries/{id}`, `/dashboard/inquiries/status-counts`, `/dashboard/reply-templates[/{id}]`, `/inquiries?dealerStatus=` | `MobileDashboardController`, `MobileInquiryController` | Salonun sorğu mərhələsi, qeydi, şablonları (2026-11-05) |
| `/dashboard/team…`, `/team/invitations…` | `MobileTeamController` | Diler komandası və dəvətin qəbulu (2026-11-05) |
| `/listings/bulk` | `MobileListingController` | Dilerin toplu əməliyyatları — web-in `/api/dashboard/listings/bulk` ilə eyni servis (2026-11-05); `CarResponse.status`-da yeni `DRAFT` dəyəri |
| `/search/**` | `MobileSearchController` | Marka/model axtarış təklifləri |
| `/inquiries/**` | `MobileInquiryController` | Alıcı-satıcı mesajlaşma |
| `/favorites/**` | `MobileFavoritesController` | Seçilmişlər |
| `/notifications/**` | `MobileNotificationController` | Bildiriş siyahısı/oxunma statusu |
| `/salon/**` | `MobileSalonController` | Salon profili (verification) draft/submit |
| media presign/PUT/confirm | `MobileMediaController` | Şəkil/video yükləmə axını |

DTO-larda raw database entity və daxili authorization məlumatı qaytarılmır. Error cavabları
mövcud platform error envelope-u ilə uyğun, machine-readable `code` daşıyır. Dəqiq request/
response sxemləri üçün `docs/openapi/mobile-v1.json`-a bax — bu sənəd adları/təyinatları
toplu şəkildə göstərir, sahə-səviyyəli kontrakt üçün mənbə deyil.

## 4. Cross-cutting contract

- Pagination: server-in hazır response formatı OpenAPI-də tam təsvir olunur.
- Locale: `Accept-Language: az|ru|en`; unsupported dildə `az` fallback.
- Time: bütün timestamp-lər UTC ISO-8601; UI Asia/Baku/user locale ilə göstərir.
- Money: amount + ISO currency; formatted string source-of-truth deyil.
- Idempotency: listing submit və kritik mutasiyalar üçün idempotency key strategiyası.
- Version: app version/build/platform headers yalnız compatibility və support üçün istifadə olunur.
- Observability: request correlation ID; token/OTP/PII redaction məcburidir.

## 5. Mövcud test əhatəsi

Hər controller-in öz `backend/src/test/java/...` faylı var (məs. `MobileAuthControllerTest`,
`MobileListingControllerTest`, `MobileCatalogControllerTest`, `MobileMediaControllerTest`,
`MobileDeviceRateLimiterTest`, `MobilePushDeliveryServiceTest` və s.) — OTP uğur/expiry/səhv
kod/limit halları, refresh rotation, revoked-token reuse, device token upsert/rotation/revoke,
maintenance mode və media presign/PUT/confirm axını daxil olmaqla.

`MobileOpenApiContractTest` ayrıca, bütün bu controller-lərin runtime-da yaratdığı real OpenAPI
sxemini `docs/openapi/mobile-v1.json`-dakı checked-in snapshot ilə müqayisə edir — uyğunsuzluq
olduqda test uğursuz olur, bu sənədin "stale" qalmasının qarşısını alır. Qəsdli API dəyişikliyindən
sonra `scripts/generate-mobile-api.sh` işə salınmalıdır (həm bu snapshot-u, həm `apps/mobile/
packages/avtoline_mobile_api` Dart klientini yeniləyir).
