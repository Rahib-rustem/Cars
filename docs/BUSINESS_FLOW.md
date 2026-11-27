# Biznes axını — vahid diler modeli

> **Status:** 2026-08-30, kodla doğrulanıb (`feature/dealer-activity-type`); 2026-11-14 audit
> düzəlişləri və kodla yenidən tutuşdurma — §16.
> **Mənbə:** `BusinessApplicationService` (köhnə adı `ImporterApplicationService`), `DealerSalonService`, `CarService`,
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
  └─ APPROVED  →  rol BUYER→DEALER, diler READY (2026-09-04-dən; əvvəl DRAFT), WhatsApp/ad/qeyd seed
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
| Rəsmi diler (`officialRequested`) | Xeyr | Checkbox. İşarələnəndə **ən azı bir marka məcburidir** — «Rəsmi» yalnız bu markalara verilir (§6). 2026-11-14-ə qədər backend markasız rəsmi müraciəti qəbul edirdi və kod nişanı markaya baxmadan bütün stoka verirdi; indi markasız → 400 `business_application.makes_required`. |
| Şirkət adı | Bəli | |
| VÖEN | Bəli | |
| Veb sayt | Xeyr | |
| Şirkət haqqında (`notes`) | Bəli | max 2000. Təsdiqdə profil «Haqqında»-ya seed olunur |
| Ad / Soyad / E-poçt | Bəli | **Hesaba** yazılır, müraciət sətrinə yox. E-poçt unikallığı yoxlanır |
| WhatsApp | Xeyr | `+994XXXXXXXXX` (boşdursa yazılmır). Təsdiqdə `dealer.whatsapp` boşdursa ora seed olunur. (Bu sətir əvvəl «Bəli» deyirdi — kod `normalizeOptionalWhatsapp` ilə çoxdan optional-dır.) |
| PDF / sənədlər | **Xeyr** | Klient `documents: []` göndərir. Köhnə sətirlərdə qalmış fayllar admində göstərilir |

Şəhər/ünvan bu addımda yığılmır — profil addımındadır.

### 3.2 Validasiya

**Klient (boş):** `Bu sahə tələb olunur` (`common.fieldRequired`)
**E-poçt:** `Düzgün email daxil edin`
**WhatsApp:** `Düzgün mobil nömrə daxil edin (məs: 050 123 45 67).`
**Rəsmi + boş marka:** marka sahəsi tələb olunur (klient); backend də 400 `business_application.makes_required` (2026-11-14)
**Backend telefon:** `^(\\+?994|0)?(10|50|51|55|60|70|77|99)\\d{7}$` (010/060 — 2026-11-27) → `+994` + 9 rəqəm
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
3. Profil seed: website, notes→description, whatsapp (boşdursa), `salonStatus` → **READY** (canlı deyil; sahib «Yayımla» basır)
4. Verification sidecar: VÖEN, köhnə sənədlər
5. Rol `BUYER` → `DEALER`
6. `officialRequested` isə `dealer.officialRepresentative = true` + müraciətdəki **hər marka üçün** `OFFICIAL_REPRESENTATIVE` qrantı (ACTIVE). «Rəsmi» yalnız bu markaların stok elanlarına (§6)
7. Bildiriş `businessApplicationApproved`

**Etmədiyi:** public profili açmır, elan hüququnu «canlı diler» etmir.

**Yalnız `PENDING` müraciət qərar alır** (2026-11-14): təsdiq/imtina başqa statusda →
409 `business_application.not_pending`. Əvvəl təsdiqlənmiş müraciət yenidən təsdiqlənə bilirdi
(salon yenidən seed, adminin sonrakı Rəsmi qərarı köhnə müraciətlə üstələnir, bildiriş təkrar) və
ya imtina edilə bilirdi (diler diler qalırdı, ekranda «imtina»). Müraciətçi gözləyərkən başqa
salonun komandasına qoşulubsa təsdiq → 409 `team.already_in_other_salon` (əks halda bir nəfər iki
salona bağlanırdı və bütün diler sorğuları 500 verirdi).
Fiziki salon yoxdursa belə profil addımı qalır.

### İmtina

Status `REJECTED`, `reviewNote` saxlanır, rol `BUYER` qalır, bildiriş gedir.

Admin PENDING ikən yalnız companyName / taxId / website / notes düzəldə bilər. Ad düzəlişi
başqa salonun/gözləyən müraciətin adını ala bilməz (2026-11-14; əvvəl yoxlanmırdı).

---

## 5. Addım 2 — Diler profili

**Web:** `/dashboard/verification`  **Mobile:** `SalonScreen`
**Nav:** «Diler profili»

### 5.1 Sahələr

| Sahə | Məcburi | Limit |
|---|---|---|
| Şirkət adı | Bəli | |
| Loqo | Xeyr (2026-09-04-dən) | yoxdursa default ikon. Etibar nişanı (`verified`) üçün lazımdır |
| Cover | Xeyr, max 5 | yoxdursa ad mətni. Etibar nişanı üçün ≥1 lazımdır |
| Fəaliyyət sahəsi (`tagline`) | Xeyr | max 80. Boşdursa gizlədilir. «Rəsmi» bura yazılmamalıdır |
| Haqqında, ünvan, saat, şəhər, telefon, VÖEN, WhatsApp, e-poçt | Xeyr | E-poçt varsa düzgün olmalıdır |

Xəta açarları: `error.salon.company_required` / `phone_required` / `email_invalid` /
`tagline_too_long` / `dealer.company_name_taken`.

**Salon telefonu optionaldır:** boşdursa alıcı sahibin giriş telefonunu görür; təqdim/yayım yalnız
heç bir telefon olmadıqda dayanır. 2026-11-14-ə qədər giriş telefonu səssizcə qaralamaya,
təsdiqdə isə salon telefonu kimi bazaya yazılırdı (DEALERS.md §3 qaydasının pozulması).

**Sahəni silmək:** formada təmizlənmiş optional sahə `""` göndərilir və server onu silir;
göndərilməyən sahə saxlanılır. 2026-11-14-ə qədər web və mobil təmizlənmiş sahəni `undefined`/`null`
göndərirdi — sayt, e-poçt, WhatsApp, salon telefonu, şəhər, saat, haqqında, loqo bir dəfə
yazılandan sonra silinmirdi.

**Komanda:** menecerin yüklədiyi loqo/cover/sənəd onun öz faylı kimi qəbul olunur (2026-11-14-ə
qədər yalnız sahibin faylı qəbul olunurdu — menecer yeni loqo qoya bilmirdi).

**Ad unikallığı** profil dəyişikliyində də (təqdim + təsdiq) və admin redaktəsində yoxlanır.

### 5.2 Status maşını

```
NONE/DRAFT  --submit-->  PENDING_REVIEW  --admin approve-->  READY  --activate-->  ACTIVE
                          (approve: loqo + cover varsa həm də verified + TIER_2; yoxdursa yalnız READY —
                           2026-11-14-ə qədər loqo/cover-siz profil təsdiqlənə bilmirdi, yalnız imtina)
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

- diler `ACTIVE` və `officialRepresentative = true`, və
- həmin elanın **markası** üçün `OFFICIAL_REPRESENTATIVE` + `ACTIVE` qrant (müraciətdəki markalar və ya
  admin əlavə etdiyi), marka adı böyük/kiçik hərfdən asılı deyil, və
- elan stokdadır (`availableByOrder = false`)

**2026-11-14-ə qədər** kod qranta baxmırdı (`CarService.isOfficialDealerListing`,
`CarRepository.markOfficialForDealer`): rəsmi dilerin **istənilən** markalı stok elanı «Rəsmi» olurdu,
qrantın ləğvi isə nişanı yalnız növbəti redaktəyə/aktivləşməyə qədər silirdi. İndi: yaratma, redaktə,
salon aktivləşməsi, admin qrant təsdiqi (həmin anda mövcud elanlara) və ləğvi — hamısı qrantı oxuyur.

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

**`business_applications`** (köhnə adı `importer_applications`): `operates_salon`, `official_requested`, `whatsapp`,
`makes`, `documents` (köhnə), `status`, `review_note`. Yeni biznes tipi həmişə SHOWROOM.

**`dealers`:** `operates_salon` (V81), `tagline` VARCHAR(80) (V82), `salon_status`,
`pending_profile`, `profile_change_status`, `verified`, `slug`, `whatsapp`.

**`dealer_brand_authorizations`:** `OFFICIAL_REPRESENTATIVE` (Rəsmi). Köhnə
`ORDER_LISTING` sətirləri qala bilər; yeni Sifarişlə onlardan asılı deyil. Köhnə `ORDER_LISTING`
qrantının ləğvi elanlara toxunmur — 2026-11-14-ə qədər həmin markanın sifarişlə elanlarını «stokda»
edib yoxlamaya göndərirdi.

**Miqrasiyalar:** V81 `operates_salon` (köhnə IMPORTER → false), V82 `tagline`,
V83 `importer_applications.whatsapp`, V84 Salon stamp = canlı diler + stok.

---

## 13. API xülasəsi

| Metod | Path | Kim |
|---|---|---|
| POST/GET | `/api/dealers/me/business-application` | BUYER (GET: BUYER\|DEALER) |
| PATCH | `/api/admin/business-applications/{id}/approve\|reject` | ADMIN, yalnız PENDING (2026-11-14) |
| PATCH | `/api/admin/business-applications/{id}` | ADMIN, yalnız PENDING |
| GET/PUT | `/api/dealers/me/salon` | DEALER |
| POST | `/api/dealers/me/salon/submit\|activate\|deactivate` | DEALER |
| GET | `/api/admin/salon-reviews` | ADMIN |
| POST | `/api/admin/dealers/{id}/brand-authorizations` | ADMIN |
| POST | `/api/cars` | login |
| POST | `/api/admin/cars` | ADMIN (dərhal ACTIVE) |
| POST | `/api/cars/{id}/inquiries` | login |
| PATCH | `/api/cars/{id}/sold` | satıcı |

Mobile eyni qaydalar: `/api/mobile/v1/dealer/me/business-application`, `/api/mobile/v1/dealer/me/salon*`.

---

## 14. Fayl xəritəsi

- Web: `BusinessApplicationView.tsx`, `SalonVerificationView.tsx`, `salonFormUtils.ts`, `SalonInfoCard.tsx`
- Admin: `BusinessApplicationsView.tsx`, `ImporterApplicationSummary.tsx`, `DealersView.tsx`
- Mobile: `business_application_screen.dart`, `salon_screen.dart`
- Backend: `BusinessApplicationService.java`, `DealerSalonService.java`, `DealerAccessService.java`, `CarService.java`, `AdminService.java`, `ListingModerationService.java`
- Audit testləri: `DealerFlowAuditIntegrationTest`, `CarServiceOrderListingIntegrationTest` (Rəsmi per marka)
- Nişan: `packages/shared/src/listing-badges/index.ts`
- i18n: `packages/shared/src/i18n/translations/{az,en,ru}.ts`, `errorMessages.ts`
- QA seed: `scripts/seed-business-case-matrix.py`
- E2E: `apps/e2e/tests/public/business-lifecycle-deep.spec.ts`

---

## 15. Bilinən drift

1. `docs/DEALERS.md` və `docs/MASTER.md` hələ köhnə iki-yol modeli danışır — bu sənəd üstündür.
2. ~~`ImporterApplicationService` şərhində «logo/cover optional» yazılıb — səhvdir~~ — 2026-11-14 yoxlandı:
   kod (`BusinessApplicationService`) loqo/cover tələb etmir; şərh doğrudur, bu drift qeydi səhv idi.
3. `product-strategy.mdc` showroom-u pauzada göstərir; `flags.ts` hər ikisini `true` saxlayır.
4. Köhnə `IMPORTER` enum / `ORDER_LISTING` qrantları DB-də qala bilər; yeni axın onları yaratmır.

---

## 16. Audit 2026-11-14 — tapıntılar və düzəlişlər (əvvəl → sonra)

Budaq `fix/dealer-flow-audit`. Hər sətrin testi `DealerFlowAuditIntegrationTest`-dədir (Rəsmi üçün
həm də `CarServiceOrderListingIntegrationTest`), real brauzer yoxlaması e2e-də.

| # | Mövzu | Əvvəl | Sonra |
|---|---|---|---|
| 1 | Müraciət qərarı | İstənilən statusda təsdiq/imtina: təkrar təsdiq salonu yenidən seed edir, adminin sonrakı Rəsmi dəyişikliyini üstələyir; təsdiqlənmişə imtina — diler qalır | Yalnız `PENDING`; əks halda 409 `business_application.not_pending` |
| 2 | Rəsmi nişanı | Rəsmi dilerin bütün stok markaları; qrant ləğvi müvəqqəti | Yalnız ACTIVE qrantı olan marka; qrant təsdiqi mövcud elanları dərhal işarələyir, ləğv qalıcıdır; markasız rəsmi müraciət 400 |
| 3 | Köhnə `ORDER_LISTING` ləğvi | Sifarişlə elanları «stokda» + yoxlamaya | Elanlara toxunmur |
| 4 | Bloklanmış salon | Sahib bloklanır, komanda işləməyə davam edir; Rəsmi qalır | Komanda 403 `dealer.disabled`; Rəsmi silinir, keş yenilənir |
| 5 | Admin diler silməsi | Sətirlər birbaşa silinir: elan mediası S3-də qalır, keş köhnə, köhnə imtina olunmuş müraciəti olan sahib FK səbəbindən silinmir | Hesab silmə ilə eyni purge (`UserDataDeletionService`); komanda üzvləri BUYER olur |
| 6 | İki salon | Gözləyən müraciətçi başqa komandaya qoşulub təsdiqlənirsə — iki salon, bütün diler sorğuları 500 | Təsdiq 409 `team.already_in_other_salon` |
| 7 | Sahəni silmək | Web/mobil təmizlənmiş sahəni göndərmirdi — silinmirdi | `""` göndərilir, server silir |
| 8 | Menecer faylları | Menecerin loqo/cover/sənədi rədd olunurdu | Hərəkət edən üzvün öz faylı qəbul olunur |
| 9 | İlk profil yoxlaması | Təqdim ad+telefonla, təsdiq loqo+cover tələb edirdi — admin yalnız imtina edə bilirdi | Təsdiq olunur; `verified` yalnız loqo+cover varsa |
| 10 | Ad unikallığı | Yalnız müraciət göndəriləndə | Həm də admin müraciət düzəlişi, profil dəyişikliyi, admin redaktəsi və yaratması |
| 11 | Giriş telefonu (admin) | Normallaşdırılmadan, unikallıq yoxlanmadan yazılırdı | `+994XXXXXXXXX`, başqa hesabda varsa 400 `auth.phone_in_use` |
| 12 | Salon telefonu | Giriş telefonu səssizcə salon telefonu kimi yazılırdı; mobil salon telefonu olmadan yayıma icazə vermirdi | Giriş telefonu yalnız göstərmə üçün ehtiyatdır; mobil = web = server |
| 13 | İctimai `verified` | «Salon canlıdır» (özünü yayımlayan hər salon «doğrulanıb») — mobil diler profilində görünür | Adminin `verified` bayrağı |
| 15 | «Aktiv et» düyməsi (`canActivate`) | Loqo **və** cover tələb edirdi, `activate()` isə yalnız ad + telefon — loqosuz/cover-siz təsdiqlənmiş salon web/mobildən heç vaxt yayımlana bilmirdi (real brauzer testində tapıldı) | `activate()` ilə eyni qayda (ad + salon və ya giriş telefonu) |
| 16 | Admin mətnləri | Qrant ləğvi: «satıcı bu markada elan yerləşdirmə hüququnu itirəcək» (yanlış — yalnız Rəsmi gedir); müraciət xəbərdarlığı: «logo/cover qəbuldan sonra profildə doldurulur» (müraciətdə də göndərilir) | Düzgün mətn, az/en/ru |
| 17 | Elan detalında «Rəsmi nümayəndə» möhürü (web + mobil) | Dilerin ümumi bayrağı: rəsmi BMW dilerinin Toyota elanında da «Rəsmi nümayəndə» | Yalnız elanın markası üçün aktiv qrant varsa (stok və ya sifarişlə); `CarService.toDetailResponse` |
| 18 | Sifarişlə elan avtomatik **rədd olunurdu** (real brauzer testində tapıldı) | 2026-11-04-dən (`425fc4df`) web forması sifarişlə elan üçün şəhər göndərmir, `ListingRuleChecker` isə şəhəri hər elan üçün tələb edirdi → hər sifarişlə elan `LOCATION_REQUIRED` ilə REJECTED. Dev bazasında son 30 gündə sifarişlə elan yoxdur; prod-da həmin tarixdən sonra verilənlər yoxlanmalıdır | Sifarişlə elan üçün şəhər tələb olunmur (maşın xaricdədir); stok elan üçün qayda qalır — `ListingRuleCheckerTest` |
| 19 | Silinmiş elan — soft 404 | «Tapılmadı» səhifəsi, amma HTTP **200**: `cars/[slug]/loading.tsx` skeleti əvvəl göndərirdi, səhifənin `notFound()`-u statusu dəyişə bilmirdi | Real **404** + `noindex`: yoxlama `cars/[slug]/layout.tsx`-də (loading sərhədindən kənar, eyni keşli `fetch`, əlavə API çağırışı yoxdur). `carsApi.getBySlug` yalnız 404-ü «yoxdur» sayır — 5xx/şəbəkə xətası atılır (əvvəl hamısı «yoxdur» olurdu; indi 404-ə çevrilsəydi API qısa dayananda bütün elanlar axtarışdan düşərdi) — `carsApi.test.ts`, e2e G2 |
| 20 | Fayl növü adından | Web/admin loqo, örtük, elan foto/video növünü fayl adından götürürdü: `.jpg` adlı PNG (mənbənin real salon örtükləri) «Dəstəklənməyən fayl formatı» ilə rədd olunurdu, müraciət örtüksüz gedirdi. Server və mobil artıq baytlardan qərar verirdi (S4, MEDIA-MOB-032) | Hər yükləmə yolu baytlardan: `contentTypeFromBytes` (presign, PUT, `POST /media/photos`), yoxlamalar baytların tanınan növ olmasına baxır; ölçü/keyfiyyət qaydaları eyni — `docs/flows/media/FLOW.md`, MEDIA-WEB-033, e2e A4/C3 real `.jpg`-PNG faylları ilə |
| 14 | Kiçiklər | Köhnə status endpoint `dealerVerified` = READY/ACTIVE; tapılmayan müraciət `dealer.not_found`; `publishSeededSalon` səbəbi udurdu; ölü `DealerService.submitVerificationRequest`; qrant ləğvində keş; diler siyahısında N+1; axtarışda `%`/`_` wildcard | Real `verified`; `business_application.not_found`; səbəb loq-a yazılır; ölü kod silindi; keş yenilənir; bir sorğu; hərfi mətn |

- Stend əvvəl keş təmizləməni (revalidate) ümumiyyətlə sınamırdı — sirr təyin olunmurdu; indi `stack.sh` verir.

Geri götürülən tapıntı: «`contactPersonName` "null null" ola bilər» — `users.first_name/last_name`
NOT NULL-dur, bu hal mümkün deyil. Toxunulmayan, ayrıca qeyd: asinxron AI moderasiya elanı bütöv
sətir kimi yazır; moderasiya bitməmiş admin eyni elanın bayrağını dəyişsə (məs. salonu bloklasa),
dəyişiklik itə bilər — ümumi `Car` yazma problemi, diler axınından asılı deyil.

