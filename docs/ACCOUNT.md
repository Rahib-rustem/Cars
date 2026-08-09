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
3. Alıcı kimi açdığı bütün inquiry thread-ləri silinir (**diqqət: satıcı kimi iştirak etdiyi
   thread-lər bu addımda açıq şəkildə silinmir** — bax §5 boşluqlar).
4. Açdığı elan şikayətləri silinir (bax `REPORTS.md`).
5. AI moderasiya audit sətirləri, AI istifadə logları silinir.
6. Gözləyən idxalçı ərizəsi silinir.
7. Sahib olduğu hər elan `CarService.purgeListing()` ilə təmizlənir (normalda boş olur, çünki
   §2-dəki `LISTINGS` bloku artıq aktiv/gözləyən elanı olmamasını təmin edib).
8. Sonda `User` sətri tam silinir.

Bütün əməliyyat bir transaction-dadır.

---

## 4. Frontend fayl xəritəsi (`apps/public/src/modules/account/`)

| Fayl | Rolu |
|---|---|
| `views/AccountView.tsx` | Marşrut girişi — `DEALER`/`ADMIN`-i `/dashboard/account`-a yönləndirir, qalanına `BuyerAccountView` göstərir |
| `views/BuyerAccountView.tsx` | `/account` — əsas "mənim elanlarım" görünüşü (status filtri, görüntü sayı) |
| `views/BuyerProfileView.tsx` | `/account/profile` — şəxsi məlumat formu, Telegram statusu |
| `views/BuyerInquiriesView.tsx` | `/account` mesajlar tabı — bax `INQUIRY.md` |
| `views/DealerAccountView.tsx` | Dealer-in **yalnız login məlumatı** (email+parol) — salon sahələri burada DEYİL, bax `DEALERS.md` |
| `components/AccountTabs.tsx` | Naviqasiya tabları (elanlar/mesajlar/sevimlilər/biznes/profil) |
| `components/AccountShell.tsx` | Paylaşılan səhifə çərçivəsi |
| `hooks/useBusinessTabAttention.ts` | Admin biznes ərizəsini təsdiq/rədd edəndə "Biznes" tabında qırmızı nöqtə |
| `services/accountApi.ts` | `/account/*` API wrapper-i |

---

## 5. Test örtüyü və bilinən boşluqlar

**Yalnız bir backend test var:** `AccountServiceTest.getSummary_forUserWithNoBlockingProcesses_doesNotThrow`
— yalnız `/summary`-nin boş-kolleksiya reqressiya-testi. `updateProfile`, `deleteAccount`,
`AccountDeletionGuard`, `UserDataDeletionService` üçün **heç bir avtomatik test yoxdur**.

**Açıq sual (kod-səviyyəli, sənəd yaza bilmədiyim üçün burda qeyd edirəm):** `purgeUserData`
istifadəçinin **alıcı olaraq** açdığı thread-ləri silir, amma **satıcı olaraq** iştirak etdiyi
thread-lər üçün açıq silmə addımı görünmür (thread-in `buyer_id`-i `ON DELETE SET NULL`
olduğundan, çox güman DB-səviyyəli FK davranışı ilə idarə olunur, kod səviyyəsində ayrıca
addım yoxdur) — bu, real bug ola bilər ya da qəsdəndir (FK-ya etibar edilib), amma bu sənəd
yazılarkən kodun özündə aydın izah tapılmadı.
