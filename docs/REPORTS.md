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

## 3. Admin baxış axını — **YOXDUR**

`com.cars.admin` paketində `ListingReport`/`listing_reports` sözünə heç bir istinad tapılmadı.
Yəni:

- Şikayətlərə baxmaq üçün admin endpoint-i/UI-si **yoxdur**.
- Şikayəti "həll edilib" kimi işarələmək, elana avtomatik təsir (gizlətmə, moderasiyaya
  göndərmə) **yoxdur**.
- Şikayətlər sadəcə cədvəldə yığılır, yeganə kod-səviyyəli təması hesab silinəndə
  (`UserDataDeletionService.purgeUserData` → `listingReportRepository.deleteByReporterId`) baş
  verir (bax `ACCOUNT.md` §3).

Bu, **real, açıq bir boşluqdur** — istifadəçi şikayət göndərir, heç kim onu görmür.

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

**Sıfır.** `ListingReportService`/`ListingReportController` üçün heç bir backend test
tapılmadı, `backend/src/test/java/com/cars/report/` qovluğu mövcud deyil.

---

## 6. TODO — gələcək tapşırıqlar (hazırda təcili DEYİL, bax §4)

Bu modul hələ istifadəçiyə göstərilmir (`ReportListingButton` şərh halındadır, SMS/OTP
production-a hazır olmasını gözləyir — `MASTER.md` TODO-1). Ona görə aşağıdakılar **indi həll
edilməli bug deyil, düymə geri açılmazdan ƏVVƏL görülməli gələcək tapşırıqlardır**:

- [ ] Admin-in şikayətlərə baxa biləcəyi bir növbə/UI qurulmalıdır (yeni `reports.read`/
  `reports.manage` icazəsi ilə, `ADMIN.md` §1-dəki nümunəyə uyğun) — **`ReportListingButton`
  geri açılmazdan əvvəl mütləq hazır olmalıdır**, əks halda eyni səssiz boşluq təkrarlanar.
- [ ] Backend test örtüyü sıfırdır — `feedback-strict-test-coverage` standing qaydasına görə,
  düymə geri açılanda test də yazılmalıdır.
