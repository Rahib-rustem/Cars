# Task: Avto xidmətlər hub-u + sadə avtosalon qoşulma axını

> **Branch:** `codex/auto-services-flow`
> **Status:** `[~]` implementasiya başlamayıb — bu fayl razılaşdırılmış scope-dur
> **Ümumi sənədlər:** [`docs/SHOWROOM_JOIN_FLOW.md`](../../docs/SHOWROOM_JOIN_FLOW.md) (cari scope),
> [`docs/AUTO_SERVICES_PRODUCT_FLOW.md`](../../docs/AUTO_SERVICES_PRODUCT_FLOW.md) (gələcək genişlənmə)
> **Prinsip:** web və mobil eyni contract, eyni mətn, eyni status dili. Hər case
> aşağıda ayrıca sətirdə göstərilir — heç bir hal "sonra baxarıq" kimi qalmır.

---

## 0. Qərar jurnalı (2026-09-03)

| # | Mövzu | Əvvəl | İndi (qərar) |
|---|---|---|---|
| D1 | Hub adı | — | **Avto xidmətlər** (dəyişmir) |
| D2 | Marşrut | `/xidmetler` təklifi | `/avtosalonlar` saxlanılır; `/xidmetler` yalnız 2-ci real kateqoriya çıxanda |
| D3 | Kateqoriya sayı | 5 (Avtosalon, Servis, Mağaza, İcarə, Usta) | **4** — Usta ilkin versiyadan çıxarıldı, MVP-dən sonraya |
| D4 | Tab görünüşü | Gələcək tab-lar gizli, "Tezliklə" işlədilmir | **4 tab da görünür**; yalnız Avtosalon aktiv, qalan 3 "Tezliklə" ilə passiv |
| D5 | Banner | Sadə "Qoşul" mətni | ~~kateqoriya çipləri + "Səhifə yarat"~~ → **yenidən işləndi** (§3): tək konkret Avtosalon copy-si, "Avtosalon yarat" CTA, çiplər əvəzinə "…— tezliklə" sətri |
| D6 | Banner çipləri | — | ~~Dekorativ çiplər~~ → silindi; kateqoriya seçimi tab-larda (`AutoServicesTabs`) |
| D7 | Kart statistikası | İzləyici/Paylaşım qadağan idi | tunel **kopyalanmır**; hələlik mövcud sadə `DealerCard` qalır, sonra öz versiyamızda təkmilləşdirmə |
| D8 | Köhnə kabinet girişi | `/account/business` route + kabinet menyusu | **Silinir**. Redirect **yoxdur** (heç işlədilməyib, Google index yoxdur) |
| D9 | Ödəniş | — | Bütün Avto xidmətlər səthi **tam pulsuz**; banner-də "pulsuz" açıq yazılır; heç bir tarif/premium copy-si yoxdur |
| D10 | Sadə forma | ad/soyad/e-poçt/website/notes/fəaliyyət növü radio/marka/sənəd | **Yenidən işlənir (§6.2):** required = fəaliyyət növü (select, 4 seçim/3 disabled), müraciət edən şəxsin adı (tək sahə, hesaba yazılır), mobil (read-only, hesabdan), Avtosalon adı (dublikat blok). Optional = WhatsApp, ünvan, **VÖEN**, logo, cover, "Rəsmi nümayəndəyik", "Əlavə xidmətlər" açılan bölmə. |
| D11 | Təsdiq mərhələləri | İki mərhələ: müraciət approve + salon profili approve (§6.1) | **Bir mərhələ:** tək müraciət → tək admin approve → salon `READY` (canlı DEYİL, §6.1.2). İkinci salon-profili baxışı ləğv. Sahib özü "Yayımla" ilə canlıya çıxarır; admin istəsə eyni anda yayımlaya bilər. `verified` etimad nişanı ayrı/sonra qalır. |
| D12 | Admin növbəsi | — | **Dəyişmir**; mövcud "Biznes müraciətləri" növbəsi (yalnız Avtosalon tipi). "Düzəliş tələb et" (REJECTED + səbəb) qalır. |
| D13 | İcazə sərhədi | — | `DealerBusinessType`-a yeni tip **əlavə edilmir**; `businessType` həmişə `SHOWROOM` (IMPORTER silinir → D19); `operatesSalon` radio geri qaytarılmır. Servis/mağaza/icarə gələcəkdə ayrı `business_profiles` modelində, `DEALER` elan səlahiyyəti almadan |
| D14 | "Rəsmi nümayəndə" → marka seçimi | Bizim son edit-də silinmişdi (`makes: []`) | **Əvvəlki məntiqə qayıdış (§6.5):** checkbox işarələnəndə tam marka siyahısı multi-select; admin approve-da `OFFICIAL_REPRESENTATIVE` qrantı. İşarələnməyibsə adi salon. |
| D15 | Dublikat Avtosalon adı | Yoxlama yoxdur | **Yeni (§6.4):** `submit`-də `companyName` böyük/kiçik hərf + boşluqdan asılı olmadan yoxlanılır — **canlı `Dealer` + `PENDING` müraciətə qarşı**; yeni `ErrorCode` + mesaj; birbaşa blok |
| D16 | Logo / cover fallback | `BuildingIcon` / gradient | **Yeni (§6.3):** logo yoxdursa adın baş hərfi dairədə; cover yoxdursa ad mətn kimi. Ortaq komponent (web + mobil) |
| D17 | Elan kartı nişanları (Rəsmi / Salon / Sifarişlə) | — | **Dəyişmir — artıq mövcud (§6.7).** Sifarişlə prioritetlidir; adi user-də heç bir nişan yoxdur |
| D18 | Admin — biznes müraciətləri (§15) | 3 ayrı bölmə (`/avtosalonlar`, `/idxalcilar`, `/business-applications`) | **Vahid "Səhifə müraciətləri" növbəsi + tip/status çipləri.** Tipə görə detal bloku. Gələcək tiplər eyni növbəyə düşür — yeni view yox. Route dəyişmir. |
| D19 | Model: Avtosalon vs İmporter (§15A) | İki ayrı biznes tipi (SHOWROOM / IMPORTER) | **"İmporter" tam ləğv.** Bir tip — **Avtosalon** (`businessType = SHOWROOM`). İçində iki **rol**: **Diler** (adi) və **Distributor** (`officialRepresentative` + `OFFICIAL_REPRESENTATIVE` marka qrantı). Mövcud IMPORTER dealer-lər Flyway ilə `SHOWROOM`-a (qrantlar qalır). Admin `/idxalcilar`, `help/importer`, importer i18n, footer `İdxalçı üçün` linki, mobil seller-type IMPORTER — silinir. `DealerBusinessType` enum və `ImporterApplication*` adları **saxlanılır**. |
| D20 | Subtitle sahəsi (§6.2 #5) | Yalnız salon profilində (`tagline`) | Müraciət formasında **optional subtitle** sahəsi (mövcud `tagline`). "İdxal edirəm" kimi fəaliyyət ayrıca tip deyil — burada mətn kimi yazılır. Avtosalon kartı/səhifəsi + elan detalı (`SalonInfoCard`) göstərir. |

### Açıq suallar — vəziyyət

**Biznes müraciəti (§6.6):** Q1–Q8 ✅ həll olundu (2026-09-03).
**Admin panel (§15) və IMPORTER silinməsi (§15A):** dizayn + bütün texniki qərarlar
qapalıdır (§15A.6). Açıq sual yoxdur.

**Footer (istifadəçi: "buna sonra qayıdacayıq" — task-da açıq qeyd):**

| # | Sual | Vəziyyət / təklif |
|---|---|---|
| Q1 | `footer.businessApply` ("Biznes hesabına müraciət" → `/account/business`) route silinir — link nə olsun? | Meyl: **Avto xidmətlər hub-una (`/avtosalonlar`)** yönləndirmək. **Yekun deyil — istifadəçi hələ düşünür**, label və son davranış sonra. |
| Q2 | Köhnə guide (`footer.dealersHelp` → `/komek/avtosalonlar`) → **Avto xidmətlər guide-i olmalıdır**, yeni marşrut: **`/komek/avto-xidmetler`**. Səhifə 4 kateqoriya + pulsuz + sadə formanı əhatə edəcək. | **Açıq — sonra qayıdılacaq.** Marşrut qərarı verilib (`/komek/avto-xidmetler`); məzmun, köhnə `/komek/avtosalonlar` route-unun redirect/silinməsi və `PATH_DEALERS_HELP` sabitinin yenilənməsi sonraya. |

---

## 1. Ad, marşrut, başlıq

- [ ] Hub adı: **Avto xidmətlər** (`autoServices.title`)
- [ ] Alt mətn: **Avtosalonlar, servislər və mağazalar bir arada** (`autoServices.subtitle`)
- [ ] Web route: `/avtosalonlar` — **dəyişmir** (SEO + paylaşılmış linklər)
- [ ] `/avtosalonlar/{slug}` — **dəyişmir**
- [ ] Canonical URL dəyişmir
- [x] Mobil: `dealer_directory_screen.dart` 2 sütunlu grid-ə keçdi (2026-09-05, §7-də təfsilatı)
- [ ] Yeni `/xidmetler*` route **yaradılmır** (2-ci real kateqoriyaya qədər)

---

> **✅ Web tamamlandı (2026-09-03):** `DealersListView` → başlıq "Avto xidmətlər"
> (`autoServices.title/subtitle`), `AutoServicesBanner` (client — CTA matrisi: guest/BUYER
> → `/avtosalonlar/qosul`, DEALER → `/dashboard`), `AutoServicesTabs` (server — Avtosalon
> aktiv, Mağaza/Servis/İcarə passiv + "tezliklə"). i18n `autoServices.*` (az/en/ru).
> Testlər: `AutoServicesBanner.test.tsx` (2). Keçid nöqtələri §10-da: Navbar linki + yeni
> `footer.autoServices` (→ `/avtosalonlar`); `footer.businessApply` → `/avtosalonlar/qosul`;
> `footer.importerHelp` silindi + `/komek/idxalcilar` səhifəsi tam silindi (§15A.4).
> Mobil: Home giriş bloku + Profil kartı (§10, §14).

## 2. Kataloq ekranı — quruluş (web + mobil eyni sıra)

1. [ ] Başlıq + alt mətn
2. [ ] Axtarış — placeholder: **Səhifə, xidmət və ya mağaza axtar** (`autoServices.search.placeholder`); ad + şəhər + (gələcəkdə) xidmət üzrə axtarır
3. [ ] **Banner** (aşağıda §3)
4. [ ] **Tab-lar** (aşağıda §4)
5. [ ] Profil kartları (aşağıda §7)

- [ ] Desktop: banner axtarışdan sonra, tam enli, alçaq hündürlük
- [ ] Mobil web + app: banner scroll-un ilk elementi; AppBar hündürləşdirilmir
- [ ] Mobil: əsas tab-lar horizontal ikon+etiketli çubuqda (tunel kimi)

---

## 3. Banner — peşəkar / biznesə yönəlik copy ✅ (yenidən işləndi 2026-09-03 — istifadəçi "junior level, anlaşılan deyil" dedi)

**Əvvəl → İndi (səbəb: "Səhifə yarat, hansı, nə?" — CTA konkret deyildi; "Avtomobil biznesi"
Mağaza/Servis üçün yanlış idi; 4 bərabər çip yalnız 1-i işlədiyi halda çaşdırıcı idi):**

| Element | Əvvəl | İndi |
|---|---|---|
| `autoServices.banner.title` | "Avtomobil biznesinizi Avtoline-da böyüdün" | **"Avtosalonunuzu Avtoline-da açın"** — tək konkret şey |
| `autoServices.banner.desc` | "Avtosalon, mağaza, servis və ya icarə səhifənizi pulsuz yaradın…" | **"Pulsuz avtosalon səhifəsi: bütün stok elanlarınız bir yerdə, hər gün minlərlə alıcının qarşısında."** |
| çiplər (4 bərabər) | Avtosalon · Mağaza · Servis · İcarə | **silindi** — əvəzinə tək kiçik, solğun sətir `autoServices.banner.soon` = **"Mağaza, servis və icarə — tezliklə"** |
| `autoServices.banner.cta` | "Səhifə yarat →" | **"Avtosalon yarat →"** — konkret |
| `autoServices.banner.descShort` | (mobil qısa variant) | **silindi** — tək desc bəs edir |

- [x] "Pulsuz" sözü başlıq/desc-də qalır
- [x] Banner heç bir vəziyyətdə tam gizlənmir (empty/error daxil)
- [x] Daxili terminlər (`Biznes müraciəti`, `idxalçı`, `dealer`) mətndə yoxdur
- [x] Kateqoriya seçimi işi **tab-lara** aiddir (`AutoServicesTabs`), banner artıq təkrar etmir
- [x] Mobil `_AutoServicesHeader` eyni copy + `autoServicesBannerSoon` sətri; CTA "Avtosalon yarat"

### Alternativ copy (fallback — istifadə olunmur, saxlanılır)

| Ton | Başlıq | Alt mətn |
|---|---|---|
| Birbaşa | Biznesinizi Avtoline-da təqdim edin | Peşəkar səhifə yaradın, elan və xidmətlərinizi alıcılara göstərin. |
| Nəticəyönlü | Daha çox müştəri, bir səhifə ilə | Avtosalon, mağaza, servis və icarə fəaliyyətinizi tək profildə birləşdirin. |
| Qısa | Peşəkar biznes səhifənizi yaradın | Bir neçə dəqiqədə — tamamilə pulsuz. |

---

## 4. Tab-lar — hər case

| Tab | Açar | Vəziyyət | Klik davranışı |
|---|---|---|---|
| Avtosalon | `autoServices.tab.showroom` | **Aktiv**, default seçili | Avtosalon kartlarını göstərir |
| Mağaza | `autoServices.tab.store` | Passiv + "Tezliklə" nişanı | `disabled` — seçilmir |
| Servis | `autoServices.tab.service` | Passiv + "Tezliklə" nişanı | `disabled` — seçilmir |
| İcarə | `autoServices.tab.rental` | Passiv + "Tezliklə" nişanı | `disabled` — seçilmir |

- [ ] "Tezliklə" mətni: `autoServices.tab.comingSoon`
- [ ] Passiv tab-lar `aria-disabled="true"`, fokusa alına bilər amma seçim state-i dəyişmir
- [ ] Default aktiv tab: Avtosalon
- [ ] URL-də tab parametri saxlanmır (yalnız 1 aktiv tab var); gələcəkdə `?tab=` əlavə oluna bilər
- [ ] Usta tab-ı **yoxdur** (MVP-dən sonraya)

---

## 5. Banner CTA davranış matrisi — hər auth/müraciət vəziyyəti

| Vəziyyət | CTA mətni (açar) | Klik hədəfi |
|---|---|---|
| Giriş etməmiş | `autoServices.cta.create` "Səhifə yarat" | **Forma birbaşa açılır** (giriş tələb olunmur). İstifadəçi doldurur → "Müraciəti göndər" → **mobil nömrə + OTP addımı** → təsdiq → müraciət göndərilir, hesab yaradılır/bağlanır, yazdığı ad hesaba yazılır (§6.1.1) |
| BUYER, müraciəti yox | `autoServices.cta.create` | Sadə Avtosalon müraciət forması (mobil nömrə hesabdan, read-only) |
| Müraciət `PENDING` | `autoServices.cta.status` "Müraciətin vəziyyəti" | Status ekranı (PENDING panel) — yeni müraciət **açılmır** |
| Müraciət `REJECTED` | `autoServices.cta.reapply` "Müraciətə bax" | Status ekranı + forma yenidən açıq; imtina səbəbi (`reviewNote`) göstərilir |
| Müraciət `APPROVED` (tək mərhələ → salon `READY`, hələ canlı deyil) | `business.status.approved.showroom.cta` "Profilə keç və yayımla" | `/dashboard/verification` (nəzərdən keçirib "Yayımla" ilə `ACTIVE` edir) |
| `alreadyADealer` (application row yoxdur, legacy) | `autoServices.cta.dashboard` | `/dashboard` |

> **Qeyd (§6.1):** tək mərhələli axında `APPROVED` = salon canlıdır. Köhnə
> "Profili tamamla" → `/dashboard/verification` gate-i CTA matrisindən çıxır.
> `autoServices.cta.completeProfile` açarı yalnız migration keçid dövründə köhnə
> DRAFT/READY dealer-lər üçün lazım ola bilər (§11 Migration).

- [ ] Eyni istifadəçiyə **ikinci müraciət** yaratmaq imkanı verilmir
- [ ] Bütün mətnlər web + mobil eyni açarlardan gəlir

---

## 6. Biznes müraciətinin sadələşdirilməsi (əsas proses)

> **Vəziyyət (2026-09-03):** bütün suallar həll olundu (§6.6 Q1–Q8, admin §15,
> IMPORTER §15A). Keçid nöqtələri §10 tamamlandı (Navbar + footer + mobil Home).
> Yalnız Q2 (`/komek/avto-xidmetler` guide səhifəsi) ayrıca buraxılışa saxlanılıb.

### 6.1 İki mərhələ → bir mərhələ

**Əvvəl (mövcud):**
```
müraciət → PENDING → admin approve → Dealer + Role.DEALER + salonStatus=DRAFT
  → dealer salon profilini doldurur → İKİNCİ admin baxışı (salon profili)
  → READY → istifadəçi əl ilə aktivləşdirir → ACTIVE → /avtosalonlar-da görünür
```

**İndi (hədəf):**
```
müraciət (əsas + istəyə bağlı sahələr birlikdə) → PENDING → admin approve (BİR dəfə)
  → Dealer + Role.DEALER + salon dərhal ACTIVE + /avtosalonlar-da görünür
  → sahib istənilən vaxt profili edit edir (admin təkrar baxışı yoxdur;
     yalnız ümumi məzmun moderasiyası)
```

### 6.1.1 OTP / auth axını ✅ (web + mobil, 2026-09-03 — istifadəçi "yarat vuranda login-ə yönləndirir" dedi)

- [x] Forma **giriş etməmiş istifadəçiyə də açılır** — login-ə yönləndirmə yoxdur.
  Web: `/avtosalonlar/qosul/page.tsx`-dən `AuthGuard` çıxarıldı, server component-dir,
  `BusinessApplicationView` birbaşa render olunur (`AccountShell`/`AccountTabs` yox).
  Mobil: `business_application_screen.dart`-dan `SignInRequiredView` gate çıxarıldı.
- [x] Giriş etməmiş: formanı doldurur → "Müraciəti göndər" → **OTP addımı** (web `BusinessApplicationOtpModal`
  = `OtpAuthFlow`; mobil `InlineOtpSheet` `prompt: businessOtpPrompt`) → təsdiq → **eyni axında** müraciət göndərilir.
  Web: `submit()` guest-də `setShowOtpGate(true)`; `handleOtpVerified` → `login()` → `doSubmit()`.
  Mobil: `_submit` → `InlineOtpSheet.show` → `true`-dursa `controller.submit()`.
- [x] OTP-dən sonra hesab yaradılır (`Role` = BUYER), forma draft-ı **itmir**
  (web: prefill effekti artıq boş ad üçün stomp etmir; mobil: `dioProvider` session-a bağlı deyil,
  `AccessTokenInterceptor` token-i request başına oxuyur → controller yenidən qurulmur).
- [x] Yazdığı **ad hesaba yazılır** — backend `applyAccountFields` (`applicantName` → first/last split).
- [x] Guest hint: web `business.publish.guestHint` (Alert), mobil `businessPublishGuestHint` (Card).
  Mobil nömrə sahəsi guest-də dəyərsiz + `business.mobile.otpHint`.
- [x] Giriş etmiş istifadəçi: mobil nömrə hesabdan, **read-only**, OTP addımı yoxdur — dəyişməyib.
- [x] Guest üçün `getBusinessApplication()` (`/dealers/me/...`, 401/403 verərdi) **çağırılmır**.
- [x] Testlər: `BusinessApplicationView.test.tsx` +2 (guest: forma açılır, submit → OTP gate → verify → POST);
  `business_application_screen_test.dart` köhnə "sign-in prompt" testi → guest forma + OTP-at-submit testi.
- [x] Yan düzəliş: mobil `BusinessApplicationController` mətn sahələri artıq `notifyListeners()` edən
  setter-lərdir — "Müraciəti göndər" düyməsi yazdıqca canlı aktivləşir (əvvəl plain field idi, rebuild olmurdu).

### 6.1.2 Tək mərhələli təsdiq

- [ ] İkinci admin baxış mərhələsi (`salonStatus` DRAFT→PENDING→READY axını, `/dashboard/verification` submit gate) **ləğv olunur**
- [x] **Q5 həll — DƏYİŞDİRİLDİ (2026-09-04):** ilk versiyada approve anında salon birbaşa `ACTIVE` olurdu. İstifadəçi: *"admin təsdiq etdikdən sonra Səhifə avtomatik publish olmur, admin istəsə publish edə bilər amma by default publish olmamalıdır, user özü publish edir"*. **İndi:** approve → salon `READY`-ə keçir (canlı DEYİL); sahib `/dashboard/verification`-dan nəzərdən keçirib "Yayımla" ilə (`activate()`) özü canlıya çıxarır. Admin approve dialoqunda **"Təsdiqlə və dərhal yayımla"** checkbox-u — işarələnsə (`publish: true`) minimal data varsa dərhal `ACTIVE`, yoxsa `READY` qalır. Mövcud `salonStatus IN (DRAFT, PENDING, READY)` dealer-lər üçün bir dəfəlik migration fikri **artıq lazım deyil** (READY onsuz da bu axının normal keçid statusudur).
  - **`activate()` qapısı minimal** (istifadəçi: *"minimal data olmalıdır"* → sonra: *"ünvan və təsvir məcburi olmasın, bunlarsız da publish edə bilsin"*, *"hələlik ad və mobil nömrə ilə davam edək"*): yalnız **şirkət adı + əlaqə telefonu** (`DealerSalonService.requirePublishable`, `ErrorCode.SALON_COMPANY_REQUIRED`/`SALON_PHONE_REQUIRED` — hər ikisi mövcud idi). Telefon `dealer.phone` yoxdursa hesab nömrəsinə fallback edir (`SalonProfileData.publishedFrom`), ona görə demək olar həmişə keçir. `submit()`-in tələb etdiyi tam profil (ad+loqo+cover, `requireCompleteProfile`) **dəyişməyib** — bu, salon profilini admin-ə göndərmək üçün ayrı, daha ağır qapıdır (§6.1.2-dən əvvəlki köhnə axın, hələ də mövcuddur amma ilkin approve-u gate etmir).
  - **Loqo yoxdursa default avtomobil ikonası** (istifadəçi: *"logo yoxdursa default avtomobil logosu yerləşdirək"*): `DealerLogo` fallback ad hərfindən (`dealerInitial`) → `CarIcon` glifinə dəyişdi (rəngli tonlu dairə saxlanıldı). `dealerInitial()` funksiya olaraq qalır (test edilir), sadəcə render-də istifadə olunmur.
  - Bildiriş (`businessApplicationApproved`) + statuspanel (`business.status.approved.showroom.desc/.cta`) mətnləri "yayımlandı" yox, "hazırdır, özünüz yayımlayın" deyir; CTA `/dashboard/verification`-a keçir.
- [ ] "Təsdiqlənmiş" (`verified`) etimad nişanı — **ayrı, sonrakı, istəyə bağlı** admin prosesi olaraq qalır (`DealerVerificationRequest`, VÖEN/sənəd yoxlaması). Salon bu nişan olmadan da canlıdır. Bax [[salon-review-vs-verify-systems]]

### 6.2 Forma sahələri — TAM forma ✅ (2026-09-04 — istifadəçi "bütün lazım olan fieldlər yoxdur, bir neçə field var" dedi; mövcud salon profil formundan istifadə et)

**Əvvəl → İndi:** forma yalnız ~8 sahə göstərirdi (ad, mobil, şirkət, tagline, VÖEN, ünvan, WhatsApp, rəsmi). Qalan §6.2 sahələri (logo, cover, iş saatları, haqqında, «Əlavə xidmətlər» toggle-ları) yox idi, `address` isə DTO-da olmadığı üçün backend tərəfindən **atılırdı**. İndi bütün §6.2 sahələri formadadır; `SalonVerificationView` (web) / `salon_screen` (mobil) komponentləri və i18n açarları **təkrar istifadə** olunur, validation yalnız ad+şirkət required olacaq şəkildə boşaldılıb.

**Peşəkar bölmələnmiş forma (Faza 4 redizayn)** (2026-09-04 — istifadəçi: "form professional deyil, inputlar səmərəsiz düzülüb; eyni təyinatlılar bir yerdə; müraciyət edən şəx ilə biznes məlumatları ayır; breadcrumb yoxdur; iconlarla guide olsun; uzun hint-lər 'i' iconunda; şəhər lazım deyil; VÖEN lazım deyil; optional web+email"). Əvvəlcə yalnız WEB (mobil "sonraya" ertələnmişdi), sonra istifadəçi "mobil app tam hazır et, veb necədirsə o formada" dedi — mobil `business_application_screen.dart` da 2026-09-05-də portlandı (aşağıda, "Mobil Faza 4 redizaynı" bəndi).

**Əvvəl → İndi (Faza 4):**
| Sahə | Əvvəl | İndi |
|---|---|---|
| Müraciət edən şəxsin **mobil nömrəsi** | ayrıca sahə (read-only / hint) | **tamamilə silindi** — authed: submit avtomatik gedir; guest: aşağıdakı OTP modalı |
| **VÖEN** (`taxId`) | optional input | **silindi** (istifadəçi: "lazım deyil"). DTO-da `taxId` optional qalır, forma göndərmir |
| **Şəhər** (`city`) | `<CitySelect>` dropdown, ünvanla bir sətirdə | **silindi** (istifadəçi: "lazım deyil"). `dealer.city` profil redaktəsində qalır; `BusinessApplicationRequest.city` optional qalır, yeni forma göndərmir |
| **Ünvan** | tək `address` sahəsi | çoxlu ünvan — `<AddressChipInput>` (`addresses: string[]` → yeni `business_applications.addresses` jsonb + `address` = `addresses[0]` sinxron) |
| **Rəsmi nümayəndə** | "Rəsmi diler kimi müraciət et", formanın altında | mətn → **"Rəsmi nümayəndəyəm (Distributor)"**; blok **yuxarı** qaldırıldı (şirkət adından əvvəl); checked olduqda **ən azı 1 marka required** (`validate()` xətası) |
| **Web sayt / E-poçt** | yox | optional `website` + `contactEmail` (yeni `business_applications.email`; `dealer.email` seed) |
| Uzun hint mətnləri | inputun altında `hint` | inputun **sağında `<InfoTooltip>` "i" iconu** (hover/tap) |
| Sahə guide-ları | yox | hər inputun **solunda icon** (`UserIcon`, `BuildingIcon`, `PhoneIcon`, `WhatsappIcon`, `GlobeIcon`, `MailIcon`, `SparkleIcon`) |
| İş saatları | `<WorkingHoursPicker>` | + **"Hər gün"** checkbox — işarələnəndə həftə günü select-ləri kilidlənir (`WorkingHoursPicker` `everyDay` — `dash.salon.form.hoursEveryDay`) |
| **Cover şəkli** | tək şəkil (`cover_photo_url`) | **çoxlu** (`<FileUpload multiple maxFiles={5}>` → `coverPhotoUrls: string[]` jsonb + `cover_photo_url` = `[0]` sinxron) |
| Guest submit | "Formanı doldurun — sonda… Kod avtomatik hesab yaradır" info alert + ayrıca OTP modalı | alert **silindi**; **tək** `BusinessApplicationOtpModal` sihirbazı (aşağıda) |
| Skeleton | kiçik/səhv (bir neçə sətir) | **tam formaya uyğun** — breadcrumb + başlıq + applicant + business bölmələri + submit (`BusinessApplicationSkeleton` + `FieldSkeleton`) |
| Kollapslı bölmə | tamamilə silinmişdi | **geri qaytarıldı** — "Ətraflı məlumat (istəyə bağlı)" by default bağlı: iş saatları, haqqında, logo/cover, əlavə xidmətlər |

**Yekun struktur:** breadcrumb (`Avto xidmətlər › Qoşul`) → `<h1>` + subtitle.
- **Bölmə «Müraciət edən şəxs»**: yalnız Ad Soyad (`applicantName`, `<UserIcon>`, required, prefill, submit-də `patchUser` split).
- **Bölmə «Avtosalon məlumatları»**: statik `<Badge variant="green">Avtosalon</Badge>` (select yox, "tezliklə" yox) → **Rəsmi nümayəndə** blok (`bg-gray-50` kart: `<Checkbox>` + hint + checked olduqda `<MakeMultiChipPicker>` + marka xətası) → Avtosalon adı (`<BuildingIcon>`, required) → Qısa təsvir (`tagline`, `<SparkleIcon>` + `<InfoTooltip>`, tam en) → grid: `phone` (`<PhoneIcon>` + tooltip) \| `whatsapp` (`<WhatsappIcon>` + tooltip) → grid: `website` (`<GlobeIcon>`, `type=url`) \| `contactEmail` (`<MailIcon>`, `type=email`) → `<AddressChipInput>` (tam en, çoxlu ünvan).
- **Kollapslı «Ətraflı məlumat»** (by default bağlı): `<WorkingHoursPicker>` (+ "Hər gün") → Haqqında `<Textarea>` → logo `<FileUpload variant="avatar" maxFiles={1}>` + cover `<FileUpload variant="cover" multiple maxFiles={5}>` bordered card → 4 `<Checkbox>` xidmət grid.
- **Submit** düyməsi.

**OTP sihirbazı — `BusinessApplicationOtpModal` (TAP: hər yerə tətbiq ediləcək — §6.2A):**
- Authed user → `submit()` birbaşa `doSubmit()` (POST) çağırır, telefon addımı yoxdur.
- Guest → `submit()` (bütün sahələr valid) **bir** modal açır. `type Step = 'phone' | 'code' | 'done'`, **heç vaxt ikinci modal açılmır**:
  1. **phone**: peşəkar mətn (`business.otp.phoneStep`) + telefon `<Input>` + "Kodu göndər". Submit → xəta yerində göstərilir **VƏ YA** telefon inputu yox olur, altında OTP inputu görünür.
  2. **code**: `<Alert info>` (`business.otp.sent`) + `<OtpInput>` + "Təsdiqlə" + resend sayğacı. Səhv kod → yerində xəta. Düz kod → `onVerified(authResponse)` → parent `login()` + `doSubmit()`.
  3. **done**: `<Alert success>` (`business.otp.success`) + **tək** "Bağla" düyməsi.
- `onVerified` `{ ok, error? }` qaytarır ki, POST özü uğursuz olsa **əsl səbəb** eyni modalda qalsın (generic "yenidən cəhd" YOX — bax [[feedback-clear-error-causes]]).

**Backend:** `BusinessApplication` entity + Flyway **V91** (`phone`, `addresses` jsonb, `email`, `working_hours`, `logo_url`, `cover_photo_urls` jsonb, `offers_*` ×4); `BusinessApplicationRequest` DTO (yeni sahələr **record sonunda**, positional test ctor-ları qorunur) + `submit()` (`addresses` trim/distinct + `address=[0]`, `contactEmail`, `phone`, `logoUrl`, `coverPhotoUrls`, `offers*`) + `seedShowroomProfileFromApplication()` → `dealer.setAddresses/setEmail/setPhone/setCoverPhotoUrls/setOffers*` (phone artıq buyer-facing seed olunur); `BusinessApplicationResponse` + `from()`/`withDocuments()`; OpenAPI + Dart client regen.
**Admin:** `BusinessApplicationSummary` — `business.phone`, iş saatları, xidmət badge-ləri, `addresses` siyahısı, `coverPhotoUrls` thumbnail-ları (redundant `contactPersonName` sahəsi çıxarıldı).

- [x] Breadcrumb (`Avto xidmətlər › Qoşul`) — `<Breadcrumbs>` (design system)
- [x] Bölmələnmiş, 2 sütunlu grid; eyni təyinatlı sahələr qruplaşdırılıb (phone+whatsapp, website+email)
- [x] Müraciət edənin şəxsi mobil sahəsi **silindi**; VÖEN **silindi**; şəhər **silindi**
- [x] Sol icon guide-ları + sağ `<InfoTooltip>` hint-ləri
- [x] `<AddressChipInput>` çoxlu ünvan; cover `multiple maxFiles={5}`; `WorkingHoursPicker` "Hər gün"
- [x] "Rəsmi nümayəndə" mətni düzəldildi + yuxarı qaldırıldı + marka required
- [x] Guest info alert silindi; tək `BusinessApplicationOtpModal` sihirbazı (phone→code→done)
- [x] Tam formaya uyğun skeleton
- [x] design-system komponentləri: `<WorkingHoursPicker>`, `<FileUpload>`, `<Breadcrumbs>`, `<Badge>`, `<Textarea>`, `<Checkbox>`, `<InfoTooltip>`, `<AddressChipInput>`, `<Modal>`, `<OtpInput>`
- [x] Testlər: public `BusinessApplicationView.*.test.tsx` **4 fayla bölündü** (`.test` render/lock 2 · `.validation` 2 · `.submit` 2 · `.guest` OTP 2 = 8) — hər jsdom worker yalnız ~2 tam forma mount etsin (hamısı bir faylda → worker heap-i aşırdı). Full public suite: 36 fayl / 147 test yaşıl · backend `BusinessApplicationServiceTest` (28) — yaşıl
- [x] **Mobil Faza 4 redizaynı (`business_application_screen.dart`, 2026-09-05)** — yuxarıdakı bütün dəyişikliklər Flutter formasına köçürüldü, veb ilə paritetdə: VÖEN sahəsi silindi; "Rəsmi nümayəndəyəm (Distributor)" bloku öz kartında **yuxarı** qaldırıldı (şirkət adından əvvəl), checked olduqda ən azı 1 marka required; telefon+WhatsApp və website+email cütləri `Row`-da qruplaşdırıldı; ünvan tək sahədən **çoxlu ünvan `ChipListField`**-ə keçdi (`addresses`); iş saatları/haqqında/logo-cover/xidmətlər `CollapsibleFormSection` (Flutter `ExpansionTile`) altında by-default bağlı qrupa yığıldı; guest info alert silindi (OTP-at-submit hinti kifayətdir); skeleton tam formaya uyğunlaşdırıldı (applicant + kart + 4 sahə + submit shimmer). Domain (`BusinessApplicationDraft`: `addresses/website/contactEmail/logoUrl/coverPhotoUrls/hasValidEmail`), remote data source, repository (`submit` bu sahələri ötürür) və controller (`addAddress/removeAddress/setLogo/removeLogo/addCoverPhoto/removeCoverPhoto`, `canSubmit` email validasiyası ilə) uyğun genişləndirildi. Dead ARB açarları (`businessTaxId`, istifadə edilməyən `businessActivitySalon`) silindi; `businessOfficialCheckbox` mətni veb ilə eyniləşdirildi. Testlər yazıldı/yeniləndi (`business_application_repository_impl_test.dart`, `business_application_controller_test.dart`, `business_application_screen_test.dart`) — çoxlu ünvan/logo-cover upload/email validasiyası ssenariləri daxil, işə salınmayıb (istifadəçi "test et" deyəndə)
- [x] **Mobil logo/cover şəkil yükləmə** — salon formundakı loqo/cover widget-ləri ortaq fayla çıxarıldı (`app/widgets/cover_and_logo_picker.dart`, `collapsible_form_section.dart`, `chip_list_field.dart`, `working_hours_field.dart` — `salon_screen.dart` da bu paylaşılan widget-lərə keçirildi), business remote data source-a `uploadImage` (mobil presign, salon repo ilə eyni axın) əlavə olundu, business controller-ə `setLogo/addCoverPhoto` bağlandı

### 6.2A TAP — OTP sihirbazını hər yerə tətbiq et (gələcək iş)

İstifadəçi: "bu ümumiyyətlə bütün hər yerdə tətbiq eəcəyik! bunu task kimi yaz amma hələlik burada tətbiq edəcəyik!"

- [ ] `BusinessApplicationOtpModal`-dakı **tək modal, 3 addım (phone → code → done), heç vaxt ikinci modal** naxışını ortaq komponentə çıxar (`@/modules/auth` altında, məs. `InlineOtpWizard`)
- [ ] Mövcud guest-OTP-at-submit yerlərini bu naxışa keçir: `OtpAuthFlow`, `PublishOtpModal` (elan yayımı), mobil `InlineOtpSheet`
- [ ] Davranış qaydaları: authed → addım yoxdur; guest → forma valid olduqda bir modal; error yerində; uğurda input-lar gizlənir, success + tək bağla düyməsi; əsl xəta səbəbi həmişə göstərilir
- [ ] Web + mobil paritet

### 6.6A Gələcək: çoxlu fəaliyyət növü (Mağaza / Servis / İcarə) — arxitektura qərarı

**Sual (istifadəçi):** gələcəkdə Mağaza və s. əlavə olunanda — ayrı formlar, yoxsa bir dynamic form?

**Tövsiyə: BİR dynamic form + bir endpoint + bir `business_applications` cədvəli** (`activityType` diskriminatoru ilə). Səbəb:
- Paylaşılan sahələr üstünlük təşkil edir (ad, şirkət, telefon, ünvan, şəhər, iş saatları, logo, cover, haqqında) — bunlar bütün tiplər üçün eynidir.
- Kataloq artıq vahid "Avto xidmətlər" hub-udur (tab-lar); admin növbəsi artıq vahiddir ("Səhifə müraciətləri" + tip çipi). Vahid müraciət axını buna uyğundur.
- `DealerBusinessType` enum onsuz da gələcək `primaryType` üçün anchor kimi saxlanılıb (§15A.6).

**Struktur:**
- `activityType` sahəsi: yalnız 1 tip canlıdırsa **select göstərilmir** (statik `Badge`). ≥2 tip canlı olanda real `<Select>` olur; seçim tip-spesifik bölməni dəyişir, paylaşılan sahələr mount qalır (input itmir).
- Tip-spesifik sahələr: Avtosalon → markalar / rəsmi nümayəndə / by-order; Mağaza → məhsul kateqoriyaları, çatdırılma; Servis → xidmət növləri, qəbul; İcarə → avtopark, günlük tarif. Bunlar **nullable sütunlar** və ya `jsonb type_specific` blob-da saxlanılır.
- `BusinessApplicationRequest`-ə `activityType` + tip-spesifik sahələr (yalnız uyğun tip üçün doldurulan) əlavə olunur.

- [ ] Bu yalnız Mağaza/Servis/İcarə canlı olanda başlanır — indi qeyd üçün

### 6.3 Logo / cover fallback — ✅ WEB TAMAMLANDI

- [x] Ortaq komponent: `apps/public/src/modules/dealers/components/DealerLogo.tsx` — `DealerLogo` + `DealerCoverFallback` + `dealerInitial()` (`/[\p{L}\p{N}]/u` + `toLocaleUpperCase('az')`, "i"→"İ")
- [x] **Dəyişdi (2026-09-04 — istifadəçi "logo yoxdursa default avtomobil logosu yerləşdirək"):** loqo fallback baş hərfdən → `CarIcon` glifinə (rəngli tonlu dairə fon saxlanılıb; `dealerInitial()` funksiya olaraq qalır, test edilir, sadəcə render-də istifadə olunmur)
- [x] `DealerCard` — logo → `DealerLogo`; cover yoxdursa ad mətn kimi
- [x] `SalonInfoCard` (elan detalı) — `DealerLogo`; `BuildingIcon`/`ListingImage` importları getdi
- [x] `DealerDetailView` header — `DealerLogo`; `DealerCoverSlider` (count===0) → ad mətn fallback
- [x] Test: `DealerLogo.test.tsx` (4, fallback testi indi SVG glif yoxlayır)

### 6.3A `/dashboard/verification` (salon profili) kiçik düzəlişlər — ✅ (2026-09-04)

- [x] **Şəhər (`city`) sahəsi silindi** (istifadəçi: "dashboard/verification buradan Şəhər fieldi sil") — `CityGridPicker` importu və UI bloku çıxarıldı. `form.city`/`fieldErrors.city` state-i qalır (mövcud saxlanmış dəyəri qorumaq üçün), sadəcə redaktə edilə bilmir; payload-da hələ göndərilir (backend sahəsi silinmir)
- [x] **"Hər gün" checkbox dizayna uyğunlaşdırıldı** (istifadəçi: "Hər gün checkbox bizim dizain-a uyğun deyil") — `WorkingHoursPicker`-də çılpaq `<input type="checkbox">` → paylaşılan `<Checkbox>` komponenti (`@cars/ui/components/Checkbox`, custom-çəkilmiş qutu, `CheckIcon`)
- [x] **VÖEN (`taxId`) sahəsi silindi** (istifadəçi: "VÖEN silinsin") — input çıxarıldı; `dash.verify.form.taxId` açarı özü qalır (admin `DealerFormModal`/`DealersView`-da hələ istifadə olunur, ayrı, `verified` etimad axını sahəsidir)
- [x] **"Təsdiqə göndər" + "Aktiv et" klikləyəndə "Loqonu yükləyin"/"Cover şəkil yükləyin" bloklayıcı xətaları silindi** (istifadəçi: "danışdıq ki çıxmasın, optionaldır") — backend: `DealerSalonService.submit()` `requireCompleteProfile()`(ad+loqo+cover) əvəzinə `requirePublishable()`(ad+telefon) istifadə edir — `activate()` ilə eyni minimal qapı. `requireCompleteProfile()` **yalnız** admin `verified`-nişan review-unda qalır (`approve(dealerId,...)`, `adminMarkReady()` — [[salon-review-vs-verify-systems]], qarışdırılmayıb). Frontend: `salonFormUtils.ts` `validateSalonFields`/`firstMissingRequiredField`-dən logo/cover yoxlaması çıxarıldı; loqo/cover başlıqlarındakı qırmızı `*` işarəsi silindi; cover/basic hint mətnləri "optional" dilinə uyğunlaşdırıldı. Fayl upload-un özündəki file type/size validasiyası (`FileUpload` `accept`, presign) **dəyişmədi** — sahə optional olsa da, faylın özü yüklənəndə hələ də doğrulanır
- [x] **"Diler profili" → "Avtosalon profili"** (istifadəçi: "Diler profili yazmaq düzgündür? Başqa nə yaza bilərik?") — bu səhifəyə həm Diler, həm Distributor gəlir, "Diler" rol-spesifik ad səhv idi. `dash.salon.nav/.title/.active.desc/.active.descPending/.ready.desc`, `dash.verify.approved.desc`, `business.activity.hint` (az/en/ru) — "dilerlər siyahısında" → "Avtosalonlar siyahısında" (EN: "showrooms list", RU: "автосалонов")
- [x] **Mobil ekvivalent (`salon_screen.dart`, 2026-09-05):** `SalonProfile.isComplete` (ad+loqo+cover) → `isPublishable` (ad+telefon, backend `requirePublishable()` ilə eyni) — `salon_controller.dart`, `salon_screen.dart` uyğunlaşdırıldı; VÖEN inputu silindi (`businessTaxId` açarı sonradan §6.2-də tamamilə silindi); cover üçün "*" tələb işarəsi silindi; sahələr 3 collapsible qrupa yığıldı (`_AccordionGroup` — Flutter `ExpansionTile`): Əsas məlumat (default açıq, ad+fəaliyyət+təsvir) · Əlaqə (şəhər+ünvan+veb+telefon+whatsapp+email+iş saatları) · Xidmətlər — hər qrupun bağlı halda bir sətirlik xülasəsi var (veb-in accordion-u ilə eyni fikir). "Salon profili" başlığı → "Avtosalon profili" (az/ru; en dəyişmədi, onsuz da rol-neytral idi). Yeni l10n açarları: `salonSectionEmpty/.Basic/.Contact`, `salonContactFilledCount`, `salonServicesSelectedCount`. Testlər yazıldı (`salon_profile_test.dart`, `salon_controller_test.dart`, `salon_screen_test.dart`) — VÖEN yoxdur + minimal-gate + accordion-tap ssenariləri daxil, işə salınmayıb (istifadəçi "test et" deyəndə). Mobil **iş saatları** widget-i hələ də köhnə "yalnız saat" formatındadır (gün-aralığı/"hər gün" dəstəyi yoxdur) — ayrıca gələcək iş kimi qeyd olunur, bu turda toxunulmadı.
- [x] **`business_application_screen.dart` mobil Faza 4 portu** — §6.2-də təfsilatı ilə qeyd olundu (yuxarı, "Mobil Faza 4 redizaynı" bəndi)
- [x] **Salon ekranı — 5 bölməyə veb-paritetli restrukturizasiya (2026-09-05 — istifadəçi: "avtosalon profilindı çox problemlər var, heç user friendly deyil, nə haradadır bilinmir, daxil oland kimi örtük şəkili açılır, veb də necədirsə elə olmalıdır"):** əvvəlki 3-qrup accordion (Əsas məlumat/Əlaqə/Xidmətlər, `CoverAndLogoPicker` isə heç bir qrupda deyil, ekranın başında **qeydsiz-şərtsiz açıq** göstərilirdi) → veb `SalonVerificationView`-ın öz 5 bölməsi ilə eyniləşdirildi: **Əsas** (şirkət adı+tagline) → **Media** (`CoverAndLogoPicker`, indi **bağlı default** öz bölməsində — istifadəçinin "daxil olan kimi açılır" şikayəti buradan idi) → **Haqqında** (təsvir, Əsas-dan ayrıldı) → **Əlaqə və yerləşmə** (ünvan/veb/telefon/whatsapp/email/iş saatları + yeni **read-only hesab telefonu** sətri, redaktə edilən salon telefonundan ayrı) → **Xidmətlər**. **Şəhər sahəsi tamamilə silindi** (veb-in özü də bunu artıq göstərmir — `_CityField`/`_CitySheet` ~140 sətir kod çıxarıldı). Hər bölmənin bağlı halında bir sətirlik canlı xülasəsi var (`_basicSummary/_mediaSummary/_aboutSummary/_contactSummary/_servicesSummary`), veb-in `AccordionSection` summary məntiqi ilə eyni (ad+tagline · "Loqo var"+"{n} şəkil" · təsvirin 70 simvollu qısaldılması · "{n}/5 dolduruldu" · "{n} xidmət seçilib"). `CollapsibleFormSection` ortaq widget-i sadələşdirildi: hər bölmənin açıq/bağlı vəziyyətini `PageStorageKey` əvəzinə açıq `ExpansibleController` idarə edir (səbəb: `PageStorageKey`-li `ExpansionTile` ilə içindəki naşırlanmamış `Scrollable` eyni storage identifikatorunu bölüşüb bool/double tip toqquşması ilə çökürdü — bax "Ətraflı" kliki çöküşü, iş saatı label bug-ı ilə eyni turda tapıldı); hint/summary mətn dəyişimi cəhdi (`ListenableBuilder`) Flutter-ın öz `!_dirty` reentrancy bug-ına toxundu, ona görə yalnız statik `summary` saxlanıldı. Testlər: `salon_screen_test.dart`-a 4 yeni test (şəhər yoxdur, Media bağlı başlayır, Haqqında ayrıdır, hesab telefonu read-only göstərilir) — 12/12 yaşıl. `business_application_screen.dart`-dakı tək `CollapsibleFormSection` çağırışı da yeni sadələşdirilmiş API-yə (`summary:`, `hint:` yox) uyğunlaşdırıldı. Commit `dd16f7d`.
- [x] **Hesab adı redaktəsi paritetı yoxlanıldı (2026-09-05)** — veb `DealerAccountView.tsx` dəyişikliyi ("Ad Soyad email ilə eyni bölmədə redaktə edilsin") əslində öz `BuyerProfileView.tsx`-inin naxışını təkrar istifadə etdi. Mobildə bu naxış onsuz da var idi: `PersonalProfileScreen` (`profile/personal`, bütün istifadəçilər — o cümlədən dealer — üçün ortaq) → `ProfileForm` artıq `firstName`+`lastName`+`email` **bir formada, tək "Yadda saxla"** ilə göndərir, telefon isə həmişə `enabled: false`. Mobil dashboard-da (`dashboard_screen.dart`) ayrıca ad/email redaktə UI-si yoxdur (yalnız başlıqda `companyName` göstərilir), ona görə veb-dəki köhnə problem (ayrı-ayrı "Hesab" bölməsində yalnız email redaktə edilirdi) mobildə heç vaxt olmayıb — əlavə port lazım deyil

### 6.4 Dublikat ad yoxlanışı (yeni)

- [ ] Backend: `submit` içində `companyName` üçün yoxlama
- [ ] Yeni `ErrorCode` (məs. `DEALER_COMPANY_NAME_TAKEN`) + `az/en/ru` mesaj
- [ ] Repo: `Dealer.existsByCompanyNameIgnoreCase(trim)` **və** `ImporterApplication`-da `status = PENDING` üçün eyni yoxlama
- [ ] Müqayisə: `trim` + çoxlu boşluğu tək boşluğa endirmə + böyük/kiçik hərfdən asılı olmayan (`IgnoreCase`)
- [ ] Davranış: **birbaşa blok** — `DEALER_COMPANY_NAME_TAKEN`, aydın mesaj; admin flag yox
- [ ] Frontend: xətanı ad sahəsinə bağlamaq, `getApiErrorMessage` ilə real mesaj
- [ ] Öz PENDING müraciətini yenidən göndərmək istisna (eyni user, eyni ad → blok deyil)

### 6.5 Diler vs Distributor (Avtosalon daxilində — **İMPORTER YOXDUR**)

Köhnə "Avtosalon vs İmporter" bölgüsü **ləğv**. İndi Avtosalonun bir tipi var,
onun içində iki rol:

| Rol | Necə seçilir | Elan səlahiyyəti | Elan nişanı (aşağıda §6.7 matrisi) |
|---|---|---|---|
| **Diler** (adi avtosalon) | "Rəsmi nümayəndəyik" **işarələnmir** | Sifarişlə seçimi var | `Salon` (adi) / `Sifarişlə` (by-order seçiləndə) |
| **Distributor** (rəsmi nümayəndə) | "Rəsmi nümayəndəyik" **işarələnir** + markalar seçilir | Sifarişlə seçimi var **+** seçdiyi markalar üzrə `Rəsmi` talonu | `Rəsmi` (marka uyğun & by-order deyil) / `Sifarişlə` (by-order seçiləndə — marka və rəsmi statusdan asılı olmayaraq, **prioritetli**) |

- [ ] Checkbox işarələnəndə: **tam marka siyahısı, multi-select** + etiket **"Rəsmi nümayəndəsi olacağınız markaları seçin"** (`business.official.makes`)
- [ ] Submit → `makes` payload; admin approve → `grantMakes(..., OFFICIAL_REPRESENTATIVE)` (mövcud kod)
- [ ] İşarələnmirsə: `officialRepresentative = false`, `makes = []`
- [ ] `businessType` **hər iki halda `SHOWROOM`** — Distributor ayrıca tip DEYİL, `officialRepresentative` bayrağıdır
- [ ] `IMPORTER` biznes tipi, `operatesSalon` radio — **geri qaytarılmır / silinir** (§15A)
- [ ] "Rəsmi" nişanı yalnız admin marka qrantından sonra — checkbox avtomatik nişan vermir
- [ ] "İdxalçı" kimi fəaliyyət → ayrıca tip deyil, **subtitle** sahəsində mətn kimi (§6.2 #5)

### 6.6 Açıq suallar — biznes müraciəti

| # | Sual | Cavab (2026-09-03) |
|---|---|---|
| Q1 | VÖEN required, yoxsa optional? | ✅ **Optional** — `verified` nişanı üçün sonra toplanır |
| Q2 | Müraciət edən şəxsin adı — tək sahə? prefill? hesaba yazılır? | ✅ Tək "Ad Soyad" sahəsi, prefill, submit-də hesaba yazılır |
| Q3 | Mobil nömrə — read-only, yoxsa redaktə? | ✅ **Read-only**, hesabdan; redaktə "Hesab" bölməsində |
| Q4 | Fəaliyyət növü select — 1 seçim, yoxsa 4? | ✅ **4 seçim**, 3-ü disabled "Tezliklə" |
| Q5 | `salonStatus` — silinir, yoxsa approve-da `ACTIVE`? migration? | ✅ **Dəyişdi (2026-09-04):** Approve-da `READY` (canlı deyil), sahib "Yayımla" ilə `ACTIVE` edir; admin dialoqunda "dərhal yayımla" checkbox-u istəyə bağlı publish edir. Ayrıca migration lazım deyil (§6.1.2) |
| Q6 | Fəaliyyət detalları — formada, yoxsa yalnız sonra? | ✅ **"Əlavə xidmətlər" düyməsi** — kliklədikdə açılan bölmə; istəyən müraciət zamanı doldurur, istəməyən sonra profil editində |
| Q7 | Dublikat ad — yoxlama scope-u və davranışı | ✅ **Blok: canlı `Dealer` + `PENDING` müraciət**-ə qarşı; böyük/kiçik hərf + boşluqdan asılı olmayan; birbaşa blok, aydın xəta; admin flag yox |
| Q8 | "Düzəliş tələb et" (CHANGES_REQUIRED) qalsın? | ✅ **Bəli** — `REJECTED` + səbəb, forma yenidən açıq (mövcud) |

### 6.6.2 Admin panel

**Dizayn qərarı verildi — bax §15** (vahid "Səhifə müraciətləri" növbəsi + tip
filtri) və **§15A** (IMPORTER tipinin silinməsi). Bütün suallar qapalıdır:

- [x] `DealerBusinessType` enum **saxlanılır** (tək `SHOWROOM`); gələcək `primaryType` üçün anchor. Silmək yalnız kosmetik + migration riski.
- [x] `ImporterApplication*` adları **saxlanılır** — bu buraxılışda yalnız IMPORTER *tipi* + ona aid ölü kod silinir. Endpoint `/dealers/me/importer-application` qalır. Rename istənilsə ayrıca, endpoint alias-lı PR.

### 6.7 Elan kartı nişanları — dəqiq matris (artıq mövcud məntiq, dəyişmir)

| Elan sahibi | Elanın by-order seçimi | Elanın markası | Görünən talon |
|---|---|---|---|
| **Diler** (adi avtosalon) | yox | — | **Salon** |
| **Diler** | **bəli** | — | **Sifarişlə** |
| **Distributor** | yox | rəsmi qrant olan markadan | **Rəsmi** |
| **Distributor** | yox | qrant olmayan marka | **Salon** |
| **Distributor** | **bəli** | istənilən (rəsmi statusdan asılı deyil) | **Sifarişlə** *(prioritetli — Rəsmi-ni üstələyir)* |
| **Adi user (BUYER)** | — | — | **heç nə** (salon/dist/rəsmi kartı yoxdur) |

- [ ] Bu davranış `ListingDetailBadges`, `CarCard`, `ListingImageBadges`-də **artıq mövcuddur** — toxunulmur, yalnız test-lə qorunur
- [ ] `Salon` nişanı üçün dealer `verified` olmalıdır (`requireVerifiedDealerForShowroom`)
- [ ] Elan detalında rəsmi kimlik ayrıca `SalonInfoCard`-da (header badge deyil); `SalonInfoCard`-da **subtitle** (`tagline`) da göstərilir (§6.2 #5)
- [ ] `Sifarişlə` seçimi elan yaradan zaman qoyulur — rəsmi statusdan asılı deyil

---

## 7. Profil kartı — hər element

- [x] `DealerCard`: logo (yoxdursa §6.3 baş hərf), şirkət adı, fəaliyyət/tagline, ünvan + şəhər, `Rəsmi nümayəndə` nişanı, profilə keçid
- [x] Cover yoxdursa §6.3 mətn fallback
- [x] İzləyici / Paylaşım / reytinq **əlavə edilmir** (tunel kopyalanmır)
- [x] Grid: 2 sütun mobil, 3 md, 4 xl (mövcud, WEB)
- [x] Yalnız `ACTIVE` avtosalonlar

**Mobil grid (2026-09-05 — istifadəçi tunel.az skrinşotu göstərib: "dizain təxminən buna oxşasın, tam kopya olmaz amma iki sıra düzülüş idealdır, yaradıcı dizain olmalıdır"):**

`dealer_directory_screen.dart` tək sütunlu `ListView` (`DealerInfoCard` sətirləri) → **2 sütunlu `SliverGrid`** (`CustomScrollView`: banner+tab-lar header sliver + grid sliver + `loadingMore` üçün alt spinner). Yeni `DealerGridCard` widget-i (`features/dealer/presentation/widgets/dealer_grid_card.dart`) — tunel-i hərfi-hərfinə kopyalamır, öz dizaynımızdadır: ad-hash-lənmiş rəngli header zolağı (cover foto API-də yoxdur, hər kart fərqli tonda) + üzərinə çıxan loqo (və ya loqo yoxdursa avtomobil qlifi, §6.3 web `DealerLogo.tsx` ilə eyni məntiq) → ad + `Rəsmi nümayəndə` nişanı → tagline/ünvan → alt zolaqda "N aktiv elan" çipi + ox. `DealerInfoCard` (elan detalında tək dealer sətri üçün) **toxunulmadı** — ayrı widget, ayrı istifadə yeri.

Yan-tərəf düzəlişlər (eyni turda aşkarlanan, ayrıca fix tələb etməyən):
- **Bug fix:** `DealerRepositoryImpl._mapSummary()` `officialRepresentative`-i heç vaxt map etmirdi → siyahıda "Rəsmi nümayəndə" nişanı əsla görünmürdü. Düzəldildi.
- Yeni ortaq `DealerLogo` widget-i (`dealer_logo.dart`): loqo varsa şəkil (`BoxFit.contain` — `cover` deyil, loqo kəsilməsin deyə), yoxdursa ad-hash-lənmiş 6 ton (rose/amber/emerald/sky/violet/slate — web `initialTone()` ilə eyni) + avtomobil ikonu. `DealerInfoCard`-ın köhnə hərf-fallback-ı (`_initial()`) bu widget-ə keçirildi ki, eyni dealer-in loqosuz görünüşü grid-də və elan detalında **eyni** olsun (əvvəllər ikisi fərqli idi: grid ~~hərf~~, detal sətri də hərf — indi ikisi də ikon).
- Yeni l10n açarı `dealerActiveListingsCount` ("{count} aktiv elan" — web `dealer.active.listings` ilə eyni mətn, mövcud `dealerListingsCount` ("{count} elan") fərqli semantika daşıdığı üçün ayrıca saxlanıldı).

Testlər: `dealer_logo_test.dart`, `dealer_grid_card_test.dart` (yeni — overflow-reqressiya testi daxil, real grid-hüceyrə ölçüsündə), `dealer_info_card_test.dart` (fallback ikon testi), `dealer_directory_screen_test.dart` (grid-şəkilli skeleton + 2-sütun assert), `dealer_repository_impl_test.dart` (`officialRepresentative` map testi) — hamısı yazılıb, işə salınmayıb (istifadəçi "test et" deyəndə).

**Kart v2 düzəlişi (2026-09-05 — simulatorda baxandan sonra istifadəçi: "cover şəkillər görünmür və kartlar sanki adamın gözünü qamaşdırır, tam da kart formasında görmək olmur, bir az rənglərə də diqqət edərsən, kartlarda əsas məlumatları göstərək: ad, qısa təsvir (varsa), təsvir (varsa), ünvan və elan sayı, gələcəkdə reytinq də kiçik formada ulduzlarla göstərəcəyik"):**

Kök səbəb: `MobileDealerSummaryResponse` (backend) **qəsdən** `description`/`coverPhotoUrl`-u kəsirdi ("detail-only, yalnız profildə lazımdır" — köhnə javadoc), amma veb `DealerCard.tsx` əslində tam `DealerPublicResponse`-dan işlədiyi üçün onsuz da hər ikisini göstərirdi — mobil "yığcam" summary DTO-su bu tələbi qabaqcadan nəzərə almamışdı. İndi düzəldildi:

- **Backend:** `MobileDealerSummaryResponse` record-a `description` + `coverPhotoUrl` əlavə edildi (`from()` mapper də), `docs/openapi/mobile-v1.json` + `avtoline_mobile_api` Dart paketi `scripts/generate-mobile-api.sh` ilə yenidən generasiya olundu. `MobileDealerSummaryResponseTest` yeniləndi.
- **Mobil domain:** `DealerSummary`-yə `description`/`coverPhotoUrl` əlavə edildi, `DealerRepositoryImpl._mapSummary()` bunları map edir.
- **Kart dizaynı yenidən işləndi** (`dealer_grid_card.dart`): əvvəlki versiyada bütün header zolağı ad-hash-lənmiş **doymuş** rənglə (rose/amber/…) doldurulmuşdu — bu "gözü qamaşdırdı". İndi: header **əsl cover foto** (varsa, `BoxFit.cover`) göstərir; yoxdursa **neytral** boz-slate gradient fallback (veb `DealerCoverFallback` ilə eyni məntiq) — ad-hash-lənmiş ton yalnız **kiçik loqo çipində** qalır (veb-də də belədir, mən əvvəlki turda bunu bütün header-ə səhv tətbiq etmişdim). Kartın "kart kimi görünməməsi" problemi üçün incə border-in yanına **kölgə** (`AppShadows.card`) əlavə olundu ki, səhifə fonundan aydın seçilsin. Header hündürlüyü 64→92px (daha real "cover" nisbəti). Yeni **təsvir sətri** (description, 2 sətrə qədər, tagline-dan sonra) əlavə olundu — kart tərkibi indi: ad + nişan → tagline/rəsmi mətn → təsvir (varsa) → ünvan (varsa) → alt zolaqda aktiv elan sayı. Kart hündürlüyünə uyğun `childAspectRatio` 0.72→0.62 (grid və skeleton).
- **Reytinq (ulduzlar):** istifadəçi bunu **gələcək iş** kimi qeyd etdi (backend-də reytinq sistemi hələ yoxdur) — kodda `// TODO` şərhi qoyuldu, bu turda tətbiq edilmədi.

Testlər yeniləndi: `dealer_grid_card_test.dart` (cover-varsa/yoxdursa, təsvir sətri, yeni ölçülərdə overflow-reqressiya), `dealer_repository_impl_test.dart` (mobil + backend `description`/`coverPhotoUrl` map testləri).

**Vacib əməliyyat qeydi:** cover/təsvir simulatorda ilk baxışda **hələ də boş** görünürdü — səbəb backend kodunu dəyişəndən sonra canlı `mvn spring-boot:run` prosesinin restart edilməməsi idi (Java class-ları runtime-da hot-reload olmur). Backend restart edildi, bundan sonra düzgün göründü. **Nəticə:** bu layihədə backend DTO/response dəyişikliyi hər zaman canlı serverin restartını tələb edir — mobil/veb tərəf kodu nə qədər düzgün olsa da, server köhnə class-larla işləyərkən yeni sahələr həmişə `null` qayıdacaq.

**Kart v3/v4 incəlik keçidi (2026-09-05 — eyni gündə ikinci baxışdan sonra istifadəçi: "cover şəkillər bir az kənara çıxır", "logo kənarına ağ boşluq verdiyin üçün qara logolarda kənar ağ görünür", "təsvir ilə ünvan bir-birindən seçilmir, font/rəng/düzülüşə də diqqət et", "sağa ox işarəsinin nə olduğunu bəzi userlər anlamır"):**

- **Cover-un "kənara çıxması":** header-in `Stack`-i (`clipBehavior: Clip.none` — loqonun aşağı daşması üçün lazımdır) cover şəklinin özünü qorumurdu; indi cover/fallback ayrıca **`ClipRRect`** ilə (yalnız yuxarı künclər dəyirmi) örtülüb — kartın kənarından heç vaxt çıxa bilməz, loqonun daşması təsirlənmir. Header 92→108px (daha az aqressiv kəsim).
- **Qara loqolarda ağ "halo":** `DealerLogo`-ya yeni `badge` parametri əlavə olundu — `true` olduqda loqo **ağ həlqə (2px) + yumşaq kölgə** ilə "nişan" kimi çərçivələnir (veb-in öz `border-2 border-white shadow-md`-i ilə eyni), ağ boşluq artıq təsadüfi görünmür, qəsdən dizayn edilmiş nişan kimi oxunur. Yalnız grid kartında (`badge: true`) — `DealerInfoCard`-ın sətir loqosu foto üzərinə çıxmadığı üçün `badge: false` (default) qalır.
- **Təsvir/ünvan qarışması:** təsvir **kursiv**, ikon yoxdur ("salonun öz sözləri" kimi oxunur); ünvan **qalın + tünd rəng + lokasiya ikonu** (aydın "fakt" kimi seçilir) — aralarındakı boşluq 3→6px artırıldı ki, vizual olaraq ayrı bloklar kimi görünsün.
- **Anlaşılmayan ox işarəsi:** alt zolaqdakı tək `chevron_right` ikonu **"Daha ətraflı ›"** mətni ilə əvəzləndi (mövcud `dealerCardCta` açarı, `DealerInfoCard`-la eyni söz — DRY). Yer açmaq üçün elan sayı "N aktiv elan" tam ifadəsindən **ikon+rəqəm** formatına (`🚗 128`) sıxıldı — tam ifadə `Semantics(label:...)` vasitəsilə screen reader üçün saxlanılıb, vizual olaraq yalnız rəqəm görünür. Bax [[feedback-mobile-ui-discoverability-and-structure]] (ikon-yalnız düymələr toxunma ilə aşkarlanmır — bu, elə həmin qaydanın başqa bir təzahürüdür).

Testlər yeniləndi: `dealer_logo_test.dart` (`badge` parametri — ağ həlqə+kölgə var/yox, ölçü sabit qalır), `dealer_grid_card_test.dart` (ad/ünvan 2-sətir, Spacer-lə footer sabitlənməsi, kompakt say + `Semantics` etiketi, "Daha ətraflı" mətni).

**Real-cihaz düzəlişi (2026-09-05 — istifadəçi simulator skrinşotu göndərdi):**

- **"BOTTOM OVERFLOWED BY 2.4 PIXELS"** — real dilerlərdə (`Otokoç Azerbaijan – İkinci əl`: 2-sətirlik ad + "Rəsmi nümayəndə" + təsvir + ünvan birlikdə) hesabladığım worst-case hündürlükdən 2.4px artıq çıxdı. `childAspectRatio` 0.58→**0.5** (grid + skeleton), test-in bağlı hüceyrə ölçüsü 178×307→**178×356**. Yeni reqressiya testi əlavə olundu — məhz bu real kombinasiyanı (uzun ad + `official` + təsvir + ünvan) təkrarlayır, `pumpCard`-a `companyName` parametri əlavə edildi ki, bunu simulyasiya etmək mümkün olsun.
- **Loqonun ətrafında ağ boşluq** (skrinşotda "111 Xəzər", "Kinetic Electro Cars" kimi tünd/qara loqolarda aydın görünürdü) — `DealerLogo`-nun daxili şəkil padding-i (`innerSize * 0.08`) çox böyük idi; çoxu yüklənən loqo artıq kvadrat, tünd fonlu, şəffaf olmayan şəkildir (əlavə "nəfəs yeri" lazım deyil) → `innerSize * 0.02`-yə endirildi.

---

## 8. Empty / error state-lər

| Hal | Davranış |
|---|---|
| Axtarış nəticəsi 0 | Banner + tab qalır; altda "Uyğun avtosalon tapılmadı" (`dealers.empty` / `.desc`) |
| Kataloq API xətası | Banner + tab qalır (müraciət axını nəticələrdən asılı deyil); kartların yerində sakit boş state |
| Passiv tab | Seçilmir; seçilsə belə "Tezliklə" placeholder |
| Forma submit xətası | `getApiErrorMessage` ilə real səbəb göstərilir — generic "yenidən yoxlayın" **yox** |

---

## 9. Köhnə kabinet girişinin silinməsi — ✅ TAMAMLANDI

- [x] Silindi: `apps/public/src/app/(main)/account/business/page.tsx` (+ qovluq)
- [x] `AccountTabs.tsx` — "Biznes" bəndi + `showBusinessBadge` + `useBusinessTabAttention` istifadəsi silindi
- [x] `useBusinessTabAttention.ts` (+ `.test.ts`) silindi
- [x] **Yeni form route:** `apps/public/src/app/(main)/avtosalonlar/qosul/page.tsx` → server component, `AuthGuard` **YOX** — `BusinessApplicationView` birbaşa (guest OTP-at-submit §6.1.1 ✅)
- [x] `AccountTabs.test.tsx` yeniləndi (3 tab, Biznes yox)
- [ ] Mobil "Biznes" girişi — §14 ilə birlikdə

---

## 10. Keçid nöqtələri (nav) + Footer ✅ (public 148 · shared 44 · mobil 52 — yaşıl)

**Qərar (istifadəçi):** Web Navbar linki + Mobil Home giriş bloku + Footer etiketi düzəlişi.
(Mobil bottom-nav-a 5-ci tab **əlavə edilmir**.)

### Web
- **`Navbar.tsx`** — sağ nav klasterində "Avto xidmətlər" ghost link (`t('autoServices.title')`) →
  `localizeHref(locale, '/avtosalonlar')`. `hidden lg:inline-flex` (dar ekranda bar-da yer yoxdur; footer örtür).
- **`FooterChrome.tsx`** — `footer.corporate` bölməsi yenidən sıralandı:

| Link | Əvvəl | İndi |
|---|---|---|
| `footer.autoServices` (**yeni açar**) | — | `/avtosalonlar` — "Avto xidmətlər" (hub) |
| `footer.dealersHelp` | `/komek/avtosalonlar` | dəyişmir (Q2 — Avto xidmətlər guide-i sonraya) |
| `footer.businessApply` | `/avtosalonlar` | **`/avtosalonlar/qosul`** — etiket "Biznes hesabına müraciət" qalır, indi birbaşa formaya aparır |
| ~~`footer.importerHelp`~~ | `/komek/idxalcilar` | silindi (§15A.4) |

- i18n: `footer.autoServices` (az "Avto xidmətlər" / en "Auto services" / ru "Автоуслуги")

### Mobil
- **`home_screen.dart`** — "Elan yerləşdir" düyməsindən sonra `OutlinedButton.icon`
  (`Icons.storefront_outlined` + `l10n.autoServicesTitle`) → `DealerDirectoryRoute().push`.
  Auth `if` blokundan kənarda — **hər kəsə görünür**. Test: `home_screen_test.dart` +1.
- **`dealer_directory_screen.dart`** — AppBar başlığı `dealerDirectoryTitle` ("Avtosalonlar") →
  **`autoServicesTitle`** ("Avto xidmətlər") — web H1 ilə parity. İlk tab yenə "Avtosalonlar" (aktiv).
- l10n: yeni `autoServicesTitle` (az/en/ru) + `flutter gen-l10n`.
- Profil-dəki "Avtosalonlar" alət kartı da qalır (ikinci keçid).

### Hələ qalan
- Q2: `/komek/avto-xidmetler` guide səhifəsi (`PATH_DEALERS_HELP` marşrutu, məzmun, redirect, sitemap) — ayrıca buraxılış

---

## 11. Backend — ✅ TAMAMLANDI (564 test yaşıl, 2026-09-03)

### `BusinessApplicationRequest.java` (DTO — `ImporterApplicationRequest`-dən rename)

- [x] `firstName`/`lastName`/`email`/`notes` — `@NotBlank`-siz (optional, köhnə client)
- [x] `companyName` — `@NotBlank` qalır
- [x] `taxId` — optional (`@Size(max=50)`)
- [x] `businessType` və `operatesSalon` sahələri **silindi**
- [x] `applicantName` (`@Size(max=150)`) — tək "Ad Soyad", `applyAccountFields` boşluqla bölür
- [x] `tagline` (`@Size(max=80)` — `Dealer.tagline` ilə eyni) — subtitle
- [x] `whatsapp` — optional; format `normalizeOptionalWhatsapp`-də (blank → null)
- [x] `makes` — `officialRequested` olduqda dolur, əks halda `[]`

### `BusinessApplicationService.submit(...)`

- [x] `applyAccountFields` — `applicantName` → `firstName`/`lastName` (ilk boşluqla bölünür); köhnə client `firstName`/`lastName`/`email` göndərə bilər; dəyişməyibsə `save` çağırılmır
- [x] `normalizeCompanyName` (trim + `\s+`→` `) → dublikat yoxlanışı → `DEALER_COMPANY_NAME_TAKEN`
- [x] `makes` yalnız `officialRequested` olduqda saxlanılır
- [x] `tagline` → application-a yazılır
- [x] `businessType` həmişə `SHOWROOM`; `operatesSalon` daxili `true` sabit
- [x] `email` köhnə client-də başqasında varsa → `AUTH_EMAIL_IN_USE`

### `BusinessApplicationService.approve(...)` — tək mərhələ (§6.1)

- [x] `seedShowroomProfileFromApplication` — `salonStatus` → `ACTIVE` (DRAFT əvəzinə); `tagline` seed olunur; ünvan/website/notes/whatsapp seed-i saxlanılır
- [x] `DealerVerificationRequest` (verified axını) approve-u bloklamır — ayrı qalır
- [x] `grantMakes(..., OFFICIAL_REPRESENTATIVE)` — dəyişmir
- [x] `NotificationService.businessApplicationApproved` — sadələşdi (importer branch silindi), link `/dashboard`

### `ErrorCode` + repo

- [x] `ErrorCode.DEALER_COMPANY_NAME_TAKEN("dealer.company_name_taken")` + `errorMessages.ts` (az/en/ru)
- [x] `DealerRepository.existsByCompanyNameIgnoreCase` + `BusinessApplicationRepository.existsPendingWithCompanyNameForOtherUser`

### Flyway

- [x] `V87__business_application_tagline.sql` (əvvəl `importer_...`) — `tagline VARCHAR(80)`
- [x] `V88__drop_importer_business_type.sql` — `business_type='IMPORTER'` → `'SHOWROOM'` (dealers + applications)
- [x] `V89__salon_single_stage_activate.sql` — `salon_status IN (DRAFT,PENDING_REVIEW,READY)` → `ACTIVE`
- [x] `V90__rename_importer_applications_table.sql` — cədvəl + indekslər `business_applications`

### IMPORTER + rename (§15A)

- [x] `DealerBusinessType.IMPORTER` silindi; `MobileListingPolicyResponse.SellerType.IMPORTER` silindi
- [x] Bütün `Importer*` siniflər/identifikatorlar → `Business*` (main + test)
- [x] Endpoint `/dealers/me/business-application` (web + mobil), admin `/admin/business-applications`
- [x] `docs/openapi/mobile-v1.json` yenidən generasiya olundu
- [x] Testlər: `BusinessApplicationServiceTest` (26, yeni testlərlə), `DealerControllerValidationTest`, `CarServiceOrderListingIntegrationTest`, mobil response testləri — hamısı yaşıl
- [ ] Elan kartı nişan məntiqi (`isOfficial`/`hasShowroom`/`availableByOrder`) — **dəyişmir** (§6.7)
- [ ] Admin controller endpoint-ləri — `/dealers/me/importer-application` adı **qalır** (qərar §15A.6); approve davranışı §6.1

---

## 12. Frontend — types + public form — ✅ TAMAMLANDI (public: 147 test yaşıl)

- [x] `packages/types` — `DealerBusinessType = 'SHOWROOM'` (IMPORTER silindi); `ImporterApplication` → `BusinessApplication` (+ `tagline`); `ImporterApplicationStatus` → `BusinessApplicationStatus`
- [x] `dashboardApi.submitBusinessApplication` payload: `{ applicantName, companyName, tagline?, taxId?, address?, officialRequested?, makes, whatsapp? }` — endpoint `/dealers/me/business-application`
- [x] `BusinessApplicationView.tsx` yenidən quruldu (§6.2): fəaliyyət növü **Select** (4 seçim, yalnız Avtosalon; digərləri disabled "tezliklə"), "Ad Soyad" (prefill + `patchUser` split), mobil **read-only** hesabdan, **subtitle** (`tagline`), VÖEN/ünvan optional, WhatsApp optional, "Rəsmi nümayəndəyik" → `MakeMultiChipPicker`
- [x] `Select` komponentinə `options[].disabled` dəstəyi (`@cars/ui`)
- [x] i18n: 10 yeni `business.*` açar (az/en/ru): `applicantName`, `mobile(.hint)`, `tagline(.hint)`, `activity.comingSoon/store/service/rental`, `formHint`
- [x] `DealerDetailView` — `businessType === 'IMPORTER'` breadcrumb branch silindi
- [x] `BusinessApplicationView.test.tsx` — 9 test (qısa forma, dublikat-yox validation, WhatsApp optional, Diler submit + patchUser, Distributor picker göstər/gizlə, PENDING/REJECTED panel)
- [ ] **Logo/cover fallback komponenti (§6.3)** — hələ deyil (deferred; fallback backend-də ACTIVE-siz salon üçün lazımdır, kart tərəfində)
- [ ] **"Əlavə xidmətlər" açılan bölmə (§6.2 #12)** — backend model yoxdur (dealer service flags); deferred

## 12A. Admin — IMPORTER təmizliyi ✅ (admin: 12 test yaşıl, tip-check 0 xəta)

- [x] `adminUnseen.ts` — `UNSEEN_DEALERS_KEY` yalnız `SHOWROOM`
- [x] `sidebarSlice` + `useSidebarPendingCounts` + `Sidebar.tsx` — `unseenBusinessDealers` / `/idxalcilar` badge mexanizmi silindi
- [x] `App.tsx` — `/idxalcilar` route → `/avtosalonlar`-a redirect; `<DealersView />` prop-suz
- [x] `adminNav.ts` — `/idxalcilar` nav bəndi + `GlobeIcon` silindi
- [x] `DealersView` — `businessType` prop-u getdi (daxili `'SHOWROOM'` sabit); title/tab/storageKey sadələşdi
- [x] `BrandAuthorizationsModal` — "biznes tipi seç" (SHOWROOM/IMPORTER) düymələri + `updateBusinessType` silindi
- [x] `BusinessApplicationSummary` — "fiziki salon var/yox" badge → **Diler / Distributor rol badge**; `tagline` sahəsi əlavə; i18n `admin.business.role.diler/.distributor` (az/en/ru)
- [x] `BusinessApplicationsView` — tip sütunu: `Avtosalon` + rol badge
- [x] `DealerFormModal` — IMPORTER/SHOWROOM branşları → `isEdit && source`
- [x] `BusinessApplicationSummary.test.tsx` — yeni fixture (`tagline`) + rol testləri

### §15 vahid növbə redizaynı — ✅ ƏSAS HİSSƏ TAMAMLANDI

- [x] Başlıq **"Səhifə müraciətləri"** (`admin.business.title` az/en/ru yeniləndi)
- [x] **Tip çipi:** `Avtosalon` (tək aktiv; gələcək tiplər üçün yer)
- [x] **Status çipləri:** Yoxlanılır (PENDING, default) · Aktiv (APPROVED) · İmtina edilib (REJECTED) — `status.*` açarları reuse
- [x] Backend: `AdminController` GET `/business-applications?status=` (default PENDING); `BusinessApplicationService.byStatus(status, pageable)`; test `byStatus_filtersTheAdminQueue`
- [x] Frontend: `useGetBusinessApplicationsQuery({ ...queryParams, status })`; RTK query tipi genişləndi
- [x] Approve/reject/edit yalnız PENDING çipində görünür (cədvəl + detal modalı `reviewable` prop)
- [x] Detal modalında approve xəbərdarlığı **dəyişdi (2026-09-04):** "Təsdiqdən sonra səhifə dərhal yayımlanmır — sahib profili nəzərdən keçirib özü yayımlayır" (`admin.business.approveGoesLive`) + **"Təsdiqlə və dərhal yayımla"** checkbox-u (`admin.business.publishNowCheckbox`/`.publishNowHint`) → `approve({id, publish: true})`

### §15 qalan (kiçik / sonra)

- [ ] **"Bloklu" statusu** — yeni `BusinessApplicationStatus.BLOCKED` + `block()` endpoint + migration + "bloklanmış user resubmit edə bilmir" məntiqi (ayrıca domen işi)
- [ ] Tip-fərqli detal bloku (Mağaza/Servis gələndə)
- [x] Köhnə i18n açarları + `/komek/idxalcilar` content page təmizliyi — bax §15A.4 ✅

---

## 13. i18n açarları

### Əlavə (`autoServices.*`)

```
autoServices.title              = Avto xidmətlər
autoServices.subtitle           = Avtosalonlar, servislər və mağazalar bir arada
autoServices.search.placeholder = Səhifə, xidmət və ya mağaza axtar
autoServices.banner.title       = Avtosalonunuzu Avtoline-da açın
autoServices.banner.desc        = Pulsuz avtosalon səhifəsi: bütün stok elanlarınız bir yerdə, hər gün minlərlə alıcının qarşısında.
autoServices.banner.soon        = Mağaza, servis və icarə — tezliklə
autoServices.banner.cta         = Avtosalon yarat
autoServices.tab.showroom       = Avtosalon
autoServices.tab.store          = Mağaza
autoServices.tab.service        = Servis
autoServices.tab.rental         = İcarə
autoServices.tab.comingSoon     = Tezliklə
autoServices.cta.create         = Səhifə yarat
autoServices.cta.status         = Müraciətin vəziyyəti
autoServices.cta.reapply        = Müraciətə bax
autoServices.cta.completeProfile= Profili tamamla
autoServices.cta.dashboard      = İdarəetmə panelinə keç
```

Forma (§6.2) üçün əlavə/dəyişən açarlar:

```
business.activity.type          = Fəaliyyət növü            (select label; köhnə operatesSalon radio açarları əvəzinə)
business.applicantName          = Müraciət edən şəxsin adı
business.mobile                 = Mobil nömrə
business.mobile.readonlyHint    = Hesabınıza bağlı nömrə. Dəyişmək üçün Hesab bölməsinə keçin.
business.tagline.label          = Qısa təsvir   (mövcud `business.subtitle` kabinet açarı ilə qarışdırma)
business.tagline.hint           = İstəyə bağlı — fəaliyyətinizi bir cümlə ilə (məs. "Avtomobillərin xaricdən gətirilməsi"). Səhifədə və elanlarda görünür.
business.additionalServices     = Əlavə xidmətlər
business.additionalServices.hint= İstəyə bağlı — indi doldura və ya sonra profildə əlavə edə bilərsiniz.
business.official.makes         = Rəsmi nümayəndəsi olacağınız markaları seçin   (mövcud açar — bərpa)
error.dealer.companyNameTaken   = Bu adla artıq bir səhifə var. Başqa ad seçin.
```

- [ ] `az.ts`, `en.ts`, `ru.ts` — üçü də
- [ ] Backend `ErrorCode.DEALER_COMPANY_NAME_TAKEN` mesajı `errorMessages.ts`-ə də

### Public formada artıq işlənməyən (silinmir — admin köhnə müraciətləri göstərir)

- `business.activity.label` / `.hint` / `.salon` / `.noSalon`
- `importer.website`, `importer.notes`, `importer.notesHint`
- `business.contactPerson`

> Qeyd: `admin.business.activity*` və admin summary `detail.operatesSalon`/`notes` göstərməyə davam edir — bu açarları silmək **olmaz**.

### Dəyişən

- `footer.businessApply` — Q1 təsdiqinə görə
- `business.title` / `business.subtitle` — kabinet başlığı idi; indi yalnız banner/forma başlığında; mətn saxlanıla bilər

---

## 14. Mobil parity (Flutter) — ✅ TAMAMLANDI (554 app testi + generated package yaşıl)

- [x] `avtoline_mobile_api` — `scripts/generate-mobile-api.sh` ilə tam regen: `Importer*` → `Business*` model/api/doc; `BusinessApplicationRequest` (applicantName/tagline, businessType/operatesSalon yox); OpenAPI JSON yeniləndi
- [x] `business/domain/business_application.dart` — `BusinessType` enum silindi; `BusinessApplication` (+ tagline, - businessType); `BusinessApplicationDraft` v2 (applicantName/companyName required, tagline/taxId/address/whatsapp optional, official+makes)
- [x] `business/data/*` + `controller` — v2 payload; `applyAccountFields` yerinə tək `applicantName`; `dealer.company_name_taken` → `businessCompanyNameTaken` mesaj
- [x] `business_application_screen.dart` — yeni forma: müraciət edən şəxsin adı, Avtosalon adı, qısa təsvir, VÖEN, WhatsApp, "Rəsmi diler kimi müraciət et" + markalar; fəaliyyət radio / firstName/lastName/email/notes/regNo/website sahələri silindi
- [x] `dealer_directory_screen.dart` — `_AutoServicesHeader` (tünd banner + yenilənmiş copy + `autoServicesBannerSoon` sətri + "Avtosalon yarat" CTA + 4 tab: Avtosalon aktiv, 3-ü "tezliklə"); empty state-də də görünür. AppBar başlığı `autoServicesTitle` ("Avto xidmətlər")
- [x] `dealer_info_card.dart` — logo yoxdursa **adın baş hərfi** (`/[\p{L}\p{N}]/u` + upper) (§6.3)
- [x] `profile_screen.dart` — `_BusinessEntryCard` (Hesab-dan "Avtosalon olun" girişi) **silindi**; giriş nöqtəsi yalnız kataloq banneri
- [x] IMPORTER təmizliyi: `salon_profile`/`salon_repository`/`salon_preview_screen` (`BusinessType`), `dealer_profile.isImporter`, `profile_screen` businessType branch, `listing_policy` `SellerType.importer` — hamısı silindi
- [x] l10n: `businessApplicantName`, `businessTagline`, `businessCompanyNameTaken`, `autoServices*` (az/en/ru) + `flutter gen-l10n`
- [x] Testlər: `business/**` (33), salon/dealer/profile/listings importer test-ləri adaptasiya; `dart analyze lib test` 0 xəta/xəbərdarlıq
- [ ] Deep link + push bildiriş mətnləri (təsdiq/düzəliş) — mövcud, dəyişmir; ayrıca yoxlanış sonra

---

## 15. Admin panel — vahid müraciət növbəsi

> **Qərar (2026-09-03):** ayrı-ayrı bölmələr YOX. **Bir "Səhifə müraciətləri"
> növbəsi + tip filtri.** Gələcək tiplər (Mağaza, Servis, İcarə) eyni növbəyə
> düşür — yeni view/route yaradılmır.

### 15.1 Struktur

- [ ] Route `/business-applications` **qalır**; sidebar label `admin.business.title`
  → **"Səhifə müraciətləri"**
- [ ] **Tip çipləri** (üstdə): `Hamısı · Avtosalon` (hələlik). Mağaza/Servis/İcarə
  tip qurulanda çip əlavə olunur. `?type=` query param → `useServerTable.queryParams`
- [ ] **Status çipləri**: `Gözləyir · Təsdiqləndi · Düzəliş tələb olunub · İmtina · Bloklu`.
  Default `Gözləyir`
- [ ] Axtarış: ad / VÖEN / telefon (mövcud)
- [ ] Cədvəl sütunları: Ad · **Tip** (badge) · Müraciətçi (ad + telefon) · Tarix ·
  əməliyyatlar (👁 baxış · ✎ redaktə · ✓ təsdiq · ✕ imtina · ⛔ blok)
- [ ] "Bloklu" statusu **yeni** — spam / saxta biznes üçün (`REJECTED`-dən ayrı)

### 15.2 Tip-fərqli detal paneli

- [ ] **Ümumi blok (həmişə):** ad, müraciətçi, telefon, submit tarixi, status,
  dublikat ad xəbərdarlığı (varsa), admin qeydi
- [ ] **Tipə görə blok** (`primaryType` üzrə switch):
  - Avtosalon → **rol** (Diler / Distributor), VÖEN, ünvan, subtitle, "Rəsmi nümayəndə" + seçilmiş markalar, "Əlavə xidmətlər" seçimləri
  - Mağaza / Servis / İcarə → sonradan (öz kateqoriya blokları)
- [ ] Əməliyyatlar: **Təsdiqlə · Düzəliş tələb et · Blokla**
- [ ] Approve → salon **dərhal canlı** (§6.1). Approve dialoq mətni bunu açıq deyir
- [ ] Köhnə "salon profili yoxlaması" admin ekranı **silinir** (yalnız `verified`
  etimad axını üçün ayrı ekran qalır — bax [[salon-review-vs-verify-systems]])

### 15.3 `ImporterApplicationSummary` komponenti

- [ ] Tip-fərqli bloka refaktor (switch on type); köhnə IMPORTER-only sahələr silinir
- [ ] Köhnə müraciətlərdə boş `notes`/`operatesSalon` → bölmə gizlədilir
- [ ] "Əlavə xidmətlər" seçimləri göstərilir (doldurulubsa)

### 15.4 Təsdiqlənmiş varlıqların idarəsi (sonrakı iş — bu scope-da deyil)

- [ ] `/avtosalonlar` + `/idxalcilar` admin view-ları uzunmüddətdə eyni cür
  "Səhifələr" + tip filtri altında birləşdirilir (böyük refaktor, ayrıca task)

---

## 15A. IMPORTER biznes tipinin silinməsi

> **Model (2026-09-03):** köhnə "Avtosalon vs İmporter" bölgüsü **ləğv**. İndi:
> **Avtosalon** (yeganə tip, daxili `businessType = SHOWROOM`), onun içində iki rol
> — **Diler** (adi) və **Distributor** (rəsmi nümayəndə = `officialRepresentative`
> + marka qrantı). "İdxal edirəm" kimi fəaliyyət ayrıca tip deyil, **subtitle**
> mətnidir (§6.2 #5). `DealerBusinessType.IMPORTER` və onun bütün ayrıca axını silinir.
>
> **Qapalı qərarlar:** (1) `DealerBusinessType` **enum saxlanılır** (tək `SHOWROOM`)
> — gələcək `primaryType` üçün anchor, silmək kosmetik + migration riski.
> (2) `ImporterApplication*` **adları saxlanılır** — yalnız IMPORTER *tipi* + ölü
> kod silinir; endpoint `/dealers/me/importer-application` qalır; rename istənilsə
> ayrıca alias-lı PR.

### 15A.1 Backend

- [ ] `DealerBusinessType` — `IMPORTER` dəyəri silinir; enum tək `SHOWROOM` qalır (saxlanılır)
- [ ] `ImporterApplicationService.submit` — `request.businessType()` istifadəsi silinir; həmişə `SHOWROOM`
- [ ] `ImporterApplicationRequest.businessType` sahəsi silinir
- [ ] `DealerPublicResponse.businessType` — SHOWROOM sabit; importer-only şərhlər/branşlar silinir
- [ ] `MobileListingPolicyResponse.SellerType.IMPORTER` + `case IMPORTER` silinir
- [ ] `NotificationService` — "importer approval final" branch/şərh sadələşir (bütün approve eyni)
- [ ] `ErrorCode.IMPORTER_APPLICATION_NOT_PENDING` — **kod və key olduğu kimi qalır** (rename yox)
- [ ] **Data migration (Flyway):** mövcud `businessType = 'IMPORTER'` dealer-lər → `'SHOWROOM'`; `officialRepresentative` + mövcud `OFFICIAL_REPRESENTATIVE` qrantları saxlanılır (onlar onsuz da "Rəsmi" + per-elan "Sifarişlə" verir)
- [ ] Bu dealer-lərdə `tagline` (subtitle) toxunulmur

### 15A.2 Admin app

- [ ] `/idxalcilar` route + `admin.importers.title` sidebar bəndi **silinir**
- [ ] `DealersView` — importer filtri/sütunu/branşları silinir
- [ ] `adminNav.ts`, `Sidebar.tsx`, `useSidebarPendingCounts.ts`, `adminUnseen.ts`,
  `sidebarSlice.ts` — `unseenImporterDealers` və `/idxalcilar` məntiqi silinir
- [ ] `BusinessApplicationsView` — `businessType` IMPORTER badge (blue) silinir; tip
  sütunu yeni `primaryType` göstərir
- [ ] `DealerFormModal` — businessType seçimi/IMPORTER halı silinir
- [ ] `dealersApi.ts` / `baseApi.ts` — importer-specific endpoint tag/query silinir

### 15A.3 Public app

- [ ] `/help/importer/page.tsx` — silinir (məzmun lazımdırsa `/komek/avto-xidmetler`-ə köçür — footer Q2)
- [ ] `DealerDetailView`, `CarDetailView`, `SalonInfoCard` — `businessType === 'IMPORTER'`
  branşları silinir; "minimal importer profile" xüsusi halı götürülür
- [ ] `SalonInfoCard` + avtosalon səhifəsi — **subtitle (`tagline`)** göstərilir (§6.2 #5)
- [ ] `MakeMultiChipPicker` — importer-only mətn/rejim varsa sadələşir
- [ ] `LegalPageView` və digər statik mətnlərdə "idxalçı" istinadları nəzərdən keçirilir

### 15A.4 i18n + content təmizliyi ✅ (shared 44 · public 148 · admin 12 · mobil 282 · backend content/mobile/dealer 164 — hamısı yaşıl)

**Silinən i18n açarları** (`packages/shared/src/i18n/translations/{az,en,ru}.ts`, hər üç dildə):
`admin.importers.title`, `admin.dealers.businessType.importer`, `business.type.importer`,
`business.importer.desc`, `business.status.approved.importer.{title,desc,cta}`,
`listing.importer.orderForced`, `footer.importerHelp`, `admin.content.pages.importerHelp`,
`auth.business.hint` (istifadə edilmirdi), `importer.{contactPerson,notesHint,documents,documentsHint,documents.error.type}`.

**Yenidən adlandırılan açarlar** (`importer.*` → `business.*`, dəyər eyni qalır — köhnə ad "importer" izi idi):
`companyName`, `taxId`, `city`, `address`, `website`, `notes`, `makes`, `makesHint`,
`makesSearchPlaceholder`, `whatsapp`, `whatsappHint`, `submit`;
`importer.status.approved` → `business.toast.approved`, `importer.status.updated` → `business.toast.updated`.
Çağırış yerləri: `BusinessApplicationView.tsx`, `MakeMultiChipPicker.tsx` (public);
`BusinessApplicationSummary.tsx`, `BusinessApplicationsView.tsx` (admin — `importer.contactPerson` → mövcud `business.contactPerson`).

**Reword (açar qalır, mətndən "importer/idxalçı" çıxdı):**
`admin.dash.dealers` "Avtosalonlar və İdxalçılar" → "Avtosalonlar"; `admin.permissionResourceDealers`,
`admin.users.companyRequired` eyni cür (en/ru daxil); `listing.contact.name.dealerLocked`
"Salon/İdxalçı adı…" → "Salon adı…".

**Error açarı:** `error.importer_application.not_pending` → `error.business_application.not_pending`
(`errorMessages.ts` ×3 + `mapApiError.ts` map açarı `importer_application.not_pending` → `business_application.not_pending`)
— backend artıq `business_application.not_pending` göndərir (`ErrorCode` §15A.1).

**`/komek/idxalcilar` (`importer-help`) content səhifəsi — tam silindi:**
- `apps/public/src/app/(main)/help/importer/` qovluğu silindi
- `packages/shared/src/info/{types.ts,sanitizePublicContent.ts,index.ts}` — `'importer-help'` union/set/path map çıxarıldı
- `packages/shared/src/seo/{paths.ts,index.ts}` — `PATH_IMPORTER_HELP` çıxarıldı
- `packages/shared/src/info/content/{az,en,ru}.ts` — `'importer-help'` bloku silindi
- `apps/public/src/modules/info/views/LegalPageView.tsx` — union üzvü + `hideSupport` şərti
- `apps/public/next.config.ts` — `/help/importer` redirect + `/komek/idxalcilar` rewrite silindi
- `apps/admin/src/shared/config/contentNav.ts` — `importer-help` nav bəndi
- `apps/admin/src/App.tsx` — `/idxalcilar` → `/avtosalonlar` legacy redirect də silindi
- Backend: `ContentPageService`/`FrontendRevalidateService` — `importer-help` page-id + path map;
  `content-seed/{az,en,ru}/importer-help.json` ×3 silindi; **Flyway `V90__retire_importer_help_content_page.sql`**
  (`DELETE FROM content_pages WHERE page_id='importer-help'`); `ContentPageServiceTest` —
  `sitemapEntries_includesImporterHelp` → `sitemapEntries_omitImporterHelp_pageWasRetired`

**FAQ + hüquqi mətn (product model dəyişikliyi):**
- FAQ `business` kateqoriyası (shared `info/content/*` + `content-seed/*/faq.json`): başlıq "…və idxalçılar üçün" → "…üçün";
  `business-apply` cavabı Avtosalonlar → «Qoşul» axınına yeniləndi; `business-types` sualı
  "Avtosalon vs İdxalçı" → **"Diler vs Distributor"**
- Hüquqi (`az-legal-pages.ts` + `content-seed/az/{terms,privacy,posting-rules}.json`):
  Terms 1.2.6/1.2.7/1.2.8 (İdxalçı tərifi → Distributor rolu), 4.1/4.2/4.3;
  Privacy 3.5; Posting-rules 1.7/1.8 — bənd nömrələri saxlanıldı, "İdxalçı hesabı" ifadələri
  Avtosalon/Distributor modelinə uyğunlaşdırıldı ⚠️ *hüquqi mətn — istifadəçi/hüquq baxışı tövsiyə olunur*

**Mobil ARB** (`app_{az,en,ru}.arb` + `flutter gen-l10n`): `businessTypeImporter` açarı silindi (istifadə edilmirdi);
`listingOrderRequiredTitle/Description`, `listingPolicyCreationBlocked` — "İdxalçı elanı" → generik "Sifarişlə elan" mətni
(`orderListingRequired` sahəsi backend-də daimi `false`, sahə contract-da qalır).

**Şərhlər:** `SalonInfoCard.tsx`, `CarDetailView.tsx`, `listing-badges/index.ts`, `product/flags.ts`,
`seo/site.ts`, `MobileDealerControllerTest.java` — "importer" sözü şərhlərdən təmizləndi.

### 15A.5 Mobil ✅

- [x] `avtoline_mobile_api` generated model-lərdə `businessType` / seller type
  IMPORTER dəyəri — OpenAPI yenidən generasiya (§14)
- [x] `business_application` Flutter axınında IMPORTER seçimi/branşı silinir (§14)
- [x] ARB: `businessTypeImporter` silindi, `listingOrderRequired*` mətni generikləşdi (§15A.4)

### 15A.6 Qərarlar (qapalı)

- ✅ `DealerBusinessType` enum **saxlanılır** (tək `SHOWROOM`) — gələcək `primaryType` üçün anchor.
- ✅ **DƏYİŞDİ (istifadəçi tələbi):** "importer" izi tamamilə silinir. `ImporterApplication*`
  → **`BusinessApplication*`** (entity, DTO-lar, service, repo, status, review request),
  endpoint `/dealers/me/importer-application` → **`/business-application`** (web + mobil),
  DB cədvəli `importer_applications` → **`business_applications`** (Flyway V90),
  `ErrorCode.IMPORTER_APPLICATION_NOT_PENDING` → **`BUSINESS_APPLICATION_NOT_PENDING`**
  (key `business_application.not_pending`). ✅ Backend tamamlandı, 564 test yaşıl.

---

## 16. Ödəniş / pulsuz qaydası

- [ ] Avto xidmətlər hub-u, banner, forma, kartlar, mobil ekvivalent — heç bir yerdə qiymət / tarif / "premium" / ödəniş copy-si **yoxdur**
- [ ] Banner-də "pulsuz" açıq yazılır
- [ ] `business.subtitle` "proses pulsuzdur" mətni saxlanılır

---

## 17. Testlər (strict coverage — hər case)

### Frontend unit — `BusinessApplicationView.test.tsx` (§6.2 modelinə görə)

- [ ] Required sahələr render: fəaliyyət növü select, müraciət edən şəxsin adı, mobil, Avtosalon adı
- [ ] Optional sahələr render: WhatsApp, ünvan, VÖEN, logo, cover, "Rəsmi nümayəndəyik", "Əlavə xidmətlər" düyməsi
- [ ] `notes` textarea / köhnə `operatesSalon` yes-no radio DOM-da **yoxdur**
- [ ] Boş göndəriş → yalnız required sahələrdə xəta (ad, mobil, Avtosalon adı; fəaliyyət növü)
- [ ] Yanlış telefon (yalnız doldurulubsa) → `listing.validation.contactPhone`
- [x] Giriş etmiş: mobil sahə **read-only** (hesab nömrəsi), OTP addımı yoxdur
- [x] Giriş etməmiş: forma açılır (login redirect yox); "Müraciəti göndər" → mobil nömrə + OTP addımı → təsdiq → müraciət göndərilir; forma məlumatı itmir; ad hesaba yazılır (§6.1.1 ✅)
- [ ] "Əlavə xidmətlər" default bağlı; düyməyə klik → bölmə açılır; doldurulmadan submit → xəta yox (optional)
- [ ] "Rəsmi nümayəndəyik" işarələnir → marka multi-select görünür; işarə götürülür → gizlənir, `makes` sıfırlanır
- [ ] Uğurlu göndəriş (Diler) → payload: `officialRequested:false`, `makes:[]` (payload-da `businessType` yoxdur — §15A)
- [ ] Uğurlu göndəriş (Distributor) → `officialRequested:true`, seçilmiş `makes` payload-da
- [ ] Subtitle doldurulub → payload-da `tagline`; boş → göndərilmir
- [ ] Dublikat ad → backend `DEALER_COMPANY_NAME_TAKEN` xətası ad sahəsində göstərilir
- [ ] Logo yoxdursa kartda/preview-də baş hərf; cover yoxdursa ad mətn (§6.3)
- [ ] `PENDING` → forma kilidli + status panel, düymə gizli
- [ ] `REJECTED` → `reviewNote` göstərilir, forma açıq
- [ ] `APPROVED` → status panel + dashboard CTA (tək mərhələ — "profili tamamla" yox)
- [ ] `alreadyADealer` → forma yox, dashboard CTA
- [ ] 403 → `authApi.me()` ilə session refresh cəhdi

### Frontend unit — yeni kataloq/hub test faylı

- [ ] 4 tab render; yalnız Avtosalon `aria-selected`, digər 3 `aria-disabled` + "Tezliklə"
- [ ] Banner bütün auth vəziyyətlərində görünür; CTA mətni §5 matrisinə uyğun
- [ ] Çipə klik → navigation olmur
- [ ] 0 nəticə → banner + empty state
- [ ] API error → banner qalır

### Backend — `ImporterApplicationServiceTest.java`

- [ ] `firstName/lastName/email/notes` = null göndəriş → uğurlu; `user` dəyişmir; `userRepository.save` **çağırılmır**
- [ ] Yalnız `firstName` göndərilir → yalnız o yenilənir; `save` çağırılır
- [ ] `DEALER_ALREADY_HAS_BUSINESS_TYPE` konflikt
- [ ] **Yeni:** eyni `companyName` (fərqli böyük-kiçik hərf/boşluq) ilə → `DEALER_COMPANY_NAME_TAKEN`
- [ ] **Yeni:** `officialRequested=true` + `makes` → application-da `makes` saxlanılır; `false` → `makes=[]`
- [ ] **Yeni (§6.1):** `approve` → `Dealer` yaranır, `Role.DEALER`, `salonStatus=READY` (`publish:true` + minimal data varsa `ACTIVE`), `READY` `/avtosalonlar` read-model-də **görünmür** — sahib "Yayımla" edəndən sonra görünür; ikinci admin gate yoxdur
- [ ] **Yeni:** `approve` + `officialRequested` → `grantMakes(OFFICIAL_REPRESENTATIVE)` çağırılır
- [ ] `verified` nişanı approve-dan **asılı deyil** (ayrı `DealerVerificationRequest`)
- [ ] Köhnə client `email` göndərir, başqasında var → `AUTH_EMAIL_IN_USE`

### Backend — DTO validation testi

- [ ] `firstName/lastName/email/notes/website` olmadan `@Valid` keçir
- [ ] `taxId` olmadan `@Valid` keçir (optional)
- [ ] `companyName` boş → 400

### Backend/frontend — elan nişanı matrisi (§6.7, regr.)

- [ ] Diler, by-order deyil → **Salon**
- [ ] Diler, by-order → **Sifarişlə**
- [ ] Distributor, qrant markası, by-order deyil → **Rəsmi**
- [ ] Distributor, **qrant OLMAYAN marka**, by-order deyil → **Salon** (Rəsmi yox)
- [ ] Distributor, by-order → **Sifarişlə** (marka/rəsmi statusdan asılı olmadan, prioritetli)
- [ ] Adi user (BUYER) → heç bir nişan yoxdur

### Backend — `AdminImporterApplicationControllerTest.java`

- [ ] Mövcud testlər keçir (köhnə müraciətlərdə `notes`/`operatesSalon` göstərilir)
- [ ] `?type=` filtri: yalnız uyğun tip qaytarılır
- [ ] `?status=` filtri: hər status dəyəri üçün düzgün nəticə; "Bloklu" yeni status
- [ ] Approve → dealer `salonStatus = ACTIVE` (ikinci gate yoxdur)

### Backend — IMPORTER silinməsi (§15A)

- [ ] `DealerBusinessType`-da `IMPORTER` yoxdur; kod kompilyasiya olunur
- [ ] Flyway migration testi: `businessType='IMPORTER'` dealer → `'SHOWROOM'`; `officialRepresentative` və `OFFICIAL_REPRESENTATIVE` qrantları qorunur
- [ ] `MobileListingPolicyResponse` — `SellerType.IMPORTER` yoxdur; mövcud policy testləri yenilənir
- [ ] `ImporterApplicationRequest.businessType` silinib; köhnə payload `businessType:'IMPORTER'` göndərsə də `SHOWROOM` yaranır (geriyə uyğunluq)

### Admin app — unit

- [ ] `BusinessApplicationsView` — tip + status çipləri render; çip dəyişəndə `queryParams` yenilənir
- [ ] Detal modalı: ümumi blok həmişə; Avtosalon bloku `primaryType`-a görə
- [ ] `/idxalcilar` route + sidebar bəndi **yoxdur**; `admin.importers.title` açarı işlədilmir
- [ ] `ImporterApplicationSummary` — IMPORTER-only sahələr yoxdur; boş bölmələr gizli

### Mobil — dart

- [ ] `importer_application_request_test.dart` — optional identity sahələri ilə serializasiya; `businessType` yoxdur
- [ ] `business_application_screen` widget test — yeni forma modeli (§6.2), IMPORTER seçimi yoxdur
- [ ] `dealer_directory_screen` — banner + 4 tab, passiv tab-lar disabled

### e2e — `helpers/realBusinessFlow.ts` — ✅ HELPER UYĞUNLAŞDIRILDI (tip-check təmiz)

- [x] `submitBusinessApplication` — `/avtosalonlar/qosul` route; yeni v2 forma sahələri (fəaliyyət select, müraciət edən şəxsin adı, Avtosalon adı, optional VÖEN/subtitle/WhatsApp, "Rəsmi diler kimi müraciət et" + markalar); köhnə `Fiziki salon` radio / notes / firstName/lastName/email doldurması silindi
- [x] `ApplicationInput` — yeni forma; köhnə v1 sahələr (`type`/`operatesSalon`/`notes`/`firstName`/`lastName`/`email`) `@deprecated` optional (köhnə call-site-lar tip-check keçir)
- [x] `refreshAndSeeApproved` — tək mərhələ: approve → yalnız `/dashboard` (CTA "İdarəetmə panelinə keç"); köhnə `/dashboard/verification` "salon" branch-ı çıxdı
- [x] `adminApproveBusinessApplication` / `adminRejectBusinessApplication` — dəyişmir (yeni admin çipləri ilə işləyir; default PENDING görünüş)
- [ ] **Spec body-ləri** (`business-lifecycle-deep`, `business-official-flow`, `real-business-flow` və s.) — 2-mərhələli "profil tamamla" addımlarını silmək + banner/tab görünüş assertion-ları əlavə etmək — canlı infra ilə işləyən ayrıca pass (pre-push gate-ə düşmür)

---

## 18. Docs sinxronu (docs/code birlikdə)

- [x] `docs/SHOWROOM_JOIN_FLOW.md` — qərar jurnalı + dəyişən bölmələr (before→after)
- [x] `docs/AUTO_SERVICES_PRODUCT_FLOW.md` — 5→4 kateqoriya, Usta təxiri, tab görünüşü, banner copy, admin, IMPORTER
- [x] `docs/BUSINESS_FLOW.md` — "planlaşdırılan dəyişiklik" banneri (tək mərhələ, IMPORTER silinməsi, admin vahid növbə)
- [x] `tasks/README.md` — bu faylın pointer-i
- [ ] **İmplementasiyadan sonra:** `docs/BUSINESS_FLOW.md` tam yenidən yazılır (kodla doğrulanmış); `docs/DEALERS.md`-də IMPORTER istinadları təmizlənir; `docs/I18N.md` yeni/silinən açarlar; `docs/MOBILE_API_CONTRACT.md` seller-type IMPORTER silinməsi

---

## 19. Qəbul meyarları

- [ ] Web + mobil kataloqda banner + 4 tab görünür; yalnız Avtosalon aktiv
- [ ] Passiv 3 tab "Tezliklə" ilə, seçilmir
- [ ] Banner çipləri klik ediləndə heç nə olmur
- [ ] Banner bütün auth vəziyyətlərində (empty/error daxil) görünür; CTA mətni §5 matrisinə uyğun
- [ ] Giriş etməmiş istifadəçi formanı birbaşa açır, doldurur, submit-də mobil nömrə + OTP verir; müraciət eyni axında göndərilir
- [ ] Forma məcburi sahələri: fəaliyyət növü, müraciət edən şəxsin adı, mobil (read-only), Avtosalon adı; marka seçimi yalnız "Rəsmi nümayəndə" işarələnəndə
- [ ] "Rəsmi nümayəndəyik" checkbox avtomatik status/marka qrantı vermir
- [ ] Dublikat Avtosalon adı (canlı dealer + PENDING) → müraciət göndərilmir, aydın xəta
- [ ] Approve **bir mərhələ** — salon `READY`-ə keçir (canlı deyil); sahib özü yayımlayana qədər `/avtosalonlar`-da görünmür; ikinci admin yoxlaması yoxdur
- [ ] Logo yoxdursa baş hərf, cover yoxdursa ad mətn (web + mobil + admin preview)
- [ ] `PENDING` istifadəçi yeni müraciət yox, statusunu görür
- [ ] `DEALER` istifadəçi yeni müraciət yox, dashboard keçidi görür
- [ ] **"İmporter" tipi heç yerdə yoxdur** — bir tip (Avtosalon), içində Diler / Distributor rolları. `DealerBusinessType.IMPORTER`, admin `/idxalcilar`, `help/importer`, importer i18n, footer `İdxalçı üçün`, mobil seller-type IMPORTER — silinib. Mövcud IMPORTER dealer-lər `SHOWROOM` kimi işləyir, `OFFICIAL_REPRESENTATIVE` qrantları qorunub
- [ ] Elan nişanları §6.7 matrisinə tam uyğun (Diler→Salon/Sifarişlə; Distributor→Rəsmi/Sifarişlə; Sifarişlə həmişə prioritetli; BUYER→heç nə)
- [ ] Subtitle (`tagline`) müraciətdə optional; avtosalon kartı/səhifəsi + elan detalı (`SalonInfoCard`) göstərir
- [ ] Admin: **bir "Səhifə müraciətləri" növbəsi** + tip/status çipləri; detal panelində rol + tipə görə blok
- [ ] Servis/mağaza/icarə sahibi konsepti `DEALER` elan səlahiyyəti **qazanmır** (gələcək model)
- [ ] Mövcud avtosalon URL-ləri, elanları, `Rəsmi nümayəndə` qrantları dəyişmir
- [ ] Köhnə `/account/business` route-u və kabinet menyusu silinib; redirect yoxdur
- [ ] Heç bir səthdə ödəniş/tarif copy-si yoxdur; banner-də "pulsuz" var
- [ ] Web və mobil eyni API contract, eyni mətn açarları, eyni status dili
- [ ] Bütün §17 testləri yaşıl; pre-push hook keçir

---

## 20. Bu mərhələnin scope-u DEYİL

- Usta kateqoriyası (MVP-dən sonraya)
- Servis / Mağaza / İcarə funksional tab-ları və `business_profiles` modeli
- Xidmət alt kateqoriyaları kataloqu
- İzləyici / paylaşım / reytinq
- Onlayn rezervasiya, qiymət siyahısı, inventar
- Xəritədə radius axtarışı
- Avtosalon kartlarının redesign-ı
- Mövcud salon profil tamamlama formasının dəyişdirilməsi
