# Biznes axını — vahid diler modeli

> **Status:** 2026-08-30, kodla doğrulanıb (`feature/dealer-activity-type`).
> **Mənbə:** `ImporterApplicationService`, `DealerSalonService`, `CarService`,
> `ListingModerationService`, public/admin/mobile formalar, Flyway V81–V83.
> **Bu sənəd** `docs/DEALERS.md`-dəki köhnə iki-yol (SHOWROOM vs IMPORTER) modelini
> əvəz edir. Köhnə sənəd tarixçi qalır; yeni qərar üçün buranı oxuyun.

> ### ⚠️ Aşağıdakı §0/§1 köhnəlib — cari axın burada (2026-09-04)
>
> Biznes müraciəti **bir mərhələli**dir və §0/§1-də təsvir olunan
> `PENDING_REVIEW → admin salon yoxlaması → READY → Aktiv et` addımı ilkin
> müraciət üçün **artıq yoxdur** (o addım yalnız canlı salonun profil
> DƏYİŞİKLİYini admin nəzərdən keçirəndə — `profileChangeStatus` — işə düşür).
>
> - Müraciət (əsas + istəyə bağlı bütün sahələr birlikdə) → **admin təsdiqi
>   (bir dəfə)** → salon `READY`-ə keçir — **dərhal `ACTIVE` OLMUR**. Sahib
>   `/dashboard/verification`-dan profili nəzərdən keçirib "Yayımla" düyməsi
>   ilə özü canlıya çıxarır (`activate()`, `dash.salon.form` UI).
> - Admin approve dialoqunda **"Təsdiqlə və dərhal yayımla"** checkbox-u var —
>   işarələnsə və minimal məlumat (şirkət adı + telefon) varsa, seed elə həmin
>   anda `ACTIVE` olur; yoxsa `READY` qalır.
> - **Yayımlama (`activate()`) qapısı bilərəkdən minimaldır: yalnız şirkət adı
>   + əlaqə telefonu.** Loqo/cover/ünvan/təsvir optional — loqo yoxdursa
>   default avtomobil ikonası, cover yoxdursa ad mətni göstərilir (§6.3).
>   (Bu, `submit()`-in tələb etdiyi tam profil — ad+loqo+cover — ilə **eyni
>   deyil**; o, salon profilini admin-ə göndərmək üçün ayrı, daha ağır bir
>   qapıdır və dəyişməyib.)
> - `verified` etimad nişanı ayrı/sonrakı proses olaraq qalır.
> - Forma sahələri: loqo/cover **optional** (yoxdursa default avtomobil
>   ikonası / ad mətni göstərilir); dublikat Avtosalon adı yoxlanılır;
>   "Rəsmi nümayəndə" marka multi-select var.
> - **"Avtosalon vs İmporter" bölgüsü ləğv** — bir tip (Avtosalon, `SHOWROOM`),
>   içində iki rol: **Diler** (adi) və **Distributor** (`officialRepresentative`
>   + `OFFICIAL_REPRESENTATIVE` marka qrantı). "İdxal edirəm" fəaliyyəti ayrıca tip
>   deyil — optional **subtitle** (`tagline`) mətnidir. Mövcud IMPORTER dealer-lər
>   Flyway ilə `SHOWROOM`-a (qrantlar qalır). `DealerBusinessType.IMPORTER`, admin
>   `/idxalcilar`, `help/importer`, importer i18n, footer `İdxalçı üçün`, mobil
>   seller-type IMPORTER — silinir. `DealerBusinessType` enum + `ImporterApplication*`
>   adları saxlanılır (task §15A).
> - **Admin:** 3 ayrı bölmə → **bir "Səhifə müraciətləri" növbəsi + tip/status
>   çipləri** (task §15). Gələcək tiplər eyni növbəyə düşür.
>
> Detal və açıq suallar: [`SHOWROOM_JOIN_FLOW.md`](./SHOWROOM_JOIN_FLOW.md) §0/§5/§6,
> [`tasks/phase-4-public-app/07-auto-services-hub.md`](../tasks/phase-4-public-app/07-auto-services-hub.md) §6, §15, §15A.
> Bu sənəd implementasiyadan sonra yenilənəcək.

---

## 0. Məhsul qərarı (bir cümlə)

Hər kəs eyni **diler** yolundan keçir: müraciət → admin birinci təsdiq → diler
profili (loqo + cover məcburidir) → admin salon yoxlaması → diler aktivləşdirir
→ dilerlər siyahısında görünür. Fiziki salon və «Rəsmi» fəaliyyət növü deyil —
biri elan nişanı bayrağıdır, digəri marka qrantıdır.

| Köhnə model (artıq yox) | Cari model |
|---|---|
| SHOWROOM ayrıca yol, IMPORTER ayrıca yol | Hər yeni müraciət `SHOWROOM` dilerdir |
| Salon yoxdursa profil addımı atlanır | Profil addımı heç kim üçün atlanmır |
| PDF sənəd tələb olunur | PDF yoxdur; WhatsApp məcburidir |
| İdxalçı elan səlahiyyəti müraciətdəki markalardan | Sifarişlə — hər canlı dilerdə elan tikidir |

---

## 1. Uçtan-uca həyat dövrü

```
BUYER
  │  /account/business  (web)   /business/apply  (mobile)
  ▼
Müraciət  →  PENDING
  │  admin /business-applications
  ├─ REJECTED  →  səbəb görünür  →  yenidən müraciət (yeni sətir)
  └─ APPROVED  →  rol BUYER→DEALER, diler DRAFT, WhatsApp/ad/qeyd seed
        │
        ▼  /dashboard/verification
Diler profili  (ad + loqo + ≥1 cover)
  │  Qaralama saxla → DRAFT
  │  Təsdiqə göndər → PENDING_REVIEW  (forma kilidli)
  ├─ admin imtina → DRAFT + səbəb  →  düzəliş + yenidən göndər
  └─ admin təsdiq → READY + verified=true + TIER_2
        │  Aktiv et
        ▼
ACTIVE  →  /avtosalonlar siyahısında
  │  Elan yarat (stok və/və ya Sifarişlə) → PENDING_REVIEW
  │  Moderasiya: etibarsız → admin; etibarlı + AI təmiz → avto-yayım
  │  Nişan: Rəsmi | Salon | Sifarişlə | heç biri
  │  Alıcı mesajı → satıcı cavabı → Satılıb
  │
  ├─ Deaktiv et → READY  (siyahıdan çıxır, nişanlar təmizlənir)
  └─ Aktiv ikən redaktə → profileChangeStatus=PENDING  (köhnə public qalır)
```

**Pulsuzdur.** Müraciət və profil üçün ödəniş yoxdur.

---

## 2. Actorlar və sahələr

| Actor | Giriş | Nə edə bilər |
|---|---|---|
| Çıxış etmiş alıcı | Footer / hesab «Biznes» | Daxil olmağa yönləndirilir |
| BUYER | `/account/business` | Müraciət göndərir / gözləyir / imtinadan sonra yenidən göndərir |
| DEALER (təsdiqdən sonra) | `/dashboard/verification` | Profil doldurur, aktivləşdirir, elan yaradır |
| ADMIN | `/business-applications`, `/avtosalonlar` | Müraciəti və profili təsdiq/imtina edir |
| Alıcı (ictimai) | `/avtosalonlar`, `/elanlar/{slug}` | Diler kartı, nişan, mesaj |

Flag-lər (kod, 2026-08-30): `PUBLIC_SHOWROOM_PROGRAM_ENABLED = true`,
`PUBLIC_ORDER_LISTINGS_ENABLED = true` — `packages/shared/src/product/flags.ts`.
Strategiya sənədindəki «proqram pauzadadır» qeydi bu flag-lərdən geridə qalıb.

---

## 3. Addım 1 — Biznes müraciəti

**Web:** `/account/business` → `BusinessApplicationView`
**Mobile:** `/business/apply` → `BusinessApplicationScreen`
**API:** `POST /api/dealers/me/importer-application` (`BUYER` only)

### 3.1 Sahələr

| Sahə | Məcburi | Qeyd |
|---|---|---|
| Fəaliyyət növü (`operatesSalon`) | Bəli | «Fiziki salonum var» / «Fiziki salonum yoxdur». Elan nişanına təsir etmir — yalnız profil məlumatı. Profil addımını atlamır. |
| Rəsmi diler (`officialRequested`) | Xeyr | Checkbox. İşarələnəndə diler rəsmi distribütor kimi qeyd olunur. Marka seçimi tələb olunmur — təsdiqdən sonra bütün stok elanları «Rəsmi» nişanı alır. |
| Şirkət adı | Bəli | |
| VÖEN | Bəli | |
| Veb sayt | Xeyr | |
| Şirkət haqqında (`notes`) | Bəli | max 2000. Təsdiqdə profil «Haqqında»-ya seed olunur |
| Ad / Soyad / E-poçt | Bəli | **Hesaba** yazılır, müraciət sətrinə yox. E-poçt unikallığı yoxlanır |
| WhatsApp | Bəli | `+994XXXXXXXXX`. Təsdiqdə `dealer.whatsapp` boşdursa ora seed olunur |
| PDF / sənədlər | **Xeyr** | Klient `documents: []` göndərir. Köhnə sətirlərdə qalmış fayllar admində göstərilir |

Şəhər/ünvan bu addımda yığılmır — profil addımındadır.

### 3.2 Validasiya

**Klient (boş):** `Bu sahə tələb olunur` (`common.fieldRequired`)
**E-poçt:** `Düzgün email daxil edin`
**WhatsApp:** `Düzgün mobil nömrə daxil edin (məs: 050 123 45 67).`
**Rəsmi + boş marka:** marka sahəsi tələb olunur
**Backend telefon:** `^(\\+?994|0)?(50|51|55|70|77|99)\\d{7}$` → `+994` + 9 rəqəm
**Boşluq-only ad/VÖEN:** `.trim()` sonrası boş → uğursuz
**Artıq diler:** `409` `dealer.already_has_business_type`
**E-poçt məşğul:** `auth.email_in_use`

### 3.3 Status UI

| Vəziyyət | Ekran (AZ) | Forma | CTA |
|---|---|---|---|
| Heç vaxt müraciət etməyib | Forma açıq | Redaktə | «Müraciəti göndər» |
| PENDING | «Müraciət göndərilib» | Kilidli | — |
| APPROVED + rol DEALER | «Müraciətiniz təsdiqləndi» | Kilidli | **«Diler profilinə keç»** → `/dashboard/verification` |
| REJECTED | «Müraciət imtina edildi» + `reviewNote` | Yenidən açıq | Yenidən göndər (yeni PENDING sətir) |
| Artıq DEALER, sətir yox | «Siz artıq biznes hesabına sahibsiniz» | Kilidli | «İdarəetmə panelinə keç» |
| Yanlış hesab | «Bu səhifə başqa hesabla açıla bilməz…» | — | Yenidən daxil ol |

PENDING sətir yenilənir (upsert). Qərar verilmiş sətir toxunulmur — reapply yeni sətir açır.

Təsdiqdən sonra web `authApi.me()` çağırır ki, JWT-də `DEALER` + `dealerId` görünsün.

---

## 4. Admin — birinci təsdiq

**Səhifə:** `/business-applications`
**İmtina səbəbi:** ən azı 10 simvol — müraciətçi görür.

### Təsdiq nə edir

1. `Dealer` yaradır / tapır; `businessType = SHOWROOM`; `operatesSalon` müraciətdən
2. Slug (yoxdursa)
3. Profil seed: website, notes→description, whatsapp (boşdursa), `salonStatus` NONE→**DRAFT**
4. Verification sidecar: VÖEN, köhnə sənədlər
5. Rol `BUYER` → `DEALER`
6. `officialRequested` isə `dealer.officialRepresentative = true` təyin olunur (bütün stok elanları avtomatik Rəsmi çıxır)
7. Bildiriş `businessApplicationApproved`

**Etmədiyi:** public profili açmır, elan hüququnu «canlı diler» etmir.
Fiziki salon yoxdursa belə profil addımı qalır.

### İmtina

Status `REJECTED`, `reviewNote` saxlanır, rol `BUYER` qalır, bildiriş gedir.

Admin PENDING ikən yalnız companyName / taxId / website / notes düzəldə bilər.

---

## 5. Addım 2 — Diler profili

**Web:** `/dashboard/verification`  **Mobile:** `SalonScreen`
**Nav:** «Diler profili»

### 5.1 Sahələr

| Sahə | Məcburi | Limit |
|---|---|---|
| Şirkət adı | Bəli | |
| Loqo | Bəli | staged fayl da sayılır |
| Cover | Bəli, ≥1 | max 5 |
| Fəaliyyət sahəsi (`tagline`) | Xeyr | max 80. Boşdursa gizlədilir. «Rəsmi» bura yazılmamalıdır |
| Haqqında, ünvan, saat, şəhər, telefon, VÖEN, WhatsApp, e-poçt | Xeyr | E-poçt varsa düzgün olmalıdır |

Xəta açarları: `error.salon.company_required` / `logo_required` / `cover_required` /
`email_invalid` / `tagline_too_long`.

### 5.2 Status maşını

```
NONE/DRAFT  --submit-->  PENDING_REVIEW  --admin approve-->  READY  --activate-->  ACTIVE
                |                          |
                +--admin reject--> DRAFT   +--deactivate--  READY
ACTIVE --edit+submit--> profileChangeStatus=PENDING
         (köhnə public qalır)
         --approve--> published yenilənir; ACTIVE-dirsə nişanlar sync
         --reject--> REJECTED + səbəb; public köhnə qalır
```

`PENDING_REVIEW` və ya `profileChangeStatus=PENDING` ikən forma kilidlidir
(`salon.pending_review` / `salon.profile_pending`).

**Public siyahı:** yalnız `salonStatus = ACTIVE`.
**Aktiv et:** yalnız `READY` + pending dəyişiklik yox.
**Deaktiv:** `ACTIVE` → `READY`; bütün elanlarda salon/rəsmi bayraqları silinir.

---

## 6. Rəsmi imtiyaz

Fəaliyyət növü deyil. Müraciətdə checkbox + admin qrantı.

Elan nişanı `Rəsmi` yalnız:

- diler `ACTIVE`, və
- həmin elanın **markası** üçün `OFFICIAL_REPRESENTATIVE` + `ACTIVE`, və
- elan stokdadır (`availableByOrder = false`)

Sifarişlə rəsmi elanda kart nişanı `Sifarişlə` qalır; diler kartında
«Rəsmi nümayəndə» möhürü (`car.isOfficial`) qala bilər.

Diler `tagline`-da özünü «rəsmi» yaza bilməz — hint bunu ayrıca təsdiq deyir.

---

## 7. Elan nişanları (qarşılıqlı istisna)

Məntiq: `packages/shared/src/listing-badges/index.ts` + `CarService` stamp.

Salon = canlı kommersiya dileri + elan **stokdadır**. Fiziki bina (`operatesSalon`)
şərt deyil.

| Hesab | Rəsmi qrant (bu marka) | Elan | Nişan | Diler kartı |
|---|---|---|---|---|
| Rəsmi nümayəndə | Bəli | Stok | **Rəsmi** | Bəli + möhür |
| Rəsmi nümayəndə | Bəli | Sifarişlə | **Sifarişlə** | Bəli + möhür |
| Rəsmi nümayəndə | Xeyr | Stok | **Salon** | Bəli |
| İstənilən biznes dileri | — | Stok | **Salon** | Bəli |
| İstənilən biznes dileri | — | Sifarişlə | **Sifarişlə** | Bəli |
| Fərdi satıcı | — | Stok | yox | **yox** |
| Fərdi satıcı | — | Sifarişlə | **qadağan** | **yox** |

`hasShowroom` yalnız `!byOrder && isSalonActive()`.
`isOfficial` yalnız `isSalonActive()` + qrant.

Lokal yoxlama dəsti: `scripts/seed-business-case-matrix.py` — «QA Matrix …» dilerləri.

---

## 8. Elan yaratma / redaktə

Rol `DEALER` olan hər kəs (profil hələ `ACTIVE` olmasa belə) stok elan yarada bilər.
Nişan və public diler kartı yalnız `ACTIVE` olanda görünür.

| Qayda | Dəyər |
|---|---|
| Stok min şəkil | 3 |
| Sifarişlə min şəkil | 7 |
| Sifarişlə gömrük | qiymətə daxil / daxil deyil — məcburi; detallda info sətri |
| Max şəkil | fərdi 25, canlı diler 48 |
| Sifarişlə kim | yalnız `isSalonActive()` diler; fərdi satıcı yox |
| Əlaqə adı/telefon | dilerdə şirkət adı + salon/login telefon; elanda saxtalaşdırıla bilməz |
| Dublikat | eyni satıcı + make/model/year + yürüş ±5% (min 500 km) və ya eyni VIN. `REJECTED` sayılmır |
| Limit | saatda 5, gündə 10, eyni anda 5 PENDING |
| Yeni + zədə/rəng/ehtiyat | `LISTING_NEW_CONDITION_CONFLICT` |

Yaratma və redaktə sonrası status həmişə `PENDING_REVIEW` + async AI.

---

## 9. Moderasiya

| Satıcı | AI APPROVE | Nəticə |
|---|---|---|
| UNTRUSTED (default) | Bəli | `PENDING_REVIEW` — admin növbəsi |
| TRUSTED + `moderation_auto_publish_trusted` | Bəli | `ACTIVE` + sistem watermark |

Heç vaxt avto-imtina: `BRAND_MISMATCH`, `WATERMARK`, model fikir ayrılığı, aşağı inam,
`VIDEO_UNVERIFIED`. Bunlar admin növbəsinə düşür.

`reloadIfStillQueued()`: listing artıq `ACTIVE`/`SOLD`dırsa (admin AI-dən əvvəl
təsdiqləyibsə) avtomatik yazı **silinmir**.

İstifadəçiyə AI/backend jargonu göstərilmir.

QA: `moderation_watermark_check_enabled=false` yalnız watermark/mətn qaydasını söndürür.
«Maşın deyil» / NSFW sönməməlidir.

---

## 10. Sorğu və satılıb

1. Alıcı `POST /api/cars/{id}/inquiries` — öz elanına yaza bilməz
2. Thread `(car_id, buyer_id)` unikaldır
3. Diler inbox: `/dashboard/inquiries`
4. «Satılıb» → `SOLD`; public: «Bu elan aktual deyil» / «Avtomobil artıq satışda deyil»

Hesab silinməsi salon yoxlaması zamanı bloklanır (`SALON_REVIEW`).

---

## 11. Case kataloqu

### Müraciət

| # | Case | Gözlənti |
|---|---|---|
| A1 | Bütün sahələr boş | Hər məcburi sahədə «Bu sahə tələb olunur» |
| A2 | Yanlış e-poçt | `error.validation.email` |
| A3 | Yanlış WhatsApp (`123`, `+1…`) | `listing.validation.contactPhone` |
| A4 | Rəsmi + marka yox | Göndərilmir |
| A5 | Rəsmi + marka | PENDING, təsdiqdə qrant yaranır |
| A6 | Salon var / yox | `operatesSalon` saxlanır; nişana təsir etmir; eyni profil addımı |
| A7 | PENDING ikən yenidən göndər | Eyni sətir yenilənir |
| A8 | REJECTED + yenidən | Yeni PENDING sətir; köhnə qalır |
| A9 | Artıq diler | 409; UI kilidli |
| A10 | E-poçt başqa hesabda | `auth.email_in_use` |
| A11 | az / en / ru | Eyni açarlar, üç locale |
| A12 | Çıxış etmiş | Hint: hesabınıza daxil olun |

### Profil

| # | Case | Gözlənti |
|---|---|---|
| P1 | Ad yox | `Şirkət adını daxil edin` |
| P2 | Loqo yox | `Loqonu yükləyin` |
| P3 | Cover yox | `Cover şəkil yükləyin` |
| P4 | Tagline > 80 | `error.salon.tagline_too_long` |
| P5 | E-poçt səhv | `Düzgün e-poçt ünvanı daxil edin` |
| P6 | PENDING_REVIEW | Forma kilidli |
| P7 | Admin imtina | DRAFT + səbəb; yenidən göndər |
| P8 | READY → Aktiv et | ACTIVE, `/avtosalonlar` |
| P9 | ACTIVE → Deaktiv | READY, siyahıdan çıxır, nişanlar silinir |
| P10 | ACTIVE ikən redaktə | Köhnə public qalır |

### Elan / nişan

| # | Case | Nişan |
|---|---|---|
| L1 | Rəsmi + stok + qrant markası | Rəsmi |
| L2 | Rəsmi + sifarişlə | Sifarişlə |
| L3 | Rəsmi + qrant-olmayan stok | Salon |
| L4 | Rəsmi, salon yox, qrant stok | Rəsmi |
| L5 | Adi salon + stok | Salon |
| L6 | Adi salon + sifarişlə | Sifarişlə |
| L7 | Adi diler + stok | Salon |
| L8 | Adi diler + sifarişlə | Sifarişlə |
| L9 | Fərdi satıcı | nişan yox, kart yox |
| L10 | Sifarişlə < 7 şəkil | `listing.order_min_photos` |
| L11 | Dublikat make/model/year/yürüş | `error.listing.duplicate` |
| L12 | Profil hələ ACTIVE deyil | stok yaratmaq olar; nişan/kart yox |
| L13 | AI gec imtina, admin artıq təsdiqləyib | overwrite yox |

---

## 12. Data modeli (cari)

**`importer_applications`:** `operates_salon`, `official_requested`, `whatsapp`,
`makes`, `documents` (köhnə), `status`, `review_note`. Yeni biznes tipi həmişə SHOWROOM.

**`dealers`:** `operates_salon` (V81), `tagline` VARCHAR(80) (V82), `salon_status`,
`pending_profile`, `profile_change_status`, `verified`, `slug`, `whatsapp`.

**`dealer_brand_authorizations`:** `OFFICIAL_REPRESENTATIVE` (Rəsmi). Köhnə
`ORDER_LISTING` sətirləri qala bilər; yeni Sifarişlə onlardan asılı deyil.

**Miqrasiyalar:** V81 `operates_salon` (köhnə IMPORTER → false), V82 `tagline`,
V83 `importer_applications.whatsapp`, V84 Salon stamp = canlı diler + stok.

---

## 13. API xülasəsi

| Metod | Path | Kim |
|---|---|---|
| POST/GET | `/api/dealers/me/importer-application` | BUYER (GET: BUYER\|DEALER) |
| POST | `/api/admin/importer-applications/{id}/approve\|reject` | ADMIN |
| PATCH | `/api/admin/importer-applications/{id}` | ADMIN, yalnız PENDING |
| GET/PUT | `/api/dealers/me/salon` | DEALER |
| POST | `/api/dealers/me/salon/submit\|activate\|deactivate` | DEALER |
| GET | `/api/admin/salon-reviews` | ADMIN |
| POST | `/api/admin/dealers/{id}/brand-authorizations` | ADMIN |
| POST | `/api/cars` | login |
| POST | `/api/admin/cars` | ADMIN (dərhal ACTIVE) |
| POST | `/api/cars/{id}/inquiries` | login |
| PATCH | `/api/cars/{id}/sold` | satıcı |

Mobile eyni qaydalar: `/api/mobile/dealers/me/importer-application`.

---

## 14. Fayl xəritəsi

- Web: `BusinessApplicationView.tsx`, `SalonVerificationView.tsx`, `salonFormUtils.ts`, `SalonInfoCard.tsx`
- Admin: `BusinessApplicationsView.tsx`, `ImporterApplicationSummary.tsx`, `DealersView.tsx`
- Mobile: `business_application_screen.dart`, `salon_screen.dart`
- Backend: `ImporterApplicationService.java`, `DealerSalonService.java`, `CarService.java`, `ListingModerationService.java`
- Nişan: `packages/shared/src/listing-badges/index.ts`
- i18n: `packages/shared/src/i18n/translations/{az,en,ru}.ts`, `errorMessages.ts`
- QA seed: `scripts/seed-business-case-matrix.py`
- E2E: `apps/e2e/tests/public/business-lifecycle-deep.spec.ts`

---

## 15. Bilinən drift

1. `docs/DEALERS.md` və `docs/MASTER.md` hələ köhnə iki-yol modeli danışır — bu sənəd üstündür.
2. `ImporterApplicationService` şərhində «logo/cover optional» yazılıb — **səhvdir**; kod tələb edir.
3. `product-strategy.mdc` showroom-u pauzada göstərir; `flags.ts` hər ikisini `true` saxlayır.
4. Köhnə `IMPORTER` enum / `ORDER_LISTING` qrantları DB-də qala bilər; yeni axın onları yaratmır.
