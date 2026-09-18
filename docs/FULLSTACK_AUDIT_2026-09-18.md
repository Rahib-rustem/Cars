# Full-Stack Deep Audit — 2026-09-18

> Bütün monorepo (mobile + public web + admin + backend + shared packages/cross-platform
> parity) üzrə 5 paralel audit-in nəticəsi, sahibin qərarları ilə birlikdə. Məqsəd: gələcək
> mərhələlərdə "bunu artıq tapmışdıq" deyə itirilməsin — hər tapıntı öz statusu ilə (həll
> edildi / təsdiqləndi düzgündür / təxirə salındı) qeyd olunur.

---

## 0. Qərarlar (sahibdən, 2026-09-18)

1. **Telegram — silinməsi planlaşdırılmışdı, SONRA GERİ ALINDI.** "Telegram silinəcək" qərarı
   verildi, kodda tam silinməyə başlanıldı (backend `com.cars.telegram` paketi,
   `OtpService`/`AuthService`-dəki Telegram-first sıra, `SecurityConfig` webhook permit/CSRF
   exemption, `users.telegram_chat_id` sütunu üçün migration, frontend "Telegram-ı bağla" UI-ı
   + i18n açarları, docs), sonra **eyni turda** "telegram və whatsap editlərini undo et, onlar
   müzakirə edilir, gələcəkdə onlarla bağlı işlər görüləcək" deyilərək **hər şey geri qaytarıldı**
   (`git checkout --`). **Cari vəziyyət: Telegram kodda olduğu kimi qalır, HEÇ NƏ silinməyib.**
   Kök səbəb (webhook-un autentifikasiyasız olması, hesab ələ keçirmə riski — bax §3.1) həll
   edilməyib, sadəcə müzakirəyə saxlanılıb.
2. **WhatsApp** — hələ müzakirə mövzusudur, toxunulmayıb.
3. **"Etibarlı satıcı" ictimai nişanı** — məhsul kimi mövcud deyil və qurulmayacaq. Amma
   **user-səviyyəli `trusted`/`listing_trust` bayrağı** (bütün istifadəçilərdə, default false/
   UNTRUSTED, yalnız admin dəyişə bilər) artıq mövcuddur və AI avtomatik-moderasiya qapısı üçün
   istifadə olunur (`users.listing_trust`, bax `LISTINGS.md` §4) — bu, toxunulmadı, artıq
   düzgün işləyir.
4. **Dealer-in `verified` bayrağının özü-özünə (self-service) veriləbilməsi — DÜZƏLDİLDİ.**
   `DealerSalonService.markActive()` dealer sadəcə öz salonunu aktivləşdirəndə (`activate()`)
   admin iştirakı olmadan `verified=true` qoyurdu — bu, admin-yalnız trust-review sistemi ilə
   (`approve()`/`adminMarkReady()`) qarışırdı. `markActive()`-dən `setVerified(true)` çağırışı
   çıxarıldı; trust flag indi YALNIZ admin-in `approve()`/`adminMarkReady()` yolu ilə qoyulur.
   Testlər uyğunlaşdırıldı (`DealerSalonServiceTest`, `BusinessApplicationServiceTest`).
5. **Admin panelin "trust verify" düyməsi (tier seçimsiz, təsdiqsiz)** — ayrıca admin audit-inə
   saxlanılır (bax §5, aşağı). Kod dəyişikliyi edilmədi.
6. **Edit-listing-də marka/model dəyişdirilə bilməməsi — BUG DEYİL, qəsdəndir.** Audit bunu
   type/DTO uyğunsuzluğu kimi tapmışdı (`Car` tipində `makeId`/`modelId` yoxdur), amma bu,
   məhsul qaydasıdır: elanın əsas hissəsini (marka/model) redaktə etmək başqa elan paylaşmaq
   deməkdir, yalnız əhəmiyyətsiz hissələr redaktə edilə bilər. **Kodda dəyişiklik edilmədi.**
   Ayrıca qeyd: mesajlaşma (chat) funksiyası gələcəkdə Avtosalonlar üçün veb+app-da aktivləşəcək
   — müzakirə ediləcək, bax `docs/project-chat-revival` (memory) / §2.3 aşağıda.
7. **Web-də WhatsApp-a göndərilən hazır mesajın yalnız Azərbaycanca hardcode olması** — WhatsApp
   müzakirəsi ilə birlikdə **təxirə salındı** (əvvəlcə "fix edək" deyilmişdi, sonra WhatsApp-la
   bağlı hər şeylə birlikdə geri çəkildi). Kod dəyişikliyi edilmədi.
8. **Admin panel** — ayrıca, gələcək bir audit mövzusudur. Bu turda admin-ə aid HEÇ BİR
   tapıntıya görə kod dəyişikliyi edilmədi (bax §5 — tam siyahı orada saxlanılır).

**Bu turda edilən yeganə kod dəyişikliyi:** §0.4 (`DealerSalonService.markActive()` fix).

---

## 1. Mobile app (Flutter) — tapıntılar

### Funksional bug-lar
- `managed_listing_card.dart:95-129` — yalnız Sil düyməsi busy spinner göstərir; Redaktə/İrəli
  çək/Satıldı sadəcə boz olur, spinner yoxdur → yavaş bağlantıda "heç nə olmadı" hissi.
- `profile_screen.dart:218-258` (`_DealerIdentityCard`) — biznes tipi (`SHOWROOM`/`IMPORTER`)
  hardcode "Avtosalon" yazılır, backend-dən gələn real `businessType` heç vaxt oxunmur; yalnız
  `businessTypeShowroom` i18n açarı var, `businessTypeImporter` yoxdur.

### UI/UX və Estetik
- Dashboard və "Elanlarım"-da `_StatusChip` iki yerdə demək olar eyni kod kimi təkrarlanıb,
  rəngsizdir (status arasında fərq oxumaq üçün yalnız mətnə baxmaq lazımdır).
- `listing_card_badges.dart:144` — hardcoded `BorderRadius.circular(6)`, design-token-dan kənar
  (`AppRadii.sm=8` olmalıydı).
- `app_shell.dart:39-46` — boş, heç nə etməyən `didUpdateWidget`/`didChangeDependencies`
  override-ları, silinməlidir.
- `notifications_list_providers.dart:31-42` — `notificationsUnreadBadgeControllerProvider`
  `.select()` əvəzinə tam session-u watch edir (hazırda zərərsiz, gələcəkdə lazımsız refresh
  riski).

### Test coverage
- Login-resume axınları (`InquiryStartButton`, `CatalogReportAction`, `FavoriteButton`-un
  retry məntiqi) test edilməyib.
- Dashboard, Business, Legal feature-ları nisbətən az test olunub.

**Yoxlanıldı və TƏMİZ çıxdı:** bu sessiyada düzəldilmiş login-resume bug-ı BAŞQA heç bir
ekranda təkrarlanmır (Dashboard/Salon/Profile/Business/ListingForm hamısı düzgündür).

---

## 2. Public web (Next.js) — tapıntılar

### Funksional bug-lar
- `apps/e2e/tests/public/inquiry.spec.ts` — artıq mövcud olmayan "Mesaj" düyməsini axtarır
  (chat WhatsApp-a keçəndə silinib, commit `8930f7c9`). CI-də sınıqdır və ya sıradan çıxarılıb.
- `ContactSellerSection.tsx:72` — WhatsApp-a göndərilən hazır mesaj yalnız Azərbaycanca
  hardcode (§0.7-də təxirə salındı).
- Chat/inquiry alt-sistemi (`BuyerInquiriesView.tsx`, `InquiryChatPanel.tsx` və s., 1500+ sətir)
  marşrutdan silinib (redirect stub), amma hələ kodda qalır və 12san-lıq polling işlədir —
  gələcək "Avtosalonlar üçün mesajlaşma aktivləşdirmə" (§0.6) planına uyğun, saxlanılmalıdır,
  amma sınıq e2e testi kimsə "düzəltməsin" deyə qeyd olunmalıdır.

### UI/UX
- Mobil veb-də "nömrəni göstər" sonra rəqəm heç yerdə çap olunmur (yalnız Zəng/WhatsApp
  düymələri) — `ContactSellerSection.tsx:104`, `InquiryChatPanel.tsx:199`. Qəsdən ola bilər,
  təsdiqlənməyib.

### Test coverage
- e2e yoxdur: şikayət (report-listing), elan "irəli çək" (bump), VIN axtarışı, diler
  kataloqu/detalı, hesab profili redaktə/email-təsdiq/hesab-silmə, "Elanlarım" status
  filtrləri.

**Yoxlanıldı və TƏMİZ çıxdı:** i18n açar sayı (az/en/ru, 1608 açar) tam üst-üstə düşür;
save/bookmark adı dəyişikliyi düzgün; report-listing copy hər iki platformada uyğundur.

---

## 3. Admin panel — tapıntılar (kod dəyişikliyi edilmədi, §0.8)

### Təhlükəsizlik/icazə
1. `DealerFormModal.tsx:344,672-676` — "trust verify" düyməsi tier seçimsiz, təsdiqsiz,
   birbaşa `TIER_2` təyin edir.
2. `dealersApi.ts:113-134,247-249` — `getVerificationRequests`/`approve/rejectVerificationRequest`
   heç yerdən çağırılmır (ölü kod) — ayrı, unudulmuş trust-review növbəsi.
3. `DealersView.tsx:628-650` — cədvəl yalnız `salonStatus`-u göstərir, `verified` bayrağı
   görünmür — admin bir baxışdan kim həqiqətən trust-verified olduğunu görə bilmir.

### Funksional
4. `DealersView.tsx:710-717` (`handleDisable`), `UsersView.tsx:46-52` (ban) — təsdiqsiz,
   birbaşa klik ilə canlı hesabı bloklayır (digər "delete" əməliyyatlarında təsdiq var, burada
   yoxdur — uyğunsuzluq). **Ətraflı izah**: bax §4 aşağıda.
5. `BusinessApplicationsView.tsx:452` — "approve" düyməsi təsdiqsiz, birbaşa dealer hesabı
   yaradır (reject-də ≥10 simvol səbəb tələbi var, approve-da heç nə yoxdur).
6. `AiControlView.tsx:36-48` — backend-də real effekti olmayan AI toggle-ları hələ redaktə
   edilə bilən görünür (yalnız kiçik narıncı badge xəbərdarlıq).
7. `DealersView.tsx:487-522` — reviews-queue sorğusu uğursuz olanda səssiz köhnə/bərpa
   edilmiş data ilə fallback edir, admin-ə heç bir xəta göstərilmir.

### UI/UX
8. Approve/reject/ban/edit hamısı sadə icon-düymə, vizual ağırlıq fərqi yoxdur (geri dönməz
   əməliyyat ilə "bax" arasında fərq görünmür).
9. Status badge rəngləri hər view-də ayrıca, sərbəst seçilir (paylaşılan rəng-xəritəsi yoxdur).

### Test coverage
10. Cəmi 3 test faylı bütün admin panel üçün — ban/delete/approve/verify kimi bütün geri
    dönməz əməliyyatlar test edilməyib. **Ən böyük risk sahəsi.**

### Kod sağlamlığı
11. `dealersApi.ts`-də iki paralel verification konsepti (#2-nin dublikatı).
12. `RolesView.tsx`/`AdminUsersView.tsx` digər view-lardan fərqli olaraq per-action
    `PermissionGate` istifadə etmir (yalnız route-level icazəyə güvənir).

---

## 4. §3.4-ün ətraflı izahı (sahib "anlamadım, izah et" dedi)

Audit-in tapdığı iki AYRI şey var, ikisi də "təsdiqsiz destruktiv klik" formasındadır:

- **Ban/disable** (`DealersView.tsx`/`UsersView.tsx`): artıq mövcud olan bir dealer/user
  hesabını **söndürür** (login/görünürlük itir). Bu, real, mövcud bir funksiyadır (istismarçı
  sui-istifadə edəndə istifadə olunur) — problem funksiyanın özü deyil, sadəcə "əminsiniz?"
  sualının olmamasıdır. Digər cədvəllərdəki "sil" düymələrində bu sual var, ban/disable-də yoxdur.
- **Approve (Business Application)** (`BusinessApplicationsView.tsx`): bir istifadəçinin
  "dealer olmaq" ərizəsini təsdiqləyir, bununla YENİ dealer hesabı yaradılır — bu da real,
  qəsdən qurulmuş bir axındır (Business Application axını elə buna görə mövcuddur). Problem
  yenə eynidir: təsdiq sualı yoxdur, bir səhv klik dərhal (geri qaytarıla bilməyən) nəticə verir.

Yəni **heç bir funksiya "yoxdur/silinməli deyil"** — hər ikisi məqsədli, mövcud işlərdir.
Tapıntı sırf **UI təhlükəsizlik toru** (confirm dialoqu) əskikliyidir, "delete" düymələrində
olub bunlarda olmaması bir ardıcıllıq boşluğudur. Bu, §0.8-ə əsasən **admin audit mərhələsinə**
saxlanılır, kod dəyişikliyi edilmədi.

---

## 5. Backend (Java/Spring) — tapıntılar

### Təhlükəsizlik
1. **Telegram webhook-da autentifikasiya yoxdur** (`TelegramWebhookController.java`) —
   saxta `contact.userId==from.id` payload-u ilə istənilən telefon nömrəsi hücumçunun chat
   ID-sinə bağlana bilər → OTP oğurlanması / hesab ələ keçirmə. **Həll edilmədi** — §0.1-ə
   əsasən silinmə cəhdi geri qaytarıldı, kök səbəb açıq qalır.
2. **WhatsApp webhook POST-da signature yoxlaması yoxdur** — aşağı təsirli (heç nə buna
   güvənmir hələ), amma açıq qapı + log-injection riski. Toxunulmadı (§0.2).
3. **Dealer `verified` bayrağının self-service verilməsi** — **DÜZƏLDİLDİ** (§0.4).
4. Admin `disableDealer`-dan sonra dealer özü yenidən "activate" edib özünü "verified" edə
   bilirdi — **§0.4-ün fix-i ilə eyni zamanda həll olundu** (`markActive()` artıq heç vaxt
   `verified` təyin etmir).

### API dizaynı
5. Mobile və "legacy" web API-ları eyni domeni (favorites, inquiries, dealer profili) ayrı-ayrı
   controller-lərlə təkrarlayır — hər yeni endpoint-də ownership məntiqinin unudulma riski
   (hazırda hər ikisi düzgündür, drift riski qalır).

### Test coverage
6. `whatsapp` paketi 0 test, `favorite` paketi 1 test.

**Yoxlanıldı və TƏMİZ çıxdı:** `SecurityConfig` əsasən yaxşı qurulub (fail-closed defaults,
düzgün CSRF), OTP rate-limit/lockout düzgün, heç bir IDOR tapılmadı, `GlobalExceptionHandler`
real səbəbi udmur.

---

## 6. Shared packages / cross-platform parity — tapıntılar

### Type/contract uyğunsuzluqları
1. `packages/types` `Car` tipində `makeId`/`modelId` yoxdur (backend `CarResponse`-də var) —
   **BUG DEYİL, işə salınmadı** (§0.6 — edit-listing-də marka/model dəyişdirilməməlidir, bu
   tapıntının "düzəlişi" əslində məhsul qaydasını pozardı).
2. `NotificationCategory` tipi backend-in `DEALER_PROFILE_CHANGE_APPROVED` dəyərini əhatə
   etmir — kiçik, gələcək risk.

### i18n boşluqları
3. **36 açar Azərbaycanca tərcümə edilməyib, İngiliscə qalıb** (`car.status`, `video`,
   `Sedan`, `min`, `Offline` və s. — bir qismi ictimai səhifələrdədir, admin-only deyil).
   RU dilində bunlar tərcümə olunub, AZ-da olunmayıb.
4. "Verified/təsdiqlənmiş" 3 fərqli sözlə ifadə olunur (web: "Doğrulanmış", mobil dealer:
   "Təsdiqlənmiş diler", VIN: "yoxlanılıb"/"təsdiqlənib").
5. "Bu elan satılıb" (mobile, birbaşa) vs "Bu elan aktual deyil" (web, yumşaq) — ton fərqi.

### packages/ui kod sağlamlığı
6. `Input`/`Select`/`FloatingLabelInput`/`FloatingLabelSelect` xəta olanda border rəngini
   dəyişmir (yalnız kiçik qırmızı mətn).
7. 3 üst-üstə düşən select komponenti (`Select`, `FloatingLabelSelect`, `SearchableSelect`).

### e2e boşluqları
8. Bildiriş mərkəzi, admin moderasiya axını, auth/OTP UI (yalnız proqramatik shortcut var) —
   sıfır e2e əhatəsi.

**Yoxlanıldı və TƏMİZ çıxdı:** save/bookmark adı hər iki platformada düzgün landed; "report
listing" copy-si uyğundur.

---

## 7. Növbəti mərhələ üçün açıq qalanlar (heç nə edilməyib)

- Telegram webhook autentifikasiya boşluğu (kritik, amma §0.1-ə görə müzakirədə).
- WhatsApp webhook signature yoxlaması (§0.2, müzakirədə).
- WhatsApp mesajının i18n-ə keçirilməsi (§0.7, WhatsApp ilə birlikdə təxirə salınıb).
- **Admin panel — bütün 12 tapıntı** (§3), ayrıca audit gözləyir.
- AZ dilindəki 36 tərcümə edilməmiş açar (§6.3).
- "Verified" sözünün 3 platformada fərqli tərcüməsi (§6.4).
- Mobile: busy-spinner, DealerIdentityCard businessType bug-ı, status chip duplikasiyası,
  design-token drift, dead `app_shell.dart` override-ları (§1).
- Web: sınıq `inquiry.spec.ts`, "nömrəni göstər" mobil-web davranışı (§2).
- Test coverage boşluqları — bütün platformalarda (§1,§2,§3.10,§5.6,§6.8).
- `packages/types`-in `NotificationCategory` uyğunsuzluğu (§6.2).
- `packages/ui`-nin form error-border və select-dublikasiyası (§6.6-7).
