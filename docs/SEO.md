# SEO Guide (Avtoline)

Cars (Avtoline) is primarily a content-discovery platform — buyers find listings through search engines.
SEO is a first-class acquisition channel for the public Next.js app (`apps/public`).

Production hosts: `avtoline.az` (public), `avtoline.az/api` (API). See `docs/DOMAINS.md`.

---

## 1. Strategy

| Goal | How |
|---|---|
| Listing in Google Image Search | `next/image` / `ListingImage` + meaningful `alt` + OG image |
| “Toyota Corolla satılır Bakı” → listing | Per-listing `generateMetadata` + JSON-LD `Car` + `BreadcrumbList` |
| Make / model / city discovery | Path hubs `/elanlar/marka/{slug}`, `/elanlar/marka/{make}/{model}`, `/elanlar/sheher/{slug}` |
| Catalog discovery | `/` and `/elanlar` with `ItemList`, WebSite + Organization on home |
| FAQ rich results | `FAQPage` JSON-LD on `/komek/tez-tez-verilen-suallar` |
| Fast indexing | `sitemap.xml` (listings + landings) + `robots.txt` + SSR HTML |
| Freshness after admin edits | On-demand `revalidatePath` / `revalidateTag` (≤60s TTL fallback) |
| Private surfaces | `noindex` on auth, account, dashboard; sold / non-ACTIVE listings |

**Current product note (2026-11-05):** the showroom program is **live** (`PUBLIC_SHOWROOM_PROGRAM_ENABLED = true`). Before, this note said it was paused and `robots.ts` blocked `/avtosalonlar`, `/dealers`, `/komek/avtosalonlar` unconditionally, so live salon pages were not crawled. Now robots blocks them only when the flag is off, salon pages and salon×make pages are in the sitemap, and the `AutoDealer` schema is enriched. Details: [`flows/dealer-seo/FLOW.md`](./flows/dealer-seo/FLOW.md). Public AI marketing stays paused (`PUBLIC_AI_FEATURES_ENABLED = false`).

**Locale URLs (hreflang):** AZ (default) and the homepage are **unprefixed** (`/elaqe`, `/`). EN/RU use a prefix only on concrete public paths (`/en/elaqe`, `/ru/elanlar/...`). `/az/...` and bare `/en`|/ru` 308 → the unprefixed form. Middleware rewrites `/en|ru/...` to the App Router tree and sets locale for RSC (home locale comes from the cookie). Metadata emits `alternates.languages` (az/en/ru + `x-default`→az). Sitemap uses the same rules. Private routes (`/dashboard`, `/account`, auth) stay unprefixed (cookie only).

---

## 2. Implementation map

| Concern | Location |
|---|---|
| Site URL / OG defaults | `packages/shared/src/seo/site.ts` |
| AZ public path constants | `packages/shared/src/seo/paths.ts` |
| Slug / hub paths | `packages/shared/src/seo/slug.ts` (sync with backend `SlugService`) |
| EN→AZ 301 + AZ→internal rewrites | `apps/public/next.config.ts` |
| JSON-LD builders | `packages/shared/src/seo/structured-data.ts` |
| Listing / hub meta helpers | `packages/shared/src/seo/metadata.ts` |
| Root metadata + GSC verification | `apps/public/src/app/layout.tsx` |
| Sitemap / robots / manifest | `sitemap.ts`, `robots.ts`, `manifest.ts` |
| On-demand revalidate API | `apps/public/src/app/api/revalidate/route.ts` |
| Backend landings / hubs | `com.cars.seo.SeoService` + `SeoController` |
| Backend → public invalidation | `FrontendRevalidateService` |
| Favicon / apple icon | `apps/public/src/app/icon.svg`, `apple-icon.tsx` |

### Required metadata pattern

Every **indexable** page should set:

- `title` / `description` (via `t()` / content CMS where applicable)
- `alternates.canonical`
- `openGraph` + `twitter` (inherit root default OG image when no listing photo)

Private routes: `robots: { index: false, follow: false }` (dashboard layout covers the whole `/dashboard/*` tree).

---

## 3. Path hubs (vs query SEO)

Reserved segments under `/elanlar/`:

| URL | Meaning |
|---|---|
| `/elanlar/marka/toyota` | All ACTIVE Toyota listings |
| `/elanlar/marka/toyota/camry` | Make + model hub |
| `/elanlar/sheher/baki` | City hub (`location`) |
| `/elanlar/{listingSlug}` | Individual listing |

Filters that are **only** make, make+model, or city navigate to these paths (not `?make=`). Composite query filters on `/` and `/elanlar` stay as query URLs and are **`noindex`** with canonical back to `/` or `/elanlar`. Pure make/model/city query URLs canonicalize to the matching hub.

---

## 4. Cache freshness contract

| Mechanism | Role |
|---|---|
| `revalidateTag` / `revalidatePath` | Primary — triggered by backend after approve/reject/archive/update/sold |
| `fetch` `revalidate: 60` | Fallback TTL via `serverApiGet` |
| Tags | `cars`, `car:{slug}`, `hub:make:…`, `hub:model:…`, `hub:city:…`, `seo:sitemap`, `seo:hubs` |

**Required env:**

- Public: `REVALIDATE_SECRET`
- Backend: `app.frontend.revalidate-secret` (same value) + `app.frontend.url`

If the secret is empty, invalidation is skipped (logged) and public pages rely on the 60s TTL only.

The backend call goes out **after the caller's transaction commits**, on `revalidateExecutor`, with
2 s connect / 10 s read timeouts (`FrontendRevalidateClient`). Before 2026-11-26 it was synchronous and
timeout-less inside the transaction: admin approve/reject waited for the whole revalidation and the
site could re-cache the not-yet-committed row. See `CONTENT.md` §4.

---

## 5. JSON-LD

Use `<JsonLd data={…} />` (supports one object or an array).

| Schema | Where |
|---|---|
| `Organization` + `WebSite` | Homepage |
| `ItemList` | First page of listing results (home + `/elanlar`) |
| `CollectionPage` + `BreadcrumbList` + `ItemList` | Make / model / city hubs |
| `Car` + `BreadcrumbList` (Cars→Make→Model) | Car detail — the trail ends on the model hub, not the listing, so every crumb stays a crawlable link |
| `FAQPage` | `/komek/tez-tez-verilen-suallar` |
| `WebPage` / `AboutPage` / `ContactPage` + `BreadcrumbList` (visible crumbs) | Every info page and the customs calculator (2026-11-17) |
| `Blog` (+ `BlogPosting` per post) + `BreadcrumbList` (visible crumbs) | `/bloq` — before 2026-11-17 the list page had none; posts already had `Article` + `BreadcrumbList` |
| `AutoDealer` (+ `image[]`, `sameAs`, `brand[]`, `amenityFeature[]`) | Salon page and salon×make page (`/avtosalonlar/{slug}[/{make}]`) — enriched 2026-11-05; before: name/description/logo/phone/email/address only |

`Organization` (`@id` `…/#organization`) and `WebSite` (`@id` `…/#website`, `publisher` → the organization's `@id`) form one entity graph; `WebPage.isPartOf` points at the website's `@id`. Until 2026-11-17 `WebSite` repeated the organization inline and carried a `SearchAction` for the sitelinks search box, which Google retired in November 2024; it is gone.

**Site name in Google results (2026-11-17).** Google showed the domain («avtoline.az») instead of «Avtoline» above results. It takes the site name from the homepage `WebSite.name`, `og:site_name` and the home title together, and falls back to the domain when they are missing or disagree. Before → after:
- `og:site_name` existed only in the root layout; every page that set its own `openGraph` (home, `/elanlar`, blog, blog post, resources, customs calculator, all info pages) replaced it whole, so the homepage had **no** `og:site_name` → every page `openGraph` now sets `siteName: SITE_NAME`.
- `WebSite` had only `name` → also `alternateName: "Avtoline.az"` (`SITE_ALTERNATE_NAME`); `url` stays equal to the homepage canonical.
- Home title/description were brand-first and said «thousands of listings» (prod had none) → search-intent first, like a buyer types it: «Avtoline: avtomobil almaq və satmaq — yeni və işlənmiş maşın elanları» (en/ru alike), description names private sellers, showrooms, video listings, filters, free posting (`home.meta.*`).
- `Organization.logo` was the 1200×630 share image → the square `/logo-512x512.png` (the header wordmark on white).
- Info pages read «Haqqımızda — Avtoline | Avtoline» (seeded title already ends in the brand, then the layout template added it again) → a title that already contains the brand is used as is (`absolute`).

- Info pages (about, contact, help, legal) and the customs calculator carried **no** structured data (only FAQ had `FAQPage`) → each now has `WebPage` (`AboutPage` / `ContactPage` where it fits, `inLanguage`, `isPartOf` WebSite) via `InfoPageSchema` / `webPageSchema`, and a **visible** «Ana səhifə › {page}» trail (StaticPageShell `infoPage`, calculator header) whose `Breadcrumbs` component emits the `BreadcrumbList` — Google wants breadcrumb markup to match a trail the visitor sees.
- `Article.publisher.logo` was the share image too → `/logo-512x512.png`.

**Sitemap (2026-11-17).** Before → after:
- `/bloq` and its posts were in **no** sitemap → `pages.xml` lists `/bloq` in az/en/ru and every post at its AZ URL, `lastmod` = publication date.
- Blog posts are written in Azerbaijani only, yet each claimed en/ru alternates and the first sitemap fix listed `/en|ru/bloq/{slug}` too — one text on three URLs (seen live 2026-11-17) → a post's canonical is always its AZ URL, `hreflang` only `az` + `x-default`, the sitemap and the `/bloq` list (every locale) link the AZ URL.
- `/avtosalonlar` was in no sitemap → listed in `pages.xml` while at least one salon is live (an empty directory is a thin page), `lastmod` = newest salon.
- With no listings, home and `/elanlar` took the **request time** as `lastmod` (changed on every fetch — Google learns to ignore such dates) → newest info-page date, else a fixed date. Info pages keep their real `updated_at` from the content table.

**Listing status and indexing.** Only `ACTIVE` is indexable; every other status renders `noindex, follow`, a deleted listing is 404, the sitemap lists `ACTIVE` only. Never `Disallow` an old listing in robots.txt — Google then cannot read the `noindex` and keeps the URL as a bare result. The hourly auto-expiry (`expireStaleListings`) was a bulk update that told nobody → after commit it revalidates each expired page (+ sitemap/hub tags), which also pings IndexNow, like sold or deleted listings already did.

After deploy, request indexing of the homepage in Search Console; Google updates the site name only after recrawling it (days to weeks) and may still show the domain for a young site.

---

## 6. HTML semantics (public)

| Rule | Practice |
|---|---|
| Landmarks | Skip link → `header` / `nav` → `main#main-content` → `footer` |
| One `h1` | Homepage, `/elanlar`, hubs, car detail header, info pages |
| Listing cards | `<article>` + grid as `<ul>/<li>`; favorite control **outside** the card link |
| Detail | `<article>` with `<header>` (`h1` first), `<section>` for specs/description, `<aside>` for buy box |
| Dates | `<time dateTime="…">` on listing cards and detail |
| Auth | Auth chrome + `<main>`; `noindex` |
| Footer mesh | Popular make / model / city hub links from `/api/seo/hubs` |
| Hub mesh | `HubModelLinks` lists a make's model hubs (with ACTIVE counts) on the make hub and on sibling model hubs, from `/api/seo/hubs/make/{makeSlug}/models` |
| Breadcrumbs | `<nav aria-label>` + `<ol>`; current crumb `aria-current="page"`. No trail starts at the homepage (the header logo already goes there), so `showHomeIcon={false}` everywhere. Top-level pages (`/elanlar`, info/legal, 404/500) render no trail at all — their only crumb would link to themselves. Listing detail also passes `lastIsCurrent={false}` |
| Pagination | `<nav aria-label>` with `rel="prev|next"` on links |

Do not nest `<main>` inside `<main>` (dashboard content uses `<section>`).

---

## 7. Sitemap & robots

Professional sitemap **index** (not a single flat file):

| URL | Contents |
|---|---|
| `/sitemap.xml` | Index pointing at child sitemaps |
| `/sitemaps/pages.xml` | `/`, `/elanlar`, published help/legal info |
| `/sitemaps/hubs.xml` | Make / model / city path hubs (`count ≥ 1`); live salons and their salon×make pages (2026-11-05, ≥ 1 live listing) |
| `/sitemaps/listings/{n}` | ACTIVE listings (sharded at 40k URLs) + primary `image:image` |

Implementation: `apps/public/src/app/sitemap.xml/route.ts` + `sitemaps/*`, helpers in `shared/libs/seo/sitemapXml.ts`. Backend `/api/seo/sitemap` supplies listing paths, `lastModified`, and `imageUrl`.

**Sitemap omits:** auth/account/dashboard, query-facet URLs, hub `?page=` URLs, salons without a live listing. (Before 2026-11-05 it also omitted every salon page — the backend `dealers` list was hard-coded empty.)

**Hub pagination SEO:** page 2+ → `noindex,follow` with canonical to page 1.

**Robots:** disallow auth, account, dashboard, API paths; showroom routes only while `PUBLIC_SHOWROOM_PROGRAM_ENABLED` is off (before 2026-11-05: always) — see `apps/public/src/app/robots.ts`. `Sitemap:` points at `/sitemap.xml`.

---

### Sitemap-in boş qalması — insident (2026-10-19)

| | Əvvəl | Sonra |
|---|---|---|
| `GET /api/seo/sitemap` | **500** hər sorğuda — `SeoService` native sorğunun `COALESCE(updated_at, created_at)` nəticəsini (`java.sql.Timestamp`) `(LocalDateTime)` kimi cast edirdi (`ClassCastException`); commit `90457f1f`, 2026-07-25-dən | 200; bütün 9 tarix sahəsi `SeoService.asLocalDateTime` ilə çevrilir (Timestamp / LocalDateTime / OffsetDateTime / Instant) |
| `sitemaps/listings/*`, `sitemaps/hubs.xml` | **0 URL** (lokal yoxlama: 154 aktiv elan, 28 marka, 87 model, 18 şəhər hub-u sitemap-də yox idi) | hamısı daxildir |
| `loadSeoSitemapData` (public) | `catch { return null }` — xəta heç yerdə görünmürdü | `console.error('[sitemap] …', err)` — xəta logda görünür, statik səhifələr yenə verilir |

Test: `SeoServiceTest.getSitemapEntries_acceptsNativeTimestampRows`, `asLocalDateTime_handlesEveryDriverTimestampShape` (əvvəlki testlər mock-da `LocalDateTime` verdiyi üçün xətanı tutmurdu). Production deploy-dan sonra Search Console-da sitemap-i yenidən göndərmək lazımdır.

## 8. Checklist before shipping a new public page

- [ ] `generateMetadata` (or shared helper) with title, description, canonical
- [ ] OG/Twitter images (default OG OK for non-listing pages)
- [ ] A page-level `openGraph` replaces the layout's whole — include `siteName: SITE_NAME`
- [ ] Correct heading outline (`h1` → `h2`…)
- [ ] Landmarks / lists / `alt` text
- [ ] JSON-LD if the page type warrants it (listing, FAQ, org, hub)
- [ ] `noindex` if the page is private, sold, or a thin query facet
- [ ] Add to sitemap only if permanently public and indexable
- [ ] Wire cache tags + backend revalidate if the page shows listing data

---

## 9. Search Console

Set `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` so root `generateMetadata` emits `verification.google`. Until the property is ready, leave unset — do not commit placeholder tokens.

---

## 10. Core Web Vitals (public catalog)

Goal: **chrome instant, cards can stream**.

| Lever | Practice |
|---|---|
| FCP | RSC shell (navbar/footer chrome, h1); footer SEO hubs in `Suspense`; filters code-split |
| LCP | First 4 listing images `priority` + `fetchPriority=high`; Inter with `latin-ext` + `cyrillic`; AVIF/WebP |
| JS | I18n loads **one** locale (`@cars/shared/i18n/runtime`); catalog meta/popularMakes after `requestIdleCallback` |
| Caching | `serverApiGet` tags + 60s ISR; long-cache `/_next/static` |

Measure with production build (`next build && next start`) + Lighthouse / CrUX — not `next dev`.

---

## Brand icons, logo, share image (2026-11-17)

The **favicon and app icons** are generated by `node scripts/brand/generate-brand-assets.cjs` from
one vector mark: an italic **A** whose crossbar shoots out to the right as a motion line, with a white
dashed road centre line between its legs (the legs read as the road's edges), orange
`#E07B2E` on `#191919` (the user's pick «C1», the A2 letter plus the road). It is uppercase, sharp-cornered and orange, so it stays
clearly apart from the lowercase, rounded, red «auto.az».

The road has two drawings. Large icons (192 / 512, maskable, apple-touch) keep four fine dashes that
shrink towards the horizon. Tab sizes (`favicon.svg`, `favicon.ico` 16/32/48, `favicon-48`, `-96`) use
two thick, long dashes, one below the crossbar and one above it.
Before → after (2026-11-22): one drawing for every size, so at 16–32 px the fine dashes fell below a
pixel and the tab showed a plain A («A iconun ortasında yol xətləri görünmür») → the thick variant for
tab sizes. At 32 px it now shows 12 white pixels of road, where the fine dashes showed one (none at 16 px).

**The logo is not the A.** The logo is the site header's text logo «Avtoline» (`AvtolineLogo`:
orange «Avto» `#EA580C`, dark «line» `#111827`, Inter 800), kept as it is. `scripts/brand/render-header-wordmark.cjs`
renders it once to `brand/avtoline-wordmark.png`. The generator places that wordmark, unchanged, on
white for the square logo and the share image.
On 2026-11-17 the first version put the A and a generated wordmark there, then the old car artwork.
The user corrected both: «faviconla logonu qarışdırma», «logo əvvəldən headerdə olan Avtoline yazısıdır».

| File (`apps/public/public/`) | Spec |
|---|---|
| `favicon.svg` | square vector, rounded dark tile, ~10 % margin, no text |
| `favicon.ico` | 16 + 32 + 48 frames |
| `favicon-48x48.png`, `-96x96`, `-192x192`, `-512x512` | the same tile as PNG |
| `apple-touch-icon.png` | 180×180, **opaque**, full-bleed (iOS rounds it) |
| `icons/maskable-192x192.png`, `-512x512` | full-bleed, the A inside the 80 % safe circle (Android masks) |
| `logo-512x512.png` | the header wordmark, ~10 % margin, on white — `Organization.logo` |
| `og-default.jpg` | 1200×630, 17 KB, the header wordmark on white inside the centre 630×630 — default `og:image` |

Before → after:
- **Every page's `og:image` was a 404.** `/og-default.jpg` had been deleted as "unused" (52222c3b) while `defaultOgImage()` still pointed at it, so shares on WhatsApp, Facebook and Telegram showed no picture. It is back, generated.
- The icons were cut from the raster logo: no SVG, a 256 px frame in the `.ico`, a transparent apple icon (iOS painted it on black), a car too thin to read at 16 px → the A set above. A simplified car was tried first and rejected by the user, who wanted a letter for the icon. Layout `metadata.icons` declares it; app-dir `icon.png` / `apple-icon.png` / `favicon.ico` and the old `public/icons/icon-*.png` / `brand/avtoline-icon-*.png` are gone.
- The manifest listed the 180 px apple icon as an app icon and used a light splash colour → svg + 192 + 512 + maskable 192/512, background `#191919`.
- The admin panel had no favicon → `favicon.svg` / `favicon.ico` copied to `apps/admin/public`.
- The mobile app icon (`apps/mobile/assets/branding/avtoline-app-icon.png`) is not part of this set yet.
