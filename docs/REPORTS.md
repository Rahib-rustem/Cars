# Reports — Elan Şikayətləri

> Kodla doğrulanıb: `backend/src/main/java/com/cars/report/` +
> `backend/src/main/java/com/cars/mobile/MobileListingController.java` (`report()`), Flyway
> `V57__listing_reports.sql`, web `ReportListingButton.tsx`/`ReportListingModal.tsx`, mobil
> `apps/mobile/lib/src/features/catalog/presentation/detail/widgets/catalog_report_action.dart`.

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
| POST | `/api/cars/{carId}/reports` | **login tələb olunur** (anonim YOX) | Web — şikayət yaradır, 204 qaytarır |
| POST | `/api/mobile/v1/listings/{id}/reports` | **Bearer JWT tələb olunur** | Mobil app — eyni servisi çağırır, 204 qaytarır |

Hər iki endpoint eyni `ListingReportService.report()`-ə gedir (ayrıca mobil-only servis/məntiq
yoxdur) — elanı tapır (yoxdursa `404 CAR_NOT_FOUND`), mesajı `trim()` edib saxlayır. Mobil
endpoint istənilən elanı (təkcə çağıranın öz elanını yox) şikayət edə bilir, `MobileListingController`
digər `/listings/**` (satıcının öz elanları) endpoint-ləri ilə eyni controller-də yaşasa da. **Heç
bir dublikat/rate-limit yoxlaması yoxdur** — eyni istifadəçi eyni elana istədiyi qədər şikayət
yaza bilər (hər iki kanalda).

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

### Web

`apps/public/src/modules/cars/components/ReportListingButton.tsx` +
`ReportListingModal.tsx` — 500 simvollu mətn sahəsi olan real modal, `ListingDetailActions.tsx`-də
(elan detal səhifəsinin əməliyyat düymələri) **aktiv, görünən düymə**. Addımlar: `write → auth →
done` — əvvəlcə mesaj yazılır, "Göndər" basılanda YALNIZ giriş edilməyibsə (login-lisə birbaşa
göndərilir) eyni modal daxilində OTP tez-giriş addımı açılır (`OtpAuthFlow`), təsdiqdən sonra
avtomatik göndərilir. **Bu, mailto linki DEYİL — real API çağırışıdır.**

### Mobil app

`CatalogReportAction`/`_ReportListingSheet` (`catalog_report_action.dart`) — elan detal
səhifəsində, satıcı kartının altında balaca bayraq ikonlu mətn düyməsi. Web ilə **eyni sıra**:
sheet birbaşa mesaj formasına açılır (giriş yoxlanışı əvvəlcədən YOXDUR), "Göndər" basılanda
login deyilsə eyni sheet daxilində inline OTP addımı (`OtpFlowBody` — paylaşılan komponent,
başqa yerlərdə də istifadə olunur) göstərilir, təsdiqdən sonra avtomatik göndərilir. Sağ yuxarı
küncdə explicit bağlama (X) düyməsi var — sheet klaviatura açıqkən bütün hündürlüyü tutduğu üçün
default tap-outside/drag-to-dismiss kifayət deyildi.

---

## 5. Test örtüyü

**2026-08-18-də bağlandı.** `backend/src/test/java/com/cars/report/ListingReportServiceIntegrationTest.java`
— 9 test, real DB-yə qarşı: `report()` (yaratma, trim, 404, çox-şikayətçi), `listAll`/`count`/
`dismiss` (admin növbəsi, 404 dismiss-də), `deleteByReporterId`.

**Mobil endpoint (2026-09-11):** `MobileListingControllerTest` — `report()`-in paylaşılan
servisə düzgün delegasiya etdiyini və authentication tələb etdiyini yoxlayan 2 test. Mobil
widget tərəfi: `catalog_detail_screen_test.dart`-da `group('report listing')` — boş mesaj bloku,
uğurlu göndərmə, uğursuz göndərmə, anonim istifadəçinin write→auth→done ssenarisi, bağlama
düyməsi (5 test).

---

## 6. TODO — gələcək tapşırıqlar

Web-də düymə **artıq aktivdir** (əvvəlki versiyada şərh halında idi, SMS/OTP production-a hazır
olana qədər gizlədilmişdi — indi geri açılıb). Mobil app-a da eyni funksionallıq əlavə olundu
(2026-09-11). §3/§5-dəki əsas boşluqlar (admin baxış axını, test örtüyü) bağlıdır:

- [x] Admin-in şikayətlərə baxa biləcəyi bir növbə/UI — 2026-08-18-də quruldu, bax §3.
- [x] Backend test örtüyü — 2026-08-18-də bağlandı, bax §5.
- [x] Web düyməsi geri açıldı, SMS/OTP-dən asılı olmayaraq (qonaq axını login-i inline istəyir).
- [x] Mobil app-a şikayət funksiyası əlavə olundu — bax §2, §4.
- [ ] Dublikat/rate-limit yoxlaması yoxdur (hər iki kanalda) — hələ prioritet deyil, həcm
  böyüsə nəzərdən keçirilməlidir.
