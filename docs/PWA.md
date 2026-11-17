# Avtoline as an installable web app (PWA)

Added 2026-11-17 on `feat/brand-icons`. Before: a manifest with no `id`/`scope`, the 180 px apple
icon listed as an app icon, no service worker, no offline page, no `theme-color`, no iOS web-app
tags. Browsers never offered «Install».

## Pieces

| Piece | File | What it does |
|---|---|---|
| Manifest | `apps/public/src/app/manifest.ts` → `/manifest.webmanifest` | `id`/`scope`/`start_url` `/`, `standalone`, splash and title bar `#191919` (`SITE_THEME_COLOR`), icons svg + 192 + 512 (`any`) and maskable 192/512, shortcuts: post a listing, listings, showrooms, customs calculator |
| Service worker | `apps/public/public/sw.js` | rules below. Plain JS, no library, no build step |
| Registration | `shared/components/ServiceWorkerRegistration.tsx` (in the root layout) | production only, after `load`, `updateViaCache: 'none'`. In dev it removes any worker left on the origin |
| Offline page | `apps/public/src/app/offline/page.tsx` | shown only when a page cannot be fetched at all. `noindex`, no listing data, works with no script (the retry is a plain link) |
| Head tags | root `layout.tsx` | `viewport.themeColor`, `appleWebApp` (capable, title, black status bar), icon links |
| Headers | `next.config.ts` | `/sw.js`: `Cache-Control: no-cache, no-store`, `Service-Worker-Allowed: /` |
| Middleware | `middleware.ts` | `/offline` skips the locale redirect (a redirected response cannot be shown for a navigation) |

## What the service worker caches, and what it never touches

**Listings are never cached** (user requirement, 2026-11-17: the offline page must not affect
listings):
- Every page navigation goes to the network. The worker stores no page, so a visitor never sees an
  old price, a sold car or a removed photo, and search engines see what they always saw. Googlebot
  does not run service workers anyway.
- `/api/*`, listing photos (`/_next/image`, `/media/*`, the media host), `/dashboard`, `/account`,
  `/login`, anything not `GET`, and other origins are passed through untouched.

**Cached:**
- Precache at install: `/offline`, `/favicon.svg`, `/favicon-192x192.png`.
- `/_next/static/*` (hashed, immutable): cache first.
- The site's own static images (icons, logo): stale-while-revalidate, at most 60.

**Updates:** `VERSION` in `sw.js` names the caches. Bump it whenever the rules or the precache
list change. On activate, every `avtoline-*` cache from another version is deleted. The worker
never stores HTML, so it can `skipWaiting()` safely.

## Tests

- `shared/pwa/serviceWorker.test.ts`: the routing table (listing pages, API and photos never
  cached; private and write traffic untouched; static and icon strategies; precache list), and page
  requests online (network answer, nothing stored) and offline (the offline page).
- `shared/pwa/brandAssets.test.ts`: the manifest is installable (id, scope, standalone, 192 + 512 for
  `any` and `maskable`, every icon on disk), and the icon files meet their spec.

Not covered by a unit test: the browser's own install prompt and a real offline navigation. They
need a production build (`next build && next start` on a test port, never in the live app dir) and
a real browser. See «Manual check» below.

## Manual check (production build)

1. Chrome DevTools → Application → Manifest: no errors, «Installable».
2. Service workers: `/sw.js` activated and running.
3. Network → Offline, then open a listing: the offline page. Back online, «Yenidən cəhd et» opens it.
4. Lighthouse → PWA / best practices: no manifest or service-worker warnings.
5. iPhone Safari → Share → Add to Home Screen: the A icon, the name «Avtoline», opens full screen.
