# Diler qoşulması — axın (FLOW)

> Test halları: [`CASES.md`](CASES.md). Sahib: `dealer-agent`. Yazılıb: 2026-11-15, budaq `fix/dealer-flow-audit`.
> Audit tapıntıları (əvvəl → sonra): [`BUSINESS_FLOW.md` §16](../../BUSINESS_FLOW.md).
> Köhnə [`DEALERS.md`](../../DEALERS.md) SHOWROOM/IMPORTER bölgüsünü təsvir edir və bir neçə yerdə koddan
> fərqlidir (başında siyahı var) — aktual həqiqət bu fayldır.

Bu sənəd bir şirkətin platformaya gəlişindən salonunun canlı işləməsinə qədər bütün yolu izləyir:
müraciət → admin qərarı → salon səhifəsi → yayım → Rəsmi markalar → elanlar → komanda → alıcı
mesajları → statistika → bloklama / silmə. Hər addım real brauzerdə real salon məlumatı ilə
sınanıb: `apps/e2e/tests/public/real-dealers-onboarding.spec.ts` (6 real salon) və
`apps/e2e/tests/public/dealer-flow-audit.spec.ts` (bütün kənar hallar).

## 1. Məqsəd və sərhədlər

**Bu axın:** biznes müraciəti (`business_applications`), admin qərarı, salonun yaranması (`dealers`),
salon profili və onun yoxlanması (`salonStatus`, `profileChangeStatus`, `pending_profile`), yayım,
Rəsmi nümayəndəlik qrantları (`dealer_brand_authorizations`), dilerin elanlarındakı nişanlar
(`isOfficial`, `hasShowroom`), admin bloklama və silmə.

**Başqasınındır:**
- OTP girişi → `flows/auth` (`auth-agent`);
- komanda dəvətləri və icazə matrisi → [`flows/dealer-team`](../dealer-team/FLOW.md);
- mesajlar, mərhələ, qeyd → [`flows/dealer-inquiries`](../dealer-inquiries/FLOW.md);
- statistika → [`flows/dealer-analytics`](../dealer-analytics/FLOW.md);
- elan formu və moderasiya → `listing-agent`, `moderation-agent`;
- fayl yükləmə və bayt yoxlaması → [`flows/media`](../media/FLOW.md) (`media-agent`).

## 2. Giriş nöqtələri

| Növ | Yol | Kim |
|---|---|---|
| Web | `/avtosalonlar/qosul` → `BusinessApplicationView.tsx` | daxil olmuş BUYER (qonaq OTP ilə daxil olur) |
| Web | `/dashboard/verification` → `SalonVerificationView.tsx`; `/dashboard/verification/preview` | sahib, menecer (satıcıya bağlıdır) |
| Web | `/avtosalonlar`, `/avtosalonlar/[slug]`, `/avtosalonlar/[slug]/[make]` | hamı |
| Mobil | `business/presentation/business_application_screen.dart` | BUYER |
| Mobil | `salon/presentation/salon_screen.dart`, `salon_preview_screen.dart` | sahib, menecer |
| Mobil | `dealer/presentation/dealer_directory_screen.dart`, `dealer_detail_screen.dart` | hamı |
| Admin | `/business-applications` → `BusinessApplicationsView.tsx` | ADMIN |
| Admin | `/avtosalonlar` → `DealersView.tsx` (cədvəl, «Baxış» yoxlama modalı, «Marka səlahiyyətləri», «Blokla», «Sil») | ADMIN |
| Admin | `/moderation` → `ModerationView.tsx` (dilerin elanları da buradan keçir) | ADMIN |
| BE | `GET/POST /api/dealers/me/business-application` | GET: BUYER/DEALER; POST: yalnız BUYER |
| BE | `GET /api/dealers/me/salon`, `PUT /me/salon` (qaralama), `POST /me/salon/submit` | DEALER + `MANAGE` |
| BE | `POST /api/dealers/me/salon/activate` (`MANAGE`), `/deactivate` (`OWN`) | DEALER |
| BE | `GET /api/dealers`, `/api/dealers/slug/{slug}`, `/api/dealers/{id}` | hamı; yalnız `ACTIVE` salon |
| BE | `GET /api/admin/business-applications[?status=]`, `/count`; `PATCH /{id}` (düzəliş), `/{id}/approve[?publishNow=]`, `/{id}/reject` | ADMIN |
| BE | `GET /api/admin/salon-reviews`, `/count`; `PATCH /salon-reviews/{dealerId}/approve\|reject` | ADMIN |
| BE | `GET/POST /api/admin/dealers/{id}/brand-authorizations`; `PATCH /admin/dealer-brand-authorizations/{id}/approve\|revoke` | ADMIN |
| BE | `PATCH /api/admin/dealers/{id}/verify`, `/disable`; `DELETE /api/admin/dealers/{id}`; `POST/PUT /api/admin/dealers[/{id}]` | ADMIN |
| BE mobil | `/api/mobile/v1/dealer/me/salon*` (`MobileSalonController`), `/api/mobile/v1/dealer*` (`MobileDealerController`) | web-in güzgüsü, Bearer token |

Bütün yazma sorğuları CSRF tələb edir (web); mobil Bearer token ilə gedir.

## 3. Axın addım-addım

### 3.1 Müraciət (istifadəçi)

1. İstifadəçi `/avtosalonlar/qosul`-a gəlir; daxil olmayıbsa OTP ilə daxil olur (rolu BUYER).
2. Forma (`BusinessApplicationView.tsx`):
   - **məcburi:** müraciət edənin adı, şirkət adı;
   - **«Rəsmi nümayəndəyəm (Distributor)»** işarələnəndə ən azı bir marka məcburidir. Bu halda
     «Qısa təsvir» sahəsi gizlənir: distribütor markaları ilə təqdim olunur;
   - **könüllü:** salon telefonu, WhatsApp, veb sayt, e-poçt, ünvanlar (bir neçə); «Ətraflı»
     bölməsində iş saatları (`WorkingHoursPicker`: gün aralığı + açılış/bağlanış, 30 dəqiqə
     addımla), «Haqqında», loqo (1), cover (≤ 5), xidmətlər (kredit, trade-in, zəmanət, test sürüşü).
3. Fayllar formada seçilən anda yüklənir (presign → PUT → confirm). Növü fayl adından yox,
   baytlardan təyin olunur: `.jpg` adlı PNG qəbul olunur (§16 #20).
4. `POST /api/dealers/me/business-application` → `BusinessApplicationService.submit`:
   - artıq salonu varsa (sahib və ya üzv) → 409 `dealer.already_has_business_type`;
   - şirkət adı boşluqları sıxılaraq normallaşdırılır; mövcud salonun və ya başqasının gözləyən
     müraciətinin adı ilə üst-üstə düşürsə → 400 `dealer.company_name_taken`;
   - Rəsmi seçilib, marka yoxdursa → 400 `business_application.makes_required`;
   - yeni loqo, cover və sənəd ərizəçinin **öz** təsdiqlənmiş yükləməsi olmalıdır (`MEDIA-SEC-006`);
   - gözləyən müraciət varsa, yeni sətir yaranmır, köhnəsi yenilənir. Rədd edilmişdən sonra yeni
     sətir yaranır.
5. Ekranda «Müraciət göndərilib» görünür. Admin panelinin növbəsində yeni sətir peyda olur.

### 3.2 Admin qərarı

Admin `/business-applications` səhifəsində sətrə baxır («Bax»): bütün sahələr, markalar, ünvan,
loqo, cover. Qərar vermədən əvvəl ad, VÖEN, sayt və qeydi düzəldə bilər (`PATCH /{id}`; ad
unikallığı burada da yoxlanır).

- **İmtina** (`reject`): səbəb ən azı 10 simvol olmalıdır (formada yoxlanır). Status `REJECTED`
  olur, səbəb `reviewNote`-a yazılır, istifadəçiyə `businessApplicationRejected` bildirişi
  göndərilir. İstifadəçi səbəbi `/avtosalonlar/qosul`-da görür və yenidən müraciət edə bilər.
- **Təsdiq** (`approve`, `BusinessApplicationService.approve`):
  1. yalnız `PENDING` müraciət qəbul edilir, əks halda 409 `business_application.not_pending`;
  2. ərizəçi gözlədiyi müddətdə başqa salonun komandasına qoşulubsa → 409
     `team.already_in_other_salon`;
  3. `Dealer` yaranır (və ya mövcud olan götürülür), `slug` bir dəfə yaradılır;
  4. müraciətdəki hər şey salon profilinə köçürülür: ünvanlar, telefon, WhatsApp, sayt, e-poçt,
     qısa təsvir, haqqında → `description`, iş saatları, loqo, cover-lər, xidmətlər. `salonStatus`
     `READY` olur (ictimai deyil);
  5. rol BUYER → DEALER;
  6. Rəsmi müraciətdə hər marka üçün ACTIVE `OFFICIAL_REPRESENTATIVE` qrantı yaranır;
  7. «Təsdiqlə və dərhal yayımla» seçilibsə (`publishNow`) salon dərhal `ACTIVE` olur. Ad və ya
     telefon çatışmırsa `READY` qalır və səbəb loqa yazılır;
  8. istifadəçiyə `businessApplicationApproved` bildirişi gedir.

### 3.3 Salonun yayımı və profil dəyişikliyi

```
salonStatus:  READY ──(sahib/menecer «Aktiv et»)──▶ ACTIVE ──(yalnız sahib «Deaktiv et»)──▶ READY
              (müraciət təsdiqi)                     ▲
                                                     └─ admin təsdiqində publishNow
köhnə yol:    NONE → DRAFT → PENDING_REVIEW → READY  (müraciətsiz yaradılmış salon üçün ilk yoxlama)
profileChangeStatus (READY/ACTIVE üzərində):  NONE → PENDING → NONE (təsdiq) | REJECTED (imtina)
```

- **Aktiv et** (`activate`): `READY`, gözləyən dəyişiklik yoxdur, ad + telefon var (salonun
  telefonu yoxdursa, ehtiyat kimi giriş telefonu). Loqo və cover tələb olunmur — ictimai səhifədə
  avtomobil ikonu və ad göstərilir. Yayımda stokdakı elanlar «Salon», aktiv qrantlı markalarda isə
  «Rəsmi» nişanı alır (`syncListingShowroomFlags`).
- **Deaktiv et** (yalnız sahib): `READY`; elanlardan «Salon» və «Rəsmi» nişanları silinir.
- **Profil dəyişikliyi:** sahib və ya menecer `/dashboard/verification`-da redaktə edib «Təsdiqə
  göndər» basır. Dəyişiklik `pending_profile`-a yazılır, `profileChangeStatus` `PENDING` olur, canlı
  səhifə isə köhnə halında qalır. Admin «Baxış» modalında köhnə və yeni versiyanı yan-yana görür:
  - **təsdiq:** yeni versiya dərc olunur; təmizlənmiş sahə (`""`) silinir, göndərilməyən sahə
    olduğu kimi qalır (§16 #7); `dealerProfileChangeApproved` bildirişi gedir;
  - **imtina:** `REJECTED` + səbəb; sahib səbəbi formada görür, düzəldib yenidən göndərir.
- Menecer öz yüklədiyi loqo və cover-i göndərə bilər (§16 #8). Satıcıda salon formu yoxdur
  (`MANAGE` tələb olunur → 403 `dealer.permission_denied`).
- **«Doğrulanıb» (`verified`)** ayrıca etimad nişanıdır. Onu yalnız admin verir: ilk profil
  yoxlamasında loqo və cover varsa, ya da sonradan «Doğrula» ilə. Özünü yayımlamaq salonu
  «doğrulanmış» etmir (§16 #13).

### 3.4 Rəsmi nümayəndəlik

- Elan yalnız bu şərtlərin hamısı ödənəndə **Rəsmi** sayılır:
  - salon `ACTIVE`-dir;
  - `officialRepresentative = true`-dur;
  - elanın markası üçün ACTIVE `OFFICIAL_REPRESENTATIVE` qrantı var;
  - elan stokdadır (sifarişlə deyil).

  Rəsmi Kia dilerinin Hyundai elanı «Salon» nişanı alır, «Rəsmi» yox
  (`CarRepository.markOfficialForDealer`, §16 #2).
- Elan detalındakı «Rəsmi nümayəndə» möhürü markaya görə verilir, stok və sifarişlə elanda eyni
  qaydadır (`CarService.toDetailResponse`, §16 #17).
- Admin «Marka səlahiyyətləri» modalında qrant verə və ya ləğv edə bilər:
  - qrant təsdiqi mövcud elanları dərhal işarələyir;
  - ləğv yalnız nişanı götürür, elanlar yerində qalır;
  - ləğv qalıcıdır: salon yenidən yayımlansa belə nişan qayıtmır.

### 3.5 Dilerin elanları

- Sahib, menecer və satıcı adi elan formu ilə elan yerləşdirir: `/dashboard/create`. Hər elan
  moderasiyadan keçir (`PENDING_REVIEW` → admin təsdiqi və ya imtinası).
- **Sifarişlə** elanda şəhər tələb olunmur, çünki maşın xaricdədir. 2026-11-04-dən bu cür elanlar
  avtomatik rədd olunurdu (§16 #18), bu düzəldilib.
- Eyni salon eyni maşını (marka, model, il) ikinci dəfə yerləşdirə bilməz: forma «Bu avtomobil üçün
  oxşar elan artıq mövcuddur» göstərir (təkrar elan qoruması, `listing-agent`). Mənbədəki salonlar
  bunu tez-tez edir (Geely-nin 6 eyni Monjaro elanı) — real dəst toplanarkən belə təkrarlar süzülür.
- İmtina edilmiş elanı diler redaktə edir (`/dashboard/listings/{id}/edit`, «Yadda saxla»). Elan
  yenidən `PENDING_REVIEW` olur və admin onu təsdiqləyir.
- Elan kartında və detalında nişanlar: «Rəsmi» (§3.4), «Salon» (canlı salonun stok elanı),
  «Sifarişlə».
- Salon səhifəsinin təzələnməsi: elan təsdiq, redaktə, silinmə və ya status dəyişikliyində backend
  (`FrontendRevalidateService.revalidateCarListing`) Next-ə `cars` teqini göndərir. Əvvəl (2026-11-15-ə
  qədər) — salon səhifəsinin elan siyahısı (`DealerListingGrid`), marka çipləri (`getDealerMakes`),
  salonun aktiv elan sayı (`getDealer`) və kataloqdakı salon kartları (`DealersListView`) teqsiz idi:
  60 saniyəlik ehtiyat müddəti bitənə və ondan sonrakı ilk ziyarətə qədər köhnə kartlar görünürdü
  (yeni təsdiqlənmiş elan yox, silinmiş elan var). İndi — dördü də `cars` teqi ilə keşlənir və elan
  dəyişən anda təzələnir (DO-072).

### 3.6 Komanda, mesajlar, statistika

Ətraflı izahı öz axın sənədlərindədir. Diler qoşulması baxımından əsas məqamlar:
- sahib menecer və satıcı dəvət edir, onlar `/devet`-də qəbul edir və salon adından işləyir;
- alıcı elandan «Mesaj» yazır; salonun istənilən üzvü `/dashboard/inquiries`-dən cavab verir,
  alıcı cavabı `/account/inquiries`-də görür;
- `/dashboard` səhifəsində baxış, nömrə açılışı və mesaj sayları görünür.

### 3.7 Bloklama və silmə (admin)

- **Blokla** (`disableDealer`):
  - sahib bloklanır, bütün komanda 403 `dealer.disabled` alır (`DealerAccessService.isBlocked`);
  - salon oflayn olur (`READY`), Rəsmi nişanları silinir, keş yenilənir (§16 #4).
- **Sil** (`deleteDealer`):
  - komanda üzvləri yenidən BUYER olur;
  - sahibin datası hesab silmə ilə eyni yolla təmizlənir (`UserDataDeletionService.purgeUserData`):
    elanlar, media, keş;
  - silinmiş elan HTTP **404** + `noindex` qaytarır (§16 #5, #19).

## 4. Məlumat və vəziyyət modeli

| Cədvəl | Əsas sütunlar |
|---|---|
| `business_applications` | `user_id`, `status` (`PENDING`/`APPROVED`/`REJECTED`), `company_name`, `official_requested`, `makes` (jsonb), `phone`, `whatsapp`, `website`, `contact_email`, `tagline`, `addresses`, `working_hours`, `logo_url`, `cover_photo_urls`, `offers_*`, `notes`, `documents`, `review_note`, `reviewed_by/at`, `dealer_id` |
| `dealers` | `user_id` (sahib), `company_name`, `slug`, `salon_status`, `pending_profile` (jsonb, `SalonProfileData`), `profile_change_status`, `profile_reject_reason`, `official_representative`, `verified`, `tier`, profil sahələri (`description`, `tagline`, `logo_url`, `cover_photo_urls`, `addresses`, `phone`, `whatsapp`, `email`, `website`, `working_hours`, `offers_*`) |
| `dealer_brand_authorizations` | `dealer_id`, `make`, `authorization_type` (`OFFICIAL_REPRESENTATIVE`; köhnə `ORDER_LISTING`), `status` (`PENDING`/`ACTIVE`/`REVOKED`) |
| `dealer_verification_requests` | VÖEN, qeydiyyat nömrəsi, sənədlər (müraciət təsdiqində köçürülür) |
| `dealer_operators`, `dealer_invitations` | komanda — `flows/dealer-team` |
| `cars` | `dealer_id`, `is_official`, `has_showroom`, `available_by_order` |

Giriş kimliyi (`users.phone`/`email`) ilə salon əlaqəsi (`dealers.phone`/`email`) ayrıdır:
- salon telefonu yoxdursa, giriş telefonu yalnız **göstərmək** üçün ehtiyat kimi işlədilir və
  `dealers`-ə yazılmır (§16 #12);
- salon e-poçtunun heç bir ehtiyatı yoxdur: boşdursa, heç nə göstərilmir.

## 5. Qaydalar və limitlər

| Qayda | Harada |
|---|---|
| Bir şəxs, bir salon (sahib və ya üzv) | `submit` (409), `approve` (409 `team.already_in_other_salon`) |
| Şirkət adı unikaldır, hərf böyüklüyü və artıq boşluqlar nəzərə alınmır | müraciət, admin düzəlişi, profil dəyişikliyi və təsdiqi, admin yaratma/redaktə (§16 #10) |
| Rəsmi müraciətdə ən azı bir marka | web forması + server 400 |
| Admin imtina səbəbi ≥ 10 simvol | admin forması |
| Yayım üçün: ad + telefon (salon telefonu və ya giriş telefonu) | `requirePublishable` |
| Etimad nişanı: loqo + ən azı bir cover | `isCompleteProfile` (ilk yoxlama) |
| Cover ≤ 5, loqo 1; cover eni ≥ 1010 px | `MAX_COVERS`, `validateDealerImageFile` |
| Komanda: dəvət SMS-i limiti, 10 nəfər | `flows/dealer-team` |

## 6. Xətalar

| `ErrorCode` | HTTP | Nə vaxt |
|---|---|---|
| `dealer.already_has_business_type` | 409 | artıq salonu olan müraciət edir |
| `dealer.company_name_taken` | 400 | ad başqa salonun və ya gözləyən müraciətin adıdır |
| `business_application.makes_required` | 400 | Rəsmi seçilib, marka yoxdur |
| `business_application.not_pending` | 409 | artıq qərar verilmiş müraciətə təkrar təsdiq/imtina |
| `business_application.not_found` | 404 | yoxdur |
| `team.already_in_other_salon` | 409 | ərizəçi gözləyərkən başqa salona qoşulub |
| `salon.not_ready` / `salon.not_active` | 409 | yayım/deaktiv səhv vəziyyətdə |
| `salon.profile_pending` | 409 | gözləyən dəyişiklik varkən «Aktiv et» |
| `salon.pending_review` | 409 | yoxlamadakı profili redaktə |
| `salon.no_pending` | 409 | admin yoxlanacaq dəyişiklik olmayan salonu təsdiq/imtina edir |
| `salon.company_required` / `salon.phone_required` | 400 | yayım üçün minimum yoxdur |
| `dealer.permission_denied` | 403 | rolun icazəsi yoxdur (satıcı salon formunda və s.) |
| `dealer.disabled` | 403 | salon admin tərəfindən bloklanıb |
| `auth.phone_in_use` | 400 | admin giriş telefonu başqa hesabda var |

Mətnlər `packages/shared/src/i18n` `errorMessages` (az/en/ru) — web və mobil eyni koddan oxuyur.

## 7. Web ↔ mobil uyğunluğu

| Funksiya | Web | Mobil |
|---|---|---|
| Müraciət | ✅ | ✅ `business_application_screen.dart` |
| Salon profili, təmizlənmiş sahə `""` | ✅ | ✅ (`salon_repository_impl._toRequest`, §16 #7) |
| Yayım qaydası (ad + telefon) | ✅ | ✅ (`salon_profile.isPublishable`, §16 #12) |
| Elan detalında markaya görə «Rəsmi nümayəndə» | ✅ | ✅ (`catalog_detail_screen`, §16 #17) |
| Komanda, dəvət | ✅ | ✅ (`flows/dealer-team`) |
| Admin | yalnız web | — |

Mobil real cihazda toxunuşla yoxlanmayıb: bu mühitdə simulyatorda toxunuşu avtomatlaşdıran alət
yoxdur. Mobil tərəfi `flutter test` widget/repo testləri yoxlayır.

## 8. Təhlükəsizlik

- Müraciətdəki loqo, cover və sənəd ərizəçinin öz yükləməsi olmalıdır (`requireOwnConfirmedUpload`).
  Başqasının faylını və ya ixtiyari URL-i qəbul etmir. Sənədlərin oxu linki yalnız sahibinə imzalı
  verilir (`MEDIA-SEC-008`).
- Hər diler sorğusu `DealerAccessService.require(userId, permission)`-dən keçir. Bloklanmış
  sahibin komandası da dayandırılır.
- Rol yüksəlişi (BUYER → DEALER) yalnız admin təsdiqində baş verir; istifadəçi özü edə bilmir.
- Etimad nişanı (`verified`) yalnız admindən gəlir.

## 9. Açıq məsələlər (2026-11-15)

| # | Məsələ | Təsir | Vəziyyət |
|---|---|---|---|
| 1 | Asinxron AI moderasiya elanı bütöv sətir kimi yazır | Moderasiya bitməmiş admin eyni elanın bayrağını dəyişsə (məs. salonu bloklasa), dəyişiklik itə bilər | toxunulmayıb, ümumi `Car` yazma problemidir |
| 2 | `CarResponse.dealerVerified` hələ də «salon canlıdır» mənasını daşıyır | Ad çaşdırır; ictimai `DealerPublicResponse.verified` artıq düzgündür | qeyd olunub |
| 3 | Dev S3-də 2026-11-13-dən əvvəlki elan şəkilləri yoxdur (403) | Lokal dev-də köhnə elan kartları şəkilsizdir; prod-da elan yoxdur | səbəb təsdiqlənməyib (bucket-ə giriş yoxdur), əsas şübhəli yetim media təmizləməsidir |
| 4 | `DEALERS.md` köhnə modeli təsvir edir | Yanlış istinad riski | başında düzəliş siyahısı var; aktual — bu fayl |
| 5 | Prod-da 2026-11-04-dən sonra avtomatik rədd olunmuş sifarişlə elanlar | Yenidən baxılmalıdır | deploydan sonra yoxlanacaq (§16 #18) |
| 6 | ~~Elan formunda qrupdakı model axtarışda tapılmırdı~~ | Əvvəl — «C 300 4MATIC» / BMW «320» yazan heç nə görmürdü (forma qrupdakı modeli yalnız qrup kimi təklif edir). İndi — server qrupu üzvü ilə də tapır və hansının uyğun gəldiyini qaytarır (`matchedModel`), web düymədə «C 300 4MATIC bu qrupdadır» yazır; mobil qrupun üzvlərini (`memberModels`) alır və lokal axtarışda eyni sətri göstərir. Kataloq mənbə forması ilə eyni qalır | **həll olundu 2026-11-16** (DO-074) |
| 7 | ~~Skrinşot yoxlaması real salon fotolarını rədd edirdi~~ | Əvvəl — ağ divar/tavan/döşəmə ekran zolağı kimi oxunurdu (Salam Avto 6-dan 2). İndi — zolaq yalnız tək rəngli olanda (piksellərin ≥ 85 %-i eyni) skrinşot sayılır; həqiqi video skrinşotu yenə rədd olunur. Ölçü, keyfiyyət, foto standartı dəyişməyib ([media FLOW §10](../media/FLOW.md)) | **həll olundu 2026-11-16** (DO-075, MEDIA-CONFIRM-016) |
| 8 | ~~Salon profilinin dəyişiklikləri frontend-ə xəbər verilmirdi~~ | Əvvəl — yayım, deaktiv, bloklama, silmə, profil dəyişikliyinin təsdiqi `/avtosalonlar` və salon səhifəsini təzələmirdi (60 s köhnə + ondan sonrakı ilk ziyarət). İndi — `Dealer`-ə yazılan hər dəyişiklikdən sonra (commit-dən sonra, tranzaksiyada salon başına bir dəfə) `DealerPublicPageListener` → `revalidateDealer`: `/avtosalonlar`, `/avtosalonlar/{slug}`, teqlər `dealers` + `cars` + `seo:sitemap`; web salon/kataloq sorğuları `dealers` teqi daşıyır | **həll olundu 2026-11-16** (DO-073) |
| 9 | ~~Test stendində canlı bildirişlər işləmirdi~~ | Əvvəl — dev rejimində WS ünvanı `localhost:8080`-ə sabit idi, stendin səhifəsi real dev backend-ə qoşulurdu (403). İndi — `NEXT_PUBLIC_DEV_WS_HOST` (defolt yenə `localhost:8080`), `stack.sh` onu stendin backend-inə yönəldir | **həll olundu 2026-11-16** (DO-076) |
