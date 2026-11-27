# `@cars/listing-form` — arxitektura

> Feature səviyyəli sənəd (layihə qaydası 2026-11-25: layihə → feature → kod). Ümumi baxış: [`README.md`](README.md).
> Axın və hallar: [`docs/flows/create-listing/FLOW.md`](../../../docs/flows/create-listing/FLOW.md),
> [`CASES.md`](../../../docs/flows/create-listing/CASES.md).

## 1. Niyə var

**Sahibin qərarı (2026-11-25):** elanı istifadəçi, diler və admin **eyni axınla** yaradır — eyni kaskad, eyni media
yükləmə, eyni validatorlar. Bu paketdən əvvəl (əvvəl → indi):

| Mövzu | Əvvəl | İndi (hədəf) |
|---|---|---|
| Forma | sayt: `apps/public/src/modules/dashboard/components/create-listing/*` (≈40 fayl); admin: ayrıca `apps/admin/src/modules/cars/components/CarFormModal.tsx` (sərbəst mətn, kataloqsuz) | bir forma bu paketdə; hər iki tətbiq onu render edir |
| Şəkil/video yükləmə | sayt: `apps/public/src/shared/hooks/useMediaUpload.ts`; admin: təkrar nüsxə `apps/admin/src/shared/media/upload.ts` | bir modul: `src/api/mediaApi.ts` |
| Validatorlar | sayt: `listingFormSchema.ts`; admin: öz `toRequest` (yalnız 4 yoxlama) | bir modul: `src/schema/listingFormSchema.ts` |
| Kataloq sorğuları | sayt: `vehicleCatalogApi.ts`; admin: kataloq yox | bir modul: `src/api/catalogApi.ts` |

## 2. Sərhəd: paket nəyi daşıyır, tətbiq nəyi verir

Paket heç bir tətbiqin daxili modulunu (`@/…`, `next/*`, Redux) import etmir. Tətbiqə bağlı hər şey
`ListingFormEnvProvider` ilə **içəri verilir** (`src/env/ListingFormEnv.tsx`):

| Port | Nə üçün | Sayt verir | Admin verir |
|---|---|---|---|
| `http` | bütün API çağırışları (kataloq, media, elan) | mövcud `apiClient` (axios, refresh + CSRF interceptor-ları) | `axios.create({ baseURL: '/api', withCredentials: true, xsrf… })` |
| `t`, `locale` | mətnlər (az/en/ru) | `useI18n()` | `getT('az')`, `'az'` |
| `auth` | kim doldurur: qonaq / alıcı / diler / admin; sessiya hazırdır | `useAuth()` | admin sessiyası, rol `ADMIN` |
| `Link` | daxili keçidlər (istifadə şərtləri) | `next/link` | `react-router` `Link` və ya `<a>` |
| `renderSignIn` | qonaq dərcdə OTP | `OtpAuthFlow` | yoxdur (admin həmişə daxil olub) |

Admin-ə xas olan **əlavələr** formanın daxilində ayrıca bölmə kimi gəlir, axının özünü dəyişmir:
salona/istifadəçiyə bağlamaq, dərhal dərc (`POST /api/admin/cars`). Validatorlar, kaskad və yükləmə eynidir.

## 3. Qovluq quruluşu

```
packages/listing-form/
├── docs/                      feature sənədləri (bu fayl, README, axın)
└── src/
    ├── index.ts               ictimai API — yalnız bu fayldan import edilir
    ├── env/                   ListingFormEnvProvider, useListingFormEnv, useListingFormI18n
    ├── api/                   React-sız: http tipi, catalogApi, mediaApi, citiesApi (→ `@cars/listing-form/api`)
    ├── media/                 useMediaUploadWith — yükləmə vəziyyəti hook-u
    ├── cities/                useLoadCitiesWith — şəhər seçicisi üçün yükləyici
    ├── schema/                index → `@cars/listing-form/schema`: listingFormSchema, catalogMappers (React-sız)
    ├── create-listing/        forma komponentləri və hook-ları (sayt-dan `git mv`, davranış dəyişməyib);
    │                          listingFormApis.ts — useCatalogApi/useMediaApi/useMediaUpload/useLoadCities (env.http ilə)
    ├── test/                  ListingFormTestEnv, testHttp — yalnız testlər üçün
    ├── CreateListingForm.tsx  bütöv yaratma axını; app-a görə fərqlənən yalnız proplardır:
    │                          submit, onFinished, loadContactPrefill, contactOverride, ownerSection
    └── EditListingForm.tsx    redaktə (avtomobil kimliyi kilidli); proplar: listingId, load, submit, onDone, breadcrumb

Giriş nöqtələri: `@cars/listing-form` (komponentlər, hook-lar + aşağıdakıların hamısı), `@cars/listing-form/api`,
`@cars/listing-form/schema`. Saf util-lər paketdə deyil, `@cars/shared`-dədir (`phone`, `customs`, `media` →
`fileHash`, `cities` → `POPULAR_CITIES`); gömrük cədvəli `@cars/ui/customs`-dadır (`t` prop ilə).
```

## 4. Köçürmə qaydası

1. Fayllar **dəyişmədən** köçürülür (`git mv`); yeganə dəyişiklik importlardır: `@/shared/contexts/I18nContext` →
   `useListingFormI18n`, `@/design-system` → `@cars/ui`, `vehicleCatalogApi` / `useMediaUpload` → paketin `api/`.
2. Sayt köhnə ünvanları qısa müddət **yenidən export** edir (`useMediaUpload.ts`, `listingFormSchema` istifadəçiləri),
   ki loqo/örtük yükləmələri və profil formaları dəyişməsin. Sonra birbaşa paketə keçirilir.
3. Davranış dəyişikliyi bu köçürmədə **yoxdur**. Ölçü: `docs/flows/create-listing/CASES.md`-in bütün e2e halları
   köçürmədən əvvəl və sonra eyni nəticəni verir (sahib "test et" deyəndə).
4. Admin `CarFormModal`-ın **yaratma** yolu paketin formasına keçir; redaktə ayrıca addımdır.

### 4.1 Modul səviyyəli keşlər (dəyişməməli)

Köçürmədən əvvəl iki keş modul səviyyəsində idi və bir nüsxə olaraq qalmalıdır:

| Keş | Niyə vacibdir | Necə qorunur |
|---|---|---|
| `meta()` sorğusu | səhifə açılışında bir dəfə gedir (2026-10-23, 2 → 1 sorğu) | `catalogApiFor(http)` eyni klient üçün eyni obyekti qaytarır (`WeakMap`). Sayt modulu və forma eyni obyekti alır |
| `uploadedImageDimensions` | serverin oxuduğu ölçülər elan göndəriləndə ötürülür, server şəkli ikinci dəfə açmır | `mediaApi.ts`-də modul səviyyəsində qalıb. Bütün klientlər eyni xəritəni işlədir |

### 4.2 Sayt formanı necə qoşur

`apps/public/src/modules/dashboard/components/PublicListingFormEnv.tsx` saytın `apiClient`, `useI18n`, `useAuth`,
`next/link` və `OtpAuthFlow`-unu env kimi verir. `CreateListingView` və `EditListingView` öz içlərini bununla bükür,
ona görə səhifə faylları (`app/(main)/…/page.tsx`) dəyişməyib.

### 4.2.1 Admin formanı necə qoşur

| Nə | Necə |
|---|---|
| Səhifə | `/cars/new` → `apps/admin/src/modules/cars/views/AdminCreateListingView.tsx` ("Yeni elan" düyməsi bura aparır) |
| Env | `apps/admin/src/modules/cars/components/AdminListingFormEnv.tsx`: `http` = `adminHttp`, `t` = `getT('az')`, rol `ADMIN` (OTP və qonaq draft-ı yoxdur), linklər saytın ünvanına (`VITE_PUBLIC_SITE_URL`) |
| HTTP | `apps/admin/src/services/client/adminHttp.ts` — axios; CSRF başlığı, 401-də panelin **tək** `trySilentRefresh`-i. İkinci yeniləyici olsa, server köhnə refresh token-in təkrarını oğurluq sayıb sessiyanı bağlayır (`RefreshTokenService.rotate`) |
| Salon | `ownerSection` — salon seçimi; seçiləndə kontakt salonun adı/telefonu ilə dolur və kilidlənir (`contactOverride`), çünki server salon elanında onları salondan götürür; seçim götürüləndə kontakt təmizlənir |
| Sifarişlə | `env.orderListingEligible` = seçilmiş salonun `salonStatus === 'ACTIVE'` (serverin `isEligibleOrderBusiness` qaydası) |
| Göndəriş | `POST /admin/cars` (+ `dealerId`) → dərhal `ACTIVE`; nəticə pəncərəsi "yoxlamaya göndərilmədən dərc olundu" yazır (`listing.result.published*`) |
| Redaktə | `/cars/:id/edit` → `AdminEditListingView.tsx` (elanlar cədvəli, detal pəncərəsi və moderasiya növbəsi bura aparır; geri düymə gəldiyi yerə qaytarır). Elan tam `GET /cars/{id}`-dən oxunur (admin hər statusu görür) — `GET /admin/cars/{id}`-də `extraCodes`/`batteryCapacity`/`customsOrigin` yoxdur və köhnə modal onları saxlamada silirdi. Saxlama `PUT /admin/cars/{id}` |
| Sifarişlə (redaktə) | salonun elanı və ya artıq sifarişlə olan elan üçün açıq — forma icazə olmayanda seçimi söndürür, bu da mövcud elanı səssizcə dəyişərdi |
| Kredit faizi | `env.allowCreditRate` — badge seçicisində faiz sahəsi (admin-ə məxsus atribut, köhnə admin formasında da var idi); sayt göndərmir, server göndərilməyəndə mövcudu saxlayır |

### 4.3 Testlər

Paketin testləri `I18nProvider` yerinə `ListingFormTestEnv` ilə render edir, `apiClient` mock-u yerinə `testHttp`
işlədir; kataloq mock-u `../api/catalogApi`-dən `catalogApiFor` ilə **sabit** obyekt qaytarır (komponentlərin
effektləri bu obyektdən asılıdır; hər çağırışda yeni obyekt sonsuz dövr yaradardı). Yoxlanan hallar dəyişməyib.

## 5. Kod sənədi qaydası

Paketdən export olunan hər funksiya, hook və komponentin TSDoc-u var: nəyi həll etdiyi, `@param`, `@returns`,
`@example`. Nümunə: `src/env/ListingFormEnv.tsx`.

## 6. Dəyişiklik tarixçəsi

| Tarix | Əvvəl → indi | Budaq |
|---|---|---|
| 2026-11-25 | Paket yox idi; forma sayt daxilində, admin-də ayrıca forma → paket skeleti, env portları, bu sənəd | `feat/shared-listing-form` |
| 2026-11-25 | kataloq və media çağırışları saytda idi (`vehicleCatalogApi.ts`, `useMediaUpload.ts`) → `src/api/catalogApi.ts`, `src/api/mediaApi.ts`, `src/media/useMediaUpload.ts`. Məntiq dəyişməyib (mexaniki diff ilə yoxlanıb), sayt köhnə ünvanlardan paketə bağlanır | `feat/shared-listing-form` |
| 2026-11-25 | forma sayt daxilində idi (`apps/public/src/modules/dashboard/components/create-listing/`, 55 fayl) → `git mv` ilə `src/create-listing/`; tətbiqə bağlı importlar env-ə keçdi (dil, sessiya, http, OTP); saf util-lər `@cars/shared`-ə, gömrük cədvəli `@cars/ui/customs`-a; sayt `PublicListingFormEnv` ilə qoşulur; Tailwind `content`-ə paket əlavə olundu | `feat/shared-listing-form` |
| 2026-11-25 | yaratma axını (addımlar, validasiya, qonaq draft-ı, OTP, dərc) saytın `CreateListingView`-unda idi (529 sətir); admin `CarFormModal`-da kataloqsuz, kontaktsız ayrıca forma ilə yaradırdı (400 qayıdırdı) → `src/CreateListingForm.tsx`; sayt view-u 70 sətirlik qabıq (`POST /cars`, kontakt prefill, yönləndirmə); admin `/cars/new` eyni formanı işlədir (salon seçimi, `POST /admin/cars`, `adminHttp`). Env-ə `ensureCsrf`, `orderListingEligible`; nəticə pəncərəsinə `published*` mətnləri (az/en/ru); rich-text mətnləri `@cars/ui/rich-text-editor`-ə | `feat/shared-listing-form` |
| 2026-11-25 | redaktə saytın `EditListingView`-unda idi (302 sətir), admin isə `CarFormModal` ilə ayrıca redaktə edirdi (admin cavabından qurulurdu, `extraCodes`/`batteryCapacity`/`customsOrigin`-i saxlamada silirdi) → `src/EditListingForm.tsx`; `carToForm` → `listingToForm` (sxemdə), `hydrateListingCatalog`/`resolveCatalogIds` paketə (kataloq API parametr); sayt view-u 36 sətirlik qabıq; admin `/cars/:id/edit`; `CarFormModal`, `AdminListingVideoField` (+ testi) və RTK `createCar`/`updateCar` silindi. Yeni sahə `creditRate` (admin-ə məxsus, `env.allowCreditRate`); badge seçicisi ilə forma arasındakı çevirmə `badgePickerBinding.ts`-ə çıxdı. Testlər: redaktə testi paketə köçdü, INV-018 + yeni itki halları `listingFormSchema.test.ts`-də | `feat/shared-listing-form` |
