# Reports — Elan Şikayətləri

> Kodla doğrulanıb: `backend/src/main/java/com/cars/report/`, Flyway `V57__listing_reports.sql`,
> frontend `ReportListingButton.tsx`/`ReportListingModal.tsx`.

---

## 1. Data modeli

**`listing_reports`** (`V57`): `id`, `car_id` → `cars(id)` CASCADE, `reporter_id` → `users(id)`
CASCADE, `message` (VARCHAR 1000, məcburi), `created_at`. **Status/nəzərdən-keçirilib sütunu
YOXDUR** — şikayət cədvələ düşür və orada qalır.

**Heç bir şikayət-səbəbi/kateqoriya enum-u yoxdur** — `ReportListingRequest` tək bir sərbəst
mətn sahəsidir (`message`, `@NotBlank @Size(max=1000)`). Əvvəlcədən təyin olunmuş səbəblər
(spam, fırıldaqçılıq və s.) backend-də mövcud deyil.

---

## 2. REST API

| Metod | Path | Auth | Təyinat |
|---|---|---|---|
| POST | `/api/cars/{carId}/reports` | **login tələb olunur** (anonim YOX) | Şikayət yaradır, 204 qaytarır |

`ListingReportService.report()` — elanı tapır (yoxdursa `404 CAR_NOT_FOUND`), mesajı `trim()`
edib saxlayır. **Heç bir dublikat/rate-limit yoxlaması yoxdur** — eyni istifadəçi eyni elana
istədiyi qədər şikayət yaza bilər.

---

## 3. Admin baxış axını

**2026-08-18-də quruldu.** `ListingReportService.listAll(Pageable)`/`count()`/`dismiss(id)` +
`AdminController` §"LISTING REPORTS" (`GET /api/admin/listing-reports`, `/count`,
`DELETE /{id}`), yeni `reports.read`/`reports.delete` icazələri (`V68` — Super Admin və Moderator
rollarına verilib). Admin panelində `apps/admin/src/modules/reports/views/ReportsView.tsx` —
cədvəl (elan, şikayətçi, mesaj, tarix) + detal modalı + "Bağla" əməliyyatı, sidebar-da "Şikayətlər"
(`/reports`, `reports.read` icazəsi ilə gated).

**Qəsdən sadə saxlanılıb — status sütunu YOXDUR:** "Bağla" düyməsi sətri sadəcə silir
(`listingReportRepository.deleteById`), ayrıca "OPEN"/"RESOLVED" state machine-i yoxdur. Kiçik,
işlədikcə boşalan bir növbə üçün bu kifayətdir; həcm böyüsə status sütunu əlavə etmək ayrıca
qərar/tapşırıqdır.

Elana avtomatik təsir (gizlətmə, moderasiyaya göndərmə) **hələ yoxdur** — admin şikayəti oxuyub
lazım gələrsə əlanı əl ilə (mövcud approve/reject/archive endpoint-ləri ilə) idarə edir. Hesab
silinəndə şikayətlərin təmizlənməsi əvvəlki kimi qalır
(`UserDataDeletionService.purgeUserData` → `listingReportRepository.deleteByReporterId`, bax
`ACCOUNT.md` §3).

---

## 4. Frontend

`apps/public/src/modules/cars/components/ReportListingButton.tsx` +
`ReportListingModal.tsx` — 500 simvollu mətn sahəsi olan real modal. Giriş etməmiş ziyarətçi
üçün əvvəlcə OTP tez-giriş axını işə düşür (`write → auth → done`), sonra eyni `POST` çağırılır.
**Bu, mailto linki DEYİL — real API çağırışıdır.**

**Diqqət — hazırda İCTİMAİ SƏHİFƏDƏ GÖRÜNMÜR.** `ListingDetailActions.tsx`-də (elan detal
səhifəsinin əməliyyat düymələri) `<ReportListingButton>` **qəsdən şərh halına salınıb**:

```tsx
// TODO: re-enable once SMS/OTP is production-ready — the report flow's guest
// path depends on it. See ReportListingButton / ReportListingModal.
// import { ReportListingButton } from './ReportListingButton';
```

Yəni bu, sənədin əvvəlki versiyasında yanlış təqdim etdiyim kimi "canlı, işlək, sadəcə admin-i
görməyən" bir flow deyil — **istifadəçi hazırda bu düyməni ümumiyyətlə görmür**, çünki qonaq
(login etməmiş) axını SMS/OTP-nin production-a hazır olmasından asılıdır (bax `MASTER.md`
TODO-1 — SMS provider hələ seçilməyib/test edilməyib). Backend endpoint-i (`POST
/api/cars/{carId}/reports`) özü işləkdir və birbaşa çağırılsa cavab verər, sadəcə normal UX
yolu ilə heç kim ora çata bilmir.

---

## 5. Test örtüyü

**2026-08-18-də bağlandı.** `backend/src/test/java/com/cars/report/ListingReportServiceIntegrationTest.java`
— 9 test, real DB-yə qarşı: `report()` (yaratma, trim, 404, çox-şikayətçi), `listAll`/`count`/
`dismiss` (admin növbəsi, 404 dismiss-də), `deleteByReporterId`.

---

## 6. TODO — gələcək tapşırıqlar (hazırda təcili DEYİL, bax §4)

Bu modul hələ istifadəçiyə göstərilmir (`ReportListingButton` şərh halındadır, SMS/OTP
production-a hazır olmasını gözləyir — `MASTER.md` TODO-1). §3/§5-dəki əsas boşluqlar
(admin baxış axını, test örtüyü) artıq bağlanıb — **düymə geri açılmazdan əvvəl** qalan yeganə
maddə:

- [x] Admin-in şikayətlərə baxa biləcəyi bir növbə/UI — 2026-08-18-də quruldu, bax §3.
- [x] Backend test örtüyü — 2026-08-18-də bağlandı, bax §5.
- [ ] SMS/OTP production-a hazır olmalıdır ki, qonaq (login etməmiş) axını işləsin
  (`MASTER.md` TODO-1) — bu, bu modulun deyil, auth-un məsuliyyətindədir.
