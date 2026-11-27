# Account — Alıcı/Satıcı Hesab İdarəsi

> Kodla doğrulanıb: `backend/src/main/java/com/cars/account/`, `AccountServiceTest`, frontend
> `apps/public/src/modules/account/`. Dealer/Salon-spesifik hesab sahələri (salon
> email/telefon, login-vs-salon ayrımı) burada TƏKRARLANMIR — bax [`DEALERS.md`](./DEALERS.md)
> §3. İnbox/mesajlaşma endpoint-ləri üçün bax [`INQUIRY.md`](./INQUIRY.md) §3.

---

## 1. REST API

`AccountController` (`/api/account`, sinif səviyyəsində `hasAnyRole('BUYER','DEALER','ADMIN')`):

| Metod | Path | Təyinat |
|---|---|---|
| GET | `/api/account/summary` | Elan sayları + `canDeleteAccount` bayrağı |
| PUT | `/api/account/profile` | Ad/soyad və/və ya email yenilə (boş sahə = dəyişməz) |
| GET | `/api/account/listings` | Öz elanlarım (səhifələnmiş, `status` filtri) |
| GET | `/api/account/inquiries` | Vahid inbox — bax `INQUIRY.md` §3 |
| GET | `/api/account/inquiries/unread-count` | Cavab gözləyən thread sayı |
| GET | `/api/account/telegram/status` | Telegram bağlantı statusu — bax `TELEGRAM.md` |
| POST | `/api/account/email/verify/send` | Cari email-ə 6 rəqəmli təsdiqləmə kodu göndər (204) — bax `NOTIFICATIONS.md` §4.1 |
| POST | `/api/account/email/verify/confirm` | Kodu təsdiqlə (body `{code}`) → yenilənmiş `AccountSummaryResponse` |
| DELETE | `/api/account` | Hesabı sil (bax §3) |

**Diqqət:** `/api/account/summary`-nin tarixi bir bug-ı var idi — boş kolleksiya üzərində
`EnumSet.copyOf()` çağırılanda 500 xətası verirdi. **Düzəldilib**
(`AccountDeletionGuard.java:58` — boşdursa `EnumSet.noneOf(...)` qaytarır) və
`AccountServiceTest.getSummary_forUserWithNoBlockingProcesses_doesNotThrow` ilə regressiya-test
olunub.

**Profil yeniləmə detalları:** email kiçik hərflərə salınır, formatı yoxlanılır, unikallığı
yoxlanılır; email dəyişəndə `emailVerified=false` olur. `*@otp.placeholder` kimi süni OTP
email-ləri API cavablarından gizlədilir (`displayEmail()`, frontend-də də təkrarlanır —
`accountApi.ts`-də `hideSyntheticEmail()`). Ad dəyişikliyi `PersonNameGuard.assertClean()`-dən
keçir.

**Email verifikasiyası (2026-08-18):** `AccountSummaryResponse.emailVerified` — `true` yalnız
real (placeholder olmayan) email `EmailVerificationService.verifyCode()` ilə təsdiqlənəndə.
Tam axın, DB sxemi, rate-limit qaydaları: `NOTIFICATIONS.md` §4.1. Hesab silinəndə açıq
kod sətirləri `UserDataDeletionService` tərəfindən təmizlənir (`emailVerificationRepository
.deleteByEmail`).

---

## 2. Hesab silmə — bloklama qaydaları

**`AccountDeleteBlockReason`** enum — 4 dəyər, hər biri davam edən bir prosesi göstərir:

| Səbəb | Yoxlama |
|---|---|
| `LISTINGS` | Aktiv və ya gözləyən elan varmı |
| `BUSINESS_APPLICATION` | Gözləyən idxalçı/dealer ərizəsi varmı |
| `SALON_REVIEW` | Salon `PENDING_REVIEW`-dadır, ya da gözləyən doğrulama sorğusu var |
| `PROFILE_CHANGE` | Dealer-in profil dəyişikliyi `PENDING`-dədir |

Bu 4-dən biri varsa `DELETE /api/account` → `409 ACCOUNT_DELETE_BLOCKED`. **"Oxunmamış rəy"**
kimi bir bloklama YOXDUR — yalnız bu 4 hal yoxlanılır.

---

## 3. Hesab silinəndə nə baş verir (`UserDataDeletionService.purgeUserData`)

**Bu tam HARD DELETE-dir, anonimləşdirmə deyil** (`deleted_at` kimi sütun toxunulmur):

1. Bütün refresh token-lər ləğv olunur.
2. OTP kodları, parol-sıfırlama token-ləri silinir.
3. Alıcı kimi açdığı bütün inquiry thread-ləri `inquiryRepository.deleteByBuyerId()` ilə açıq
   şəkildə silinir.
4. Açdığı elan şikayətləri silinir (bax `REPORTS.md`).
5. AI moderasiya audit sətirləri, AI istifadə logları silinir.
6. Gözləyən idxalçı ərizəsi silinir.
7. Sahib olduğu hər elan `CarService.purgeListing()` ilə təmizlənir — bu, `cars` sətrini silir,
   `inquiries.car_id` isə `REFERENCES cars(id) ON DELETE CASCADE` olduğundan (V1__init_schema.sql),
   **satıcı kimi iştirak etdiyi thread-lər də bu addımla, DB-cascade vasitəsilə silinir** —
   ayrıca `deleteBySellerId`-ə ehtiyac yoxdur, bax §5.
8. Sonda `User` sətri tam silinir.

Bütün əməliyyat bir transaction-dadır.

---

## 4. Frontend fayl xəritəsi (`apps/public/src/modules/account/`)

| Fayl | Rolu |
|---|---|
| `views/AccountView.tsx` | Marşrut girişi — `DEALER`-i `/dashboard/account`-a yönləndirir, qalanına (`BUYER`, `ADMIN`) `BuyerAccountView` göstərir. **Əvvəl** `ADMIN` də dashboard-a göndərilirdi, dashboard guard-ı (yalnız DEALER) isə onu geri `/account`-a qaytarırdı — dövrə (2026-10-23) |
| `views/BuyerAccountView.tsx` | `/account` — əsas "mənim elanlarım" görünüşü (status filtri, görüntü sayı). Siyahı yüklənməyəndə `ListingsLoadError`: serverin öz kodlu mesajı, kod yoxdursa (cavab gəlmədi, 5xx) «Elanlarınız yüklənmədi. İnternet bağlantısını yoxlayıb yenidən cəhd edin.» + «Yenidən cəhd et»; səbəb `console.error("[account] …")`. **Əvvəl (2026-11-26-dək, R6):** yalnız «Xəta baş verdi» — səbəbsiz, düyməsiz, loqsuz |
| `views/BuyerProfileView.tsx` | `/account/profile` — şəxsi məlumat formu, Telegram statusu |
| `views/BuyerInquiriesView.tsx` | `/account` mesajlar tabı — bax `INQUIRY.md` |
| `views/DealerAccountView.tsx` | Dealer-in hesab məlumatı: ad, soyad, istəyə bağlı email (parol bölməsi 2026-11-05-də silindi — giriş yalnız OTP); salon sahələri burada DEYİL, bax `DEALERS.md` |
| `components/AccountTabs.tsx` | Naviqasiya tabları (elanlar/mesajlar/sevimlilər/biznes/profil) |
| `components/AccountShell.tsx` | Paylaşılan səhifə çərçivəsi |
| `hooks/useBusinessTabAttention.ts` | Admin biznes ərizəsini təsdiq/rədd edəndə "Biznes" tabında qırmızı nöqtə |
| `services/accountApi.ts` | `/account/*` API wrapper-i |

---

## 5. Test örtüyü və bilinən boşluqlar

**2026-08-17 düzəliş:** `UserDataDeletionServiceIntegrationTest` (3 test, real DB-yə qarşı)
əlavə olundu — `purgeUserData`-nın satıcı-tərəf inquiry təmizliyini (aşağıya bax), alıcı-tərəf
təmizliyini və `User` sətrinin silinməsini təsdiqləyir. Əvvəlki "açıq sual" (satıcı-tərəf
thread-lər üçün ayrıca silmə addımı yoxdur) **bug deyil, təsdiqləndi** — §3-dəki addım 7-yə bax:
`car_id`-in `ON DELETE CASCADE` olması kifayət edir, `buyer_id`-in `ON DELETE SET NULL` olması
isə bununla əlaqəli deyil (yalnız thread silinmədən qalanda buyer hesabı ayrıca silinərsə
tətbiq olunur, məs. §3 addım 3 icra olunmazdan əvvəlki ara vəziyyət üçün deyil — hər iki addım
eyni transaction-dadır).

**2026-08-18 düzəliş:** `AccountServiceTest`-ə 12 yeni test əlavə olundu (cəmi 15) —
`updateProfile` (ad/soyad, email dəyişikliyi + `emailVerified=false`, boş email no-op, eyni email
case-insensitive no-op, yanlış format, təkrarlanan email), `deleteAccount` (təmiz istifadəçi tam
purge olunur, ADMIN rolu rədd edilir, aktiv/gözləyən elanı olan istifadəçi bloklanır),
`AccountDeletionGuard.findBlockingReasons`/`hasBlockingProcesses` birbaşa. `getSummary` üçün
əvvəlki 3 test + `UserDataDeletionServiceIntegrationTest`-in 3 testi + email-verifikasiya axını
üçün `EmailVerificationServiceIntegrationTest` (11 test — send/verify, rate-limit, expiry, max
cəhd, artıq-təsdiqlənib qabağı) ilə birlikdə bu modul artıq yaxşı örtülüb.

## Kabinet yönləndirməsi və AuthGuard (2026-10-23)
- `accountHref(role)`: **əvvəl** `DEALER` və `ADMIN` → `/dashboard`; **indi** yalnız `DEALER` → `/dashboard`, qalanları → `/account` (dashboard səhifəsi və `/api/dashboard/**` yalnız DEALER-dir; admin boş səhifə görüb ana səhifəyə atılırdı). Navbar/MobileMenu `isDealer` artıq admini daxil etmir.
- `AuthGuard` rol uyğun deyilsə: **əvvəl** `/auth/me` dayanmadan təkrarlanır və `/`-a yönləndirirdi (inline `roles` massivi + `login(me)` yeni obyekt → effekt dövrəsi, saniyədə ~3 sorğu); **indi** yalnız `BUYER` üçün bir dəfə `/auth/me` (diler müraciəti təsdiqlənibsə), sonra öz kabinetinə (`accountHref`); digər rollar dərhal yönləndirilir. Rolu yüksəlmiş istifadəçinin skeletdə ilişməsi də düzəldi. Testlər: `AuthGuard.test.tsx`, `accountHref.test.ts`, `AccountView.test.tsx`.

## Təkrarlanan sorğular (2026-10-23)
- `/api/cities`: **əvvəl** hər filtr sahəsi siyahını ayrıca yükləyirdi (ana səhifədə 4×); **indi** `useLoadCities` tam siyahını dil üzrə bir dəfə yükləyib paylaşır (uğursuz cavab keşlənmir, axtarışlar keşlənmir).
- `/api/notifications/unread-count`: **əvvəl** girişdə və WebSocket qoşulanda — hər səhifədə 2×; **indi** davam edən sorğuya qoşulur, 5 saniyədən təzə cavab varsa yenidən soruşmur; çıxışda sıfırlanır.
- Qeyd: dev rejimində React StrictMode effektləri iki dəfə işə salır (məs. `/account`-da summary/listings 2×) — prod-da bir dəfədir.
