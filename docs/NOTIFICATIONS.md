# Bildiriş Strategiyası — SMS / Email / In-App

> Bu sənəd 2026-07-31 tarixli müzakirə zamanı qəbul edilmiş qərarları qeyd edir: hansı hadisə
> hansı kanaldan gedir, niyə, və hələ görülməmiş işlər. Kod hələ tətbiq edilməyib — bu, qərar
> sənədidir (bax: aşağıdakı TODO bölməsi).

---

## 1. Auth — dəyişən və dəyişməyən

- **Buyer login/qeydiyyat**: SMS OTP (mövcud, dəyişmir — `docs/AUTH.md` §2). Password heç vaxt
  olmayıb, ona görə "parolu unutdum" axını buyer üçün lazım deyil və yoxdur.
- **Dealer/Admin login**: email + password + reset **saxlanılır, dəyişmir** (`docs/AUTH.md` §3–4).
  Bu sənəddəki qərarlar yalnız buyer/seller-tərəfli bildirişlərə aiddir — dealer/admin auth-a
  toxunmur.

## 2. Kanal seçimi prinsipi

| Kanal | Nə vaxt | Qeyd |
|---|---|---|
| **In-app** (WebSocket + `notifications` cədvəli) | Həmişə, hər hadisə üçün | Pulsuz, kontakt məlumatından asılı deyil, artıq tam işləkdir (`docs/REALTIME.md`) |
| **Email** | Elanın nəticəsi (təsdiq/rədd) — yalnız `emailVerified=true` olanlara | Ucuz (~$0.0001/email), amma hər userdə yoxdur |
| **SMS** | Yalnız OTP login/qeydiyyat | Bahalı (AZ-da ~€0.12–0.25/mesaj — aşağıya bax), yalnız kritik yolda |

## 3. Elan (Listing) Bildirişləri — Qərar

| Hadisə | Kanal | Səbəb |
|---|---|---|
| Elan yaradıldı / edit olundu (PENDING_REVIEW-a düşdü) | in-app yalnız | İstifadəçi bunu birbaşa UI-da görür, ayrıca bildirişə ehtiyac yoxdur |
| Elan təsdiqləndi (ACTIVE) | in-app + email (varsa) | Nəticə — istifadəçi appdan uzaqda ola bilər |
| Elan rədd edildi (REJECTED) | in-app + email (varsa) | Səbəblə birgə, sual veriləcək hadisədir |
| "Əlavə yoxlamadadır" (`listingNeedsManualReview`) | in-app yalnız | Ara status, nəticə deyil |

**Kod tərəfi**: Edit eyni pipeline-ı işlədir (`CarService.updateCar` → `moderateAfterSubmitAsync` →
`ListingModerationService`), yəni `NotificationService.carApproved()` və `carRejected()`-ə email
əlavə etsək, həm create, həm edit ssenarisini avtomatik örtür — ayrıca kod lazım deyil.

**Admin: gömrük tarifləri (2026-10-18)** — yeni kateqoriya `CUSTOMS_RATE_CHANGE`, bütün aktiv
adminlərə in-app + push: (a) DGK kalkulyatorunun gündəlik benchmark nəticələri dəyişəndə
(`customsRateChangeAlert`), (b) DGK API tam əlçatmaz olanda və bərpa olunanda — hər keçiddə bir
dəfə, hər gün yox (`customsApiStatusAlert`). Mətnlər digər backend bildirişləri kimi yalnız AZ-dır.
Bax [`CUSTOMS.md`](./CUSTOMS.md) §4.

**SMS bu axın üçün işlədilmir** — email-i olmayan istifadəçi yalnız in-app bildiriş alır, əlavə
SMS xərci yoxdur. (Elan bildirişləri OTP-dən fərqli olaraq blocking/kritik deyil.)

## 4. Email — məcburi yoxsa optional?

**Qərar: optional.** Elan yaradarkən email tələb olunmur; istifadəçi istəyə bağlı profilə daxil
olub özü əlavə edə bilər.

**Səbəb**:
- Login-i OTP-yə keçirmə məqsədi email-i olmayanları da buraxmaq idi — elan yaradanda email-i
  məcburi etmək elə həmin insanları platformanın əsas dəyər-yaradan addımında bloklayar.
- Məcburi sahə → fake/don't-care email-lər (form keçmək üçün) → bounce → ZeptoMail/SES sender
  reputasiyası zədələnir → HƏTTA real email-i olanlara da çatan mesajlar spam-a düşməyə başlaya
  bilər. Optional + yalnız `emailVerified=true`-ya göndərmək bu riski aradan qaldırır.

**2026-08-18-də bağlandı** — bax §4.1, kod axını tikilib.

### 4.1 Email verifikasiyası (quruldu, 2026-08-18)

- **Mexanizm**: link yox, **6 rəqəmli kod** — `OtpService`-dəki phone-OTP pattern-i ilə eynidir
  (kod DB-də hash-lənmiş saxlanır, expiry 15 dəq, max 5 cəhd). Ayrı cədvəl/servis:
  `EmailVerificationCode`/`EmailVerificationRepository`/`EmailVerificationService`
  (`backend/src/main/java/com/cars/account/`, `V69__email_verification_codes.sql`).
  Kod `EmailService.sendEmailVerificationCode()` ilə göndərilir (ZeptoMail SMTP, `EMAIL_ENABLED`
  gate-i eyni).
- **API**: `POST /api/account/email/verify/send` (204), `POST /api/account/email/verify/confirm`
  (body `{code}`, qaytarır yenilənmiş `AccountSummaryResponse` — yeni `emailVerified` sahəsi ilə).
  Rate-limit: 10 dəqiqədə max 3 göndəriş (OTP ilə eyni ədəd). Artıq təsdiqlənmiş email üçün
  həm send, həm verify `EMAIL_VERIFICATION_ALREADY_VERIFIED` ilə rədd edilir.
- **Profil UX** (`apps/public/.../BuyerProfileView.tsx`): email sahəsi saxlanılıbsa (draft deyil),
  status bloku göstərilir — təsdiqlənibsə yaşıl "Təsdiqlənib" nişanı, deyilsə "Kod göndər" düyməsi
  + inline 6-rəqəmli kod inputu + "Təsdiq et"/"Yenidən göndər". Test: 11 backend inteqrasiya testi
  (`EmailVerificationServiceIntegrationTest`).
- **Hələ tikilməyib (kiçik UX cilası, ayrı tapşırıq):** email sahəsi tamamilə BOŞ olanda
  ayrıca dismissable "Email əlavə et ki, bildiriş al" bannerı; elan yaradıldıqdan sonrakı
  "email əlavə etməmisiniz" qısa qeydi. Bunlar nudge-səviyyəli UX-dir, əsas verifikasiya axınına
  bağlı deyil.

## 5. SMS provider

**Status: seçilməyib, araşdırma davam edir.**

AZ-a real bağlantısı olan namizədlər (Azercell/Bakcell/Nar birbaşa dəstəyi elan edilib):
Vonage, Messaggio, D7 Networks, EasySendSMS. AWS SNS hazırda OTP üçün işlədilir, amma AZ üçün
rəsmi sənədləşmiş dəstəyi yoxdur — **prod-a buraxmadan əvvəl real nömrələrə test göndərişi
lazımdır**.

### Qiymət arayışı (2026)

| Operator | ~Qiymət/SMS |
|---|---|
| Bakcell | €0.12 |
| Nar Mobile | €0.12–0.25 |
| Azercell | €0.19–0.25 |
| Fonex/Naxtel | €0.20–0.25 |

Azərbaycan hərfləri (ə, ğ, ş, ç, ö, ü) SMS-i Unicode kodlaşdırmaya keçirir → limit 160-dan
70 hərfə düşür → uzun mətn 2-3 hissəyə bölünüb 2-3x qiymətə düşə bilər. OTP mətni qısa
saxlanmalıdır (rəqəm + 1 cümlə).

### Email qiyməti (müqayisə üçün)

Amazon SES: $0.10/1000 email. Zoho ZeptoMail: bənzər səviyyədə, limitsiz (Zoho Mail — adi
mailbox — transactional göndəriş üçün Zoho tərəfindən tövsiyə olunmur, ZeptoMail ayrıca məhsuldur).

## 6. Email provider

**Zoho Mail** — komandanın öz poçtu üçün (info@, support@), alınıb, konfiqurasiya ediləcək.
**Zoho ZeptoMail** — tətbiqin avtomatik göndərdiyi bütün email-lər üçün (bu sənəddəki hadisələr).
İkisi qarışdırılmamalıdır — Zoho Mail-i SMTP ilə tətbiqə bağlamaq həcm artanda hesabı risk altına
qoyar.

**Kod tərəfi (2026-07-31 tamamlandı)**: `EmailService` artıq AWS SES yox, ZeptoMail-in REST
API-si (`POST https://api.zeptomail.com/v1.1/email`, `Authorization: Zoho-enczapikey <token>`)
üzərindən işləyir. `SesClient` bean-i və `ses` Maven asılılığı silindi. Qalan iş: ZeptoMail
hesabı/domeni doğrulanıb `ZEPTOMAIL_TOKEN` env-ə qoyulanda faktiki göndəriş başlayacaq — token
boşdursa (indiki hal), kod dev-dəki kimi email-i log-a yazır, sistem sınmır.

---

## 7. Dilerin həftəlik hesabatı və bildiriş ayarları (2026-11-05)

**Əvvəl:** heç bir bildirişi söndürmək olmurdu, dilerə dövri hesabat getmirdi.
**İndi:**
- Hər bazar ertəsi 09:00 (Bakı) `DealerWeeklyReportJob` hər dilerə keçən həftənin baxış, telefon
  açılışı və sorğu sayını göndərir (in-app + push, kateqoriya `WEEKLY_REPORT`, keçid `/dashboard`).
  Heç bir fəaliyyət yoxdursa göndərilmir. `app.dealer.weekly-report.enabled` (prod-da açıq).
- İlk bildiriş ayarı: `GET/PUT /api/notifications/preferences[/{category}]` (mobil:
  `/api/mobile/v1/notifications/preferences`). Yalnız konfiqurasiya olunan kateqoriyalar
  (`NotificationPreferenceService.CONFIGURABLE`) — hazırda dilerin `WEEKLY_REPORT`-u. Məcburi
  bildirişlər (elan rədd edildi, yeni sorğu və s.) söndürülmür → 400.
- E-poçtla hesabat yoxdur (sahibin defoltu; `docs/planning/dealer-growth-tasks.md` açıq sual 1).
- `TEAM_INVITATION`: salon komandasına dəvət olunan nömrənin hesabı varsa (SMS-ə əlavə olaraq) — keçid `/devet`, mobil → dəvətlər ekranı.
- `LISTING_DRAFT_EXPIRING` (xəbərdarlıq): toplu idxalın qaralaması 53 gün toxunulmayıbsa, sahibinə bir
  dəfə "N qaralama 7 gün sonra silinəcək" (keçid `/dashboard/listings?status=DRAFT`; mobil → Elanlarım) —
  [`flows/dealer-import/FLOW.md`](./flows/dealer-import/FLOW.md).

Ətraflı: [`flows/dealer-analytics/FLOW.md`](./flows/dealer-analytics/FLOW.md).

---

## TODO — hələ görülməyib

- [x] ~~`EmailService`-i SES-dən ZeptoMail-ə keçir~~ — kod tərəfi tamamlandı (2026-07-31),
  `SesClient`/`ses` asılılığı silindi. Qalan: ZeptoMail hesabı/domeni doğrulanıb `ZEPTOMAIL_TOKEN`
  təyin edilsin (§6).
- [ ] SMS provider seçimi (AWS SNS-i AZ nömrələrinə real test et, yoxsa Vonage/Messaggio-ya keç)
- [ ] Email verifikasiya axını tik: 6 rəqəmli kod (phone-OTP pattern-i ilə eyni), ZeptoMail ilə
  göndər — §4.1
- [ ] Profildə email-boş-warning bannerı + elan yaradılma ekranında qısa xəbərdarlıq notu — §4.1
- [ ] `NotificationService.carApproved()` / `carRejected()`-ə email trigger əlavə et
  (yalnız `emailVerified=true` olanlara)
- [ ] `EmailService`-i tək `sendPasswordResetEmail` metodundan generic
  `send(templateKey, to, vars)` formasına keçir
