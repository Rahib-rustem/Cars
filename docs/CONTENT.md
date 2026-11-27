# Content — CMS Səhifələri, Platform Ayarları, Frontend Revalidasiya

> Kodla doğrulanıb: `backend/src/main/java/com/cars/content/`, Flyway `V15`, `V22`, `V31`,
> `V32`, frontend `apps/public/src/modules/info/`. SEO revalidasiya kontraktı üçün bax
> [`SEO.md`](./SEO.md) §4.

---

## 1. ContentPage nədir

11 statik səhifə × 3 dil (`az`/`en`/`ru`) = 33 seed JSON faylı
(`backend/src/main/resources/content-seed/{az,en,ru}/*.json`):

| `pageId` | Public URL |
|---|---|
| `about` | `/haqqimizda` |
| `contact` | `/elaqe` |
| `faq` | `/komek/tez-tez-verilen-suallar` |
| `terms` | `/sehifeler/istifade-shertleri` |
| `privacy` | `/sehifeler/mexfilik` |
| `cookies` | `/huquqi/kukiler` |
| `safety` | `/komek/alici-tehlukesizliyi` |
| `posting-rules` | `/sehifeler/qaydalar` |
| `dealers-help` | `/komek/avtosalonlar` (**sitemap-dən çıxarılıb** — Showroom proqramı dayandırılıb) |
| `law` | `/sehifeler/qanunlar` |
| `order-recommendations` | `/sehifeler/sifarish-meslehetleri` |

**Cədvəl:** `content_pages` (`page_id`+`locale` unikal cütü), `content_page_revisions`
(hər dəyişiklikdən sonra tam JSON snapshot-u, son 20-si saxlanılır — draft/publish/unpublish/
restore/reseed-in HAMISI revizyon yazır).

**State machine (`ContentPageStatus`): `DRAFT` ↔ `PUBLISHED`** — cəmi iki hal:

| Əməliyyat | Nəticə |
|---|---|
| `saveDraft` | Məzmunu yeniləyir; **yeni səhifə** `DRAFT` başlayır, mövcud səhifənin statusu TOXUNULMUR |
| `publish` | → `PUBLISHED`, `publishedAt=indi`, frontend-i revalidasiya edir |
| `unpublish` | → `DRAFT` (`publishedAt` silinmir), revalidasiya edir |
| `restoreRevision` | Köhnə revizyonun JSON-unu geri qaytarır, status DƏYİŞMİR, revalidasiya YOXDUR |
| `delete` | Səhifə + bütün revizyonları silinir, revalidasiya edilir (canlıdan da düşsün deyə) |

**İctimai oxuma** (`GET /api/content/{pageId}`) yalnız `PUBLISHED` sətirləri qaytarır — qaralamalar
görünmür.

**Seed-sinxronizasiya** (`ContentSeedRunner`, hər açılışda işləyən `ApplicationRunner`):
classpath-dəki 33 faylın SHA-256 fingerprint-i hesablanır, `platform_settings`-dəki
`content.seed.applied_hash` ilə müqayisə olunur — **dəyişməyibsə heç nə etmir**, dəyişibsə bütün
seed səhifələri yenidən yazıb dərc edir. Admin `POST /api/admin/content/sync-seed?force=` ilə əl
ilə də tətikləyə bilər.

---

## 2. PlatformSetting

`platform_settings` cədvəli — **yalnız iki məqsəd üçün** işlədilir (kodda başqa istifadəçisi
tapılmadı):

1. **İctimai əlaqə məlumatı**: `support_email`, `abuse_email`, `contact_phone`,
   `support_hours_{az,en,ru}` — `GET /api/content/settings/public`-də göstərilir.
   `dealers_email` **qəsdən İCTİMAİ SIYAHIDAN ÇIXARILIB** (Showroom proqramı dayandırıldığı üçün).
2. **Daxili "bookkeeping"**: `content.seed.applied_hash` — yalnız §1-dəki fingerprint yoxlaması
   üçün.

Ümumi feature-flag/config anbarı DEYİL — `packages/shared/src/product/flags.ts`-dəki flag-lər
bundan tam ayrıdır (bax `MASTER.md` §13).

**Domen keçidi** (`V31`): `support@cars.az`→`support@avtoline.az`,
`abuse@cars.az`→`abuse@avtoline.az`, `dealers@cars.az`→`dealers@avtoline.az`.

---

## 3. ContentBrandCopy — canlı sanitasiya (hər oxumada, yazıda YOX)

`ContentPageService.toResponse()` **hər çağırışda** iki keçid tətbiq edir (ucuz substring
yoxlaması ilə lazımsız işi atlayır):

1. **Brend/email dəyişikliyi**: köhnə `cars.az` email/domen adlarının hamısı `avtoline.az`-a
   çevrilir (bir neçə hərf-böyüklüyü variantı ilə); istənilən `dealers@...` formatı
   `support@avtoline.az`-a keçir (Showroom/dealer inbox-u hələ ictimai deyil).
2. **Dealer-lüğəti təmizlənməsi**: ~40 söz/ifadə əvəzlənməsi (AZ/EN/RU) — "dealer"→"seller",
   "diler"→"satıcı", "дилер"→"продавец" və s. Şərhdə açıq yazılıb: bu, `packages/shared`-dəki
   frontend `scrubPausedDealerCopy`-nin backend güzgüsüdür.

**Təhlükəsizlik fallback-ı:** dəyişiklikdən sonra JSON yenidən parse olunmursa, **orijinal,
dəyişməmiş məzmun** qaytarılır — pozğun regex heç vaxt canlı səhifəni korlamır.

---

## 4. FrontendRevalidateService — SEO-ilə əlaqə

`POST {app.frontend.url}/api/revalidate`, `Authorization: Bearer {app.frontend.revalidate-secret}`.
Sirr boşdursa **sakitcə keçilir** (istisna atmır); HTTP xətası da sadəcə warning kimi loglanır —
revalidasiya heç vaxt çağıran əməliyyatı sındırmır.

**Nə vaxt və harada göndərilir (2026-11-26-dan):** çağıranın tranzaksiyası **commit olunandan sonra**
(tranzaksiya yoxdursa dərhal), `revalidateExecutor` thread-ində (`FrontendRevalidateClient`,
connect 2 s / read 10 s — `app.frontend.revalidate-connect-timeout-ms`, `…-read-timeout-ms`).
Rollback olan tranzaksiya heç nə revalidasiya etmir.
- **Əvvəl:** sinxron `new RestTemplate()` (timeout yox), tranzaksiyanın içində — admin təsdiqi/imtinası
  saytın bütün revalidasiyasını gözləyirdi (e2e stenddə 17–36 s), sayt ilişsəydi admin sorğusu da
  ilişərdi; üstəlik sayt hələ commit olunmamış köhnə sətri yenidən keşə ala bilərdi.
- **İndi:** admin cavabı dərhal qayıdır; revalidasiya bir neçə yüz ms sonra gedir. Növbə doludursa
  (`500`) çağırış atılır və loglanır — səhifə 60 s fallback ilə yenə təzələnir.
- Qeydiyyat `afterCompletion(COMMITTED)` ilə edilir, `afterCommit` ilə yox: `CarService#revalidateExpired`
  kimi çağıranlar artıq başqa `afterCommit`-in içindədir və orada yeni `afterCommit` heç vaxt çağırılmır.

**Kim çağırır:**
- `ContentPageService` — publish/unpublish/delete/reseed
- `CarService` — elan yaradıl/yenilən/status dəyişəndə (5 nöqtə)
- `AdminService` — admin elan əməliyyatlarında (8 nöqtə)
- `ListingModerationService` — AI moderasiyadan sonra

Elan üçün `revalidateCarListing()` `/`, `/elanlar`, elan-spesifik path+tag, make/model/şəhər
hub-larını hamısını birdən revalidasiya edir. Tam kontrakt üçün bax `SEO.md` §4.

---

## 5. REST API

**`ContentController`** (`/api/content`, ictimai):

| Metod | Path | Təyinat |
|---|---|---|
| GET | `/api/content/{pageId}` | Dərc olunmuş məzmun (`locale` param, default `az`) |
| GET | `/api/content/sitemap` | Sitemap üçün dərc olunmuş səhifə siyahısı (`dealers-help` xaric) |
| GET | `/api/content/settings/public` | İctimai əlaqə ayarları |

**`AdminContentController`** (`/api/admin/content`, `content.read`/`content.manage`):
siyahı, tək səhifə, revizyonlar, `saveDraft`, `ensure`/`ensure-all`, `publish`, `unpublish`,
`restore/{revisionId}`, `delete`, `sync-seed`.

**`AdminPlatformSettingsController`** (`/api/admin/platform-settings`, `settings.manage`):
siyahı, `PUT /{key}` (yalnız mövcud açar — yeni açar yaratmır).

---

## 6. Frontend (`apps/public/src/modules/info/`)

`lib/fetchContent.ts` — server-side, ISR cache ilə çəkir; **backend əlçatmaz olsa bundled
static məzmuna fallback edir** (FAQ-da CMS cavabı boşdursa bundled mətnlə birləşdirilir).
`hooks/useInfoPageContent.ts` — client-side, focus + hər 60 saniyədən bir canlı yeniləyir.
Görünüş komponentləri: `FaqAccordion.tsx`, `LegalDocument.tsx`, `StaticPageShell.tsx`,
hər `pageId` üçün ayrı view (`AboutView.tsx`, `FaqView.tsx`, `LegalPageView.tsx` və s.).

---

## 7. Test örtüyü

**2026-08-17 düzəliş:** `backend/src/test/java/com/cars/content/` üç fayl, 32 test:
`ContentPageServiceIntegrationTest` (21 — draft/publish/unpublish/restore/delete/ensurePage state
machine, validasiya, yuxarıdakı §1-in "mövcud səhifənin statusu toxunulmur" davranışını tam-en
pin edir, real DB-yə qarşı), `PlatformSettingServiceIntegrationTest` (4), `ContentBrandCopyTest`
(7, saf funksiya, DB yoxdur). `ContentController`, `AdminContentController`,
`FrontendRevalidateService` üçün hələ ayrıca test yoxdur (controller-səviyyəli HTTP testlər).
