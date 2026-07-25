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
| Make / model / city discovery | Path hubs `/cars/make/{slug}`, `/cars/make/{make}/{model}`, `/cars/city/{slug}` |
| Catalog discovery | `/` and `/cars` with `ItemList`, WebSite + Organization on home |
| FAQ rich results | `FAQPage` JSON-LD on `/help/popular_questions` |
| Fast indexing | `sitemap.xml` (listings + landings) + `robots.txt` + SSR HTML |
| Freshness after admin edits | On-demand `revalidatePath` / `revalidateTag` (≤60s TTL fallback) |
| Private surfaces | `noindex` on auth, account, dashboard; sold / non-ACTIVE listings |

**Current product note:** Avtosalonlar catalog (`/dealers`, `/avtosalonlar`) is temporarily redirected and **excluded from the sitemap**. Re-enable dealer URLs + `AutoDealer` schema when the catalog returns.

Locale is cookie-driven (`lang` on `<html>`). There are **no separate hreflang URLs** yet — document before adding multi-URL locales.

---

## 2. Implementation map

| Concern | Location |
|---|---|
| Site URL / OG defaults | `packages/shared/src/seo/site.ts` |
| Slug / hub paths | `packages/shared/src/seo/slug.ts` (sync with backend `SlugService`) |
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

Reserved segments under `/cars/`:

| URL | Meaning |
|---|---|
| `/cars/make/toyota` | All ACTIVE Toyota listings |
| `/cars/make/toyota/camry` | Make + model hub |
| `/cars/city/baki` | City hub (`location`) |
| `/cars/{listingSlug}` | Individual listing |

Filters that are **only** make, make+model, or city navigate to these paths (not `?make=`). Composite query filters on `/` and `/cars` stay as query URLs and are **`noindex`** with canonical back to `/` or `/cars`. Pure make/model/city query URLs canonicalize to the matching hub.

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

---

## 5. JSON-LD

Use `<JsonLd data={…} />` (supports one object or an array).

| Schema | Where |
|---|---|
| `Organization` + `WebSite` | Homepage |
| `ItemList` | First page of listing results (home + `/cars`) |
| `CollectionPage` + `BreadcrumbList` + `ItemList` | Make / model / city hubs |
| `Car` + `BreadcrumbList` (Home→Cars→Make→Model→Listing) | Car detail |
| `FAQPage` | `/help/popular_questions` |
| `AutoDealer` | Dealer detail (ready in code; routes currently redirected) |

SearchAction on `WebSite` targets `/cars?make={search_term_string}` (catalog make filter; clients should prefer hub paths when possible).

---

## 6. HTML semantics (public)

| Rule | Practice |
|---|---|
| Landmarks | Skip link → `header` / `nav` → `main#main-content` → `footer` |
| One `h1` | Homepage, `/cars`, hubs, car detail header, info pages |
| Listing cards | `<article>` + grid as `<ul>/<li>`; favorite control **outside** the card link |
| Detail | `<article>` with `<header>` (`h1` first), `<section>` for specs/description, `<aside>` for buy box |
| Dates | `<time dateTime="…">` on listing cards and detail |
| Auth | Auth chrome + `<main>`; `noindex` |
| Footer mesh | Popular make/city hub links from `/api/seo/hubs` |

Do not nest `<main>` inside `<main>` (dashboard content uses `<section>`).

---

## 7. Sitemap & robots

**Sitemap includes:** `/`, `/cars`, info pages, ACTIVE car listing URLs, make/model/city landings.

**Sitemap omits (while disabled):** `/dealers`, dealer slugs.

**Robots:** disallow auth, account, dashboard, API paths — see `apps/public/src/app/robots.ts`.

---

## 8. Checklist before shipping a new public page

- [ ] `generateMetadata` (or shared helper) with title, description, canonical
- [ ] OG/Twitter images (default OG OK for non-listing pages)
- [ ] Correct heading outline (`h1` → `h2`…)
- [ ] Landmarks / lists / `alt` text
- [ ] JSON-LD if the page type warrants it (listing, FAQ, org, hub)
- [ ] `noindex` if the page is private, sold, or a thin query facet
- [ ] Add to sitemap only if permanently public and indexable
- [ ] Wire cache tags + backend revalidate if the page shows listing data

---

## 9. Search Console

Set `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` so root `generateMetadata` emits `verification.google`. Until the property is ready, leave unset — do not commit placeholder tokens.
