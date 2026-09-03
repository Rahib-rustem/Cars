# Avto xidmətlər səhifəsi və sadə avtosalon qoşulma axını

> **Status:** baxış və qərar sənədi  
> **Tarix:** 2026-09-02  
> **Cari scope:** yalnız mövcud Avtosalonlar kataloqu və müraciət formasının
> sadələşdirilməsi. Servis, mağaza, İcarə (Rent a Car) və Usta implementasiyası
> təxirə salınıb.
> **İcra task-ı:** [`tasks/phase-4-public-app/07-auto-services-hub.md`](../tasks/phase-4-public-app/07-auto-services-hub.md)

## 0. Qərar jurnalı — 2026-09-03 (before → after)

Bu sənədin ilk versiyası (2026-09-02) ilə fərqlər. Kod bu jurnala uyğun yazılır.

| # | Mövzu | Əvvəl (v1) | İndi (2026-09-03) |
|---|---|---|---|
| 1 | Xidmət tab-ları | "Gələcək tab-lar UI-da göstərilmir; `Tezliklə` etiketi işlədilmir" (§3.1) | **4 tab da görünür**: Avtosalon (aktiv), Mağaza / Servis / İcarə (passiv, `Tezliklə` nişanı ilə). Usta tab-ı **yoxdur** — MVP-dən sonraya. Səbəb: tunel.az referansı ilə eyni struktur. |
| 2 | Banner mətni | "Avtomobil biznesinizi Avtoline ilə inkişaf etdirin" / "Avtosalonunuzu təqdim edin…" / CTA "Qoşul" (§3) | Peşəkar, biznesə yönəlik copy: başlıq **"Avtomobil biznesinizi Avtoline-da böyüdün"**, alt mətn **"Avtosalon, mağaza, servis və ya icarə səhifənizi pulsuz yaradın — minlərlə alıcıya çatın."**, CTA **"Səhifə yarat"**, kateqoriya çipləri **Avtosalon · Mağaza · Servis · İcarə** (dekorativ, klik davranışı yoxdur). "Pulsuz" sözü bannerdə qalır. |
| 3 | Kart statistikası | "Kartlara izləyici, paylaşım, reytinq əlavə edilmir" (§8) | **Dəyişmir** — tunel.az-ın İzləyici/Paylaşım statistikası **kopyalanmır**; mövcud sadə `DealerCard` qalır, sonra öz versiyamızda təkmilləşdirilir. |
| 4 | Kabinet girişi (`/account/business`) | "Web: `/account/business` mövcud route qala bilər" (§4) | **Silinir**: `account/business/page.tsx` route + `AccountTabs.tsx`-dəki "Biznes" bəndi + `useBusinessTabAttention` badge. **Redirect yaradılmır** — route heç işlədilməyib, Google index yoxdur. Yeganə giriş nöqtəsi Avto xidmətlər banneri. |
| 5 | Footer | — | `footer.corporate` bölməsi: `footer.businessApply` linki silinən route-a bağlıdır → meyl **Avto xidmətlər hub-una (`/avtosalonlar`)**, yekun deyil (düşünülür). Köhnə guide (`footer.dealersHelp` → `/komek/avtosalonlar`) **Avto xidmətlər guide-i** olur, yeni marşrut **`/komek/avto-xidmetler`** — məzmun, redirect və `PATH_DEALERS_HELP` sabiti sonra. **Hər ikisi açıq, sonraya saxlanılıb.** |
| 6 | Ödəniş | — | Avto xidmətlər hub-u, banner, forma, kartlar və mobil ekvivalent — heç bir yerdə qiymət/tarif/premium copy-si **yoxdur**; xidmətlər **tam pulsuzdur**. |
| 7 | Müraciət forması | v1: 4 sahə (ad, VÖEN, WhatsApp, "Rəsmi nümayəndəyik") | **v2 (task §6.2):** məcburi = fəaliyyət növü (select), müraciət edən şəxsin adı, mobil (read-only), Avtosalon adı. İstəyə bağlı = WhatsApp, ünvan, **VÖEN (optional)**, logo, cover, "Rəsmi nümayəndəyik", "Əlavə xidmətlər" açılan bölmə. Backend: identity + `taxId` sahələri `@NotBlank`-siz. |
| 8 | Təsdiq mərhələləri | v1: iki (müraciət approve + salon profili approve) | **v2: bir mərhələ** — tək müraciət → tək admin approve → salon dərhal `ACTIVE`. İkinci salon-profili yoxlaması ləğv; `verified` etimad nişanı ayrı/sonra (task §6.1). |
| 9 | "Rəsmi nümayəndə" marka seçimi | Bizim son edit-də silinmişdi | **Əvvəlki məntiqə qayıdış:** checkbox işarələnəndə tam marka multi-select; admin approve-da `OFFICIAL_REPRESENTATIVE` qrantı. `businessType` həmişə `SHOWROOM` (task §6.5). |
| 10 | Dublikat Avtosalon adı | Yoxlama yoxdur | **Yeni:** `submit`-də böyük/kiçik hərfdən asılı olmayan yoxlama + yeni `ErrorCode` + mesaj (task §6.4). |
| 11 | Logo / cover fallback | `BuildingIcon` / gradient | **Yeni:** logo yoxdursa adın baş hərfi; cover yoxdursa ad mətn kimi. Ortaq komponent (web + mobil) (task §6.3). |
| 12 | Elan kartı nişanları (Rəsmi / Salon / Sifarişlə) | — | **Dəyişmir — artıq mövcud.** Sifarişlə prioritetli; adi user-də nişan yoxdur (task §6.7). |
| 13 | Platforma | "Web + mobil" | **Dəyişmir** — hər yerdə eyni struktur, eyni contract, eyni mətn açarları. |
| 14 | Admin — biznes müraciətləri | 3 ayrı bölmə (`/avtosalonlar`, `/idxalcilar`, `/business-applications`) | **Vahid "Səhifə müraciətləri" növbəsi + tip/status çipləri** (task §15). Tipə görə detal bloku; gələcək tiplər eyni növbəyə düşür. |
| 15 | Model: Avtosalon vs İmporter | İki ayrı biznes tipi (SHOWROOM / IMPORTER) | **"İmporter" ləğv.** Bir tip — Avtosalon; içində **Diler** və **Distributor** rolları. Mövcud IMPORTER dealer-lər Flyway ilə `SHOWROOM`-a (qrantlar qalır). `/idxalcilar`, `help/importer`, importer i18n, footer `İdxalçı üçün`, mobil seller-type IMPORTER — silinir. `DealerBusinessType` enum + `ImporterApplication*` adları saxlanılır (task §15A). |
| 16 | Subtitle sahəsi | Yalnız salon profilində (`tagline`) | Müraciət formasında **optional subtitle**. "İdxal edirəm" fəaliyyəti burada mətn kimi. Kart/səhifə + elan detalı göstərir. |

> **Açıq suallar (task §6.6):** Q1–Q8 ✅ həll olundu (2026-09-03) — VÖEN optional;
> ad tək sahə + hesaba yazılır; mobil read-only; fəaliyyət növü 4 seçimli select
> (3 disabled); approve-da `salonStatus=ACTIVE` + migration; fəaliyyət detalları
> "Əlavə xidmətlər" açılan bölməsində; dublikat ad → canlı dealer + PENDING
> müraciətə qarşı birbaşa blok; "Düzəliş tələb et" qalır.
>
> **Admin (task §15) + "İmporter" ləğvi (task §15A):** vahid "Səhifə müraciətləri"
> növbəsi + tip/status çipləri; Diler/Distributor rolları; IMPORTER tipi + ayrıca
> axını silinir; `DealerBusinessType` enum və `ImporterApplication*` adları
> saxlanılır. **Bütün texniki qərarlar qapalıdır.**
>
> **Yalnız footer §0-#5 sonraya saxlanılıb** (istifadəçi: "buna sonra qayıdacayıq").

## 1. Məhsul qərarı

İctimai məhsulun adı **Avto xidmətlər** olur. İlk buraxılışda bu hub daxilində
yalnız **Avtosalonlar** funksionaldır. Səhifə iki işi eyni anda görür:

1. Alıcıya aktiv avtosalonları axtarıb tapmağa imkan verir.
2. Avtosalon sahibinə platformaya qoşulmaq üçün aydın və qısa giriş verir.

İstifadəçi ayrıca Hesab → Biznes bölməsini tapmağa məcbur olmur. Tunel.az
nümunəsindəki kimi qoşulma imkanı kataloqun öz daxilində görünür, lakin Avtoline
vizual dili və mövcud dealer məntiqi qorunur.

Gələcək xidmət növləri hazır olmadan UI-da göstərilmir. Bu mərhələdə onlar üçün
tab, `Tezliklə` etiketi, route, data modeli və forma yaradılmır.

## 2. Avtosalonlar səhifəsinin quruluşu

### Web

```text
Avto xidmətlər
Avtomobiliniz üçün etibarlı biznes və xidmətləri bir ünvanda kəşf edin.

[ Avtosalon axtar........................ ] [ Axtar ]

┌──────────────────────────────────────────────────────────┐
│ Avtomobil biznesinizi Avtoline ilə inkişaf etdirin      │
│ Avtosalonunuzu təqdim edin, elanlarınızı paylaşın və    │
│ yeni müştərilərə çatın.                                 │
│                                      [ Qoşul → ]         │
└──────────────────────────────────────────────────────────┘

[ Avtosalonlar ]

24 avtosalon

[ Avtosalon kartı ] [ Avtosalon kartı ] [ Avtosalon kartı ]
```

Desktop-da banner axtarışdan sonra tam enli, lakin alçaq hündürlüklü olmalıdır.
Mətn solda, CTA sağda yerləşir. Banner kartlardan vizual olaraq seçilir, amma
reklam banneri kimi aqressiv görünmür.

### Mobil web və mobil tətbiq

```text
Avto xidmətlər
[ 🔍 Avtosalon axtar ]

┌─────────────────────────────┐
│ Avtomobil biznesinizi       │
│ Avtoline ilə inkişaf etdirin│
│ Avtosalonunuzu təqdim edin  │
│                 [ Qoşul → ] │
└─────────────────────────────┘

[ Avtosalonlar ]

24 avtosalon

[ Avtosalon kartı ]
[ Avtosalon kartı ]
```

Mobil tətbiqdə mövcud axtarış AppBar daxilində qala bilər. Qoşulma kartı isə
scroll olunan siyahının ilk elementi olmalıdır; AppBar hündürləşdirilməməlidir.

## 3. Mətnlər

### Tövsiyə olunan variant

Banner başlığı:

**Avtomobil biznesinizi Avtoline ilə inkişaf etdirin**

Qısa mətn:

**Avtosalonunuzu təqdim edin, elanlarınızı paylaşın və yeni müştərilərə çatın.**

CTA:

**Qoşul**

CTA-nın accessibility adı daha aydın olmalıdır:

**Avtosalon kimi qoşul**

`Biznes müraciəti`, `idxalçı müraciəti`, `dealer qeydiyyatı` kimi daxili
terminlər public səhifədə işlədilmir.

## 3.1 Xidmət tabları

> **Dəyişiklik 2026-09-03:** əvvəlki versiyada yalnız `Avtosalonlar` tab-ı görünürdü
> və `Tezliklə` etiketi qadağan idi. İndi tunel.az referansına uyğun olaraq bütün
> kateqoriya tab-ları göstərilir.

Dörd tab göstərilir:

| Tab | Vəziyyət | Davranış |
|---|---|---|
| **Avtosalon** | Aktiv, default seçili | Avtosalon kartlarını göstərir |
| **Mağaza** | Passiv + `Tezliklə` nişanı | `disabled` — seçilmir |
| **Servis** | Passiv + `Tezliklə` nişanı | `disabled` — seçilmir |
| **İcarə** | Passiv + `Tezliklə` nişanı | `disabled` — seçilmir |

- `Usta` tab-ı **yoxdur** — MVP-dən sonraya təxirə salınıb.
- Passiv tab-lar `aria-disabled="true"`; klik seçim state-ini dəyişmir.
- İkinci real kateqoriya istifadəyə veriləndə həmin tab aktivləşir; lazım olduqda
  `?tab=` route parametri əlavə edilir.

## 4. CTA davranışı

### Giriş etmiş BUYER

`Səhifə yarat` → sadələşdirilmiş avtosalon müraciəti.

> **Dəyişiklik 2026-09-03:** əvvəlki versiyada `/account/business` route-u və kabinet
> girişi saxlanılırdı. İndi kabinet girişi tamamilə silinir (redirect yox), müraciət
> formasının yeganə giriş nöqtəsi Avto xidmətlər bannerindəki CTA-dır.

- Web: müraciət forması `/avtosalonlar` bannerindən açılır; `BusinessApplicationView`
  komponenti saxlanılır, `/account/business` route-u silinir. İstifadəçiyə görünən
  başlıq `Avtosalon kimi qoşul` olur.
- Mobil: giriş nöqtəsi `dealer_directory_screen` banneridir; Hesab/kabinetdəki
  "Biznes" girişi silinir. Forma ekranı və başlıq eyni qalır.

### Giriş etməmiş istifadəçi

> **Dəyişiklik 2026-09-03:** əvvəlcədən login-ə yönləndirmə YOX.

`Səhifə yarat` → **forma birbaşa açılır** → istifadəçi doldurur → "Müraciəti
göndər" → **mobil nömrə + OTP addımı** → təsdiq → eyni axında müraciət göndərilir.
OTP-dən sonra hesab yaradılır/bağlanır, formada yazdığı ad hesaba yazılır.
Giriş etmiş istifadəçidə mobil nömrə hesabdan gəlir (read-only), OTP addımı yoxdur.

### PENDING müraciət

Banner CTA-sı:

**Müraciətin vəziyyəti**

Klik mövcud status ekranını açır.

### APPROVED / DEALER

Banner müraciət təklif etmir:

- profil tamamlanmayıbsa: **Profili tamamla**;
- profil hazırdırsa: **İdarəetmə panelinə keç**.

Eyni istifadəçiyə ikinci müraciət yaratmaq imkanı verilmir.

## 5. Sadələşdirilmiş müraciət forması

> **Dəyişiklik 2026-09-03 (v2):** ilkin 4 sahəlik model genişləndi.
> Yeni sahə modeli, tək-mərhələli təsdiq, dublikat ad yoxlanışı, logo/cover
> fallback, subtitle sahəsi və "Rəsmi nümayəndə" (Distributor) marka seçiminin
> bərpası —
> [`tasks/phase-4-public-app/07-auto-services-hub.md`](../tasks/phase-4-public-app/07-auto-services-hub.md)
> §6, §15, §15A-da detallı. Bütün suallar həll olunub (yalnız footer sonraya).

Formanın başlığı: **Avtosalon kimi qoşul**

### Formada görünən sahələr (v2 — task §6.2)

**Məcburi:**

1. **Fəaliyyət növü** (select) — 4 seçim, yalnız "Avtosalon" aktiv
2. **Müraciət edən şəxsin adı** (tək sahə, hesaba yazılır)
3. **Mobil nömrə** (hesabdan, read-only)
4. **Avtosalon adı** — dublikat yoxlanılır (canlı dealer + PENDING)

**İstəyə bağlı:** **Qısa təsvir / subtitle** (`tagline`), WhatsApp, ünvan, VÖEN,
logo, cover, "Rəsmi nümayəndəyik" checkbox, **"Əlavə xidmətlər"** açılan bölməsi
(test-drive, kredit/lizinq, trade-in, zəmanət, alış və s.).

CTA: **Müraciəti göndər**. Logo yoxdursa adın baş hərfi, cover yoxdursa ad mətn
kimi göstərilir. "Əlavə xidmətlər" istəyənə açılır; doldurulmayan = "yox";
admin təkrar baxışı yoxdur.

### Diler vs Distributor (İMPORTER YOXDUR)

Köhnə "Avtosalon vs İmporter" bölgüsü ləğv. Bir tip — **Avtosalon**
(`businessType = SHOWROOM`), içində iki rol:

- **Diler** — "Rəsmi nümayəndəyik" işarələnmir. Elan nişanı: `Salon`, by-order
  seçiləndə `Sifarişlə`.
- **Distributor** — "Rəsmi nümayəndəyik" işarələnir + **tam marka multi-select**
  ("Rəsmi nümayəndəsi olacağınız markaları seçin"). Admin approve → seçilmiş
  markalar `OFFICIAL_REPRESENTATIVE` qrantı olur. Elan nişanı: qrant olan
  markadan elanda `Rəsmi`; by-order seçiləndə `Sifarişlə` (**prioritetli** —
  marka və rəsmi statusdan asılı olmadan Rəsmi-ni üstələyir).

"Rəsmi" nişanı yalnız admin qrantından sonra. "İdxal edirəm" kimi fəaliyyət
ayrıca tip deyil — **subtitle** sahəsində mətn kimi yazılır. `IMPORTER` enum
dəyəri, `operatesSalon` radio, `/idxalcilar` admin bölməsi, `help/importer`,
importer i18n açarları — silinir (task §15A).

## 6. Müraciətdən sonrakı axın — v2: iki mərhələ → bir mərhələ

**Əvvəl (v1):**
```text
Sadə müraciət → PENDING → admin təsdiqi → DEALER + DRAFT profil
  → profil tamamlanması → İKİNCİ profil yoxlaması → READY
  → istifadəçi aktivləşdirir → ACTIVE → kart görünür
```

**İndi (v2):**
```text
Müraciət (əsas + istəyə bağlı sahələr birlikdə) → PENDING
  → admin təsdiqi (BİR dəfə) → DEALER + salon dərhal ACTIVE → kart görünür
  → sahib profili istənilən vaxt edit edir (admin təkrar baxışı yoxdur)
```

Qorunan məntiq:

- mövcud `Dealer` modeli və `/avtosalonlar`, `/avtosalonlar/{slug}` URL-ləri;
- admin təsdiqi (indi tək mərhələ) və "Düzəliş tələb et" (REJECTED + səbəb);
- dealer elan səlahiyyətləri, stok və `Sifarişlə` elanlar;
- `Rəsmi nümayəndə` marka qrantı (`OFFICIAL_REPRESENTATIVE`);
- elan kartı nişanları (Rəsmi / Salon / Sifarişlə — Sifarişlə prioritetli);
- mövcud avtosalon kartları və detail səhifələri.

Dəyişən:

- **İkinci salon-profili yoxlama mərhələsi ləğv olunur** (`salonStatus` DRAFT→PENDING
  →READY axını, `/dashboard/verification` submit gate). Approve anında salon `ACTIVE`.
- **`verified` etimad nişanı** ayrı, sonrakı, istəyə bağlı admin prosesi olaraq qalır
  (`DealerVerificationRequest`) — bax [salon-review-vs-verify ayrılığı].
- `salonStatus` state machine-in aqibəti və köhnə DRAFT/READY dealer-lərin
  migrasiyası: task §6.6-Q5 (açıq).

## 7. Mövcud səhifə ilə fərq

### Hazırda web

- başlıq və açıqlama;
- axtarış;
- nəticə sayı;
- avtosalon kartları;
- səhifələmə.

Əlavə ediləcək:

- axtarışdan sonra qoşulma banneri;
- istifadəçi statusuna uyğun CTA;
- CTA-dan müraciətə təhlükəsiz geri dönüş.

### Hazırda mobil

- AppBar daxilində başlıq və axtarış;
- avtosalon kartlarının şaquli siyahısı;
- pagination/load-more.

Əlavə ediləcək:

- siyahının əvvəlində qoşulma kartı;
- statusa uyğun CTA;
- girişdən sonra müraciət route-una geri dönüş.

## 8. Kartlar

Qoşulma bannerindən sonra yalnız mövcud `ACTIVE` avtosalon kartları göstərilir.
Kartların data modeli və klik davranışı bu işdə dəyişmir.

Kartda mövcud məlumatlar qalır:

- logo;
- şirkət adı;
- fəaliyyət sahəsi/tagline;
- ünvan və şəhər;
- Rəsmi nümayəndə statusu;
- profilə keçid.

Bu mərhələdə kartlara izləyici, paylaşım, reytinq və ya yeni xidmət kateqoriyası
əlavə edilmir.

## 9. Empty və error halları

Avtosalon nəticəsi yoxdursa qoşulma banneri yox olmamalıdır.

```text
[ Qoşulma banneri ]

Uyğun avtosalon tapılmadı.
Axtarış sözünü dəyişərək yenidən yoxlayın.
```

API xətasında da banner işlək qala bilər; çünki qoşulma route-u kataloq
nəticələrindən asılı deyil.

## 10. Analitika

Minimum event-lər:

- `showroom_join_banner_viewed`
- `showroom_join_clicked`
- `showroom_application_started`
- `showroom_application_submitted`
- `showroom_application_validation_failed`

Ölçüləcək funnel:

```text
Avtosalonlar səhifəsinə baxış
→ Qoşul klik
→ Forma açıldı
→ Forma göndərildi
→ Admin təsdiqi
→ Profil tamamlandı
→ Profil ACTIVE oldu
```

## 11. Qəbul meyarları

- Web və mobil Avtosalonlar səhifəsində qoşulma kartı görünür.
- Qoşulma kartı avtosalon nəticələrindən əvvəl yerləşir.
- Giriş etməmiş istifadəçi formanı birbaşa açır (login-ə yönləndirmə yoxdur);
  mobil nömrə + OTP submit addımında toplanır, müraciət eyni axında göndərilir.
- Formanın məcburi sahələri: fəaliyyət növü, müraciət edən şəxsin adı, mobil
  (read-only), Avtosalon adı. Qalanı optional (v2 — task §6.2).
- Marka seçimi yalnız "Rəsmi nümayəndəyik" (Distributor) işarələnəndə görünür.
- Rəsmi nümayəndə checkbox-u avtomatik status və ya marka qrantı vermir.
- Dublikat Avtosalon adı (canlı dealer + PENDING) → müraciət göndərilmir.
- Approve bir mərhələ — salon dərhal ACTIVE; ikinci yoxlama yoxdur.
- PENDING istifadəçi yeni müraciət yox, statusunu görür.
- DEALER istifadəçi yeni müraciət yox, dashboard keçidi görür.
- "İmporter" tipi heç yerdə yoxdur; mövcud IMPORTER dealer-lər SHOWROOM kimi işləyir.
- Mövcud dealer, elan və avtosalon kartı funksionallığı dəyişmir.
- Web və mobil eyni mətn və status məntiqindən istifadə edir.

## 12. Bu mərhələnin scope-u deyil

- Servis / Mağaza / İcarə tab-larının **funksional** məzmunu (tab-lar görünür, amma passiv)
- Usta kateqoriyası (nə tab, nə forma)
- Xidmət alt kateqoriyaları kataloqu
- Ümumi `/xidmetler` route-u və yeni `business_profiles` data modeli
- İzləyici / paylaşım / reytinq (tunel kartı kopyalanmır)
- Avtosalon kartlarının redesign-ı
- Mövcud profil tamamlama formasının dəyişdirilməsi
