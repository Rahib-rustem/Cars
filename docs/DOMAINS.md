# Avtoline domains & environments

Brand domain: **avtoline.az** (purchased). Local development stays on `localhost`; production uses HTTPS hostnames below.

## Topology

| Host / path | App |
|-------------|-----|
| `https://avtoline.az` | Public Next.js (`apps/public`) |
| `https://avtoline.az/api/*` | Spring Boot API (`backend`) via reverse proxy → `/api/*` |
| `https://admin.avtoline.az` | Admin Vite SPA (`apps/admin`) |
| `https://www.avtoline.az` | Optional redirect → apex |

Local equivalents (unchanged):

| Local | App |
|-------|-----|
| `http://localhost:3000` | Public |
| `http://localhost:8080/api` | API |
| `http://localhost:3001` or Vite `:5173` | Admin |

## Required production env

See [`.env.production.example`](../.env.production.example). Critical vars:

```bash
FRONTEND_URL=https://avtoline.az
ADMIN_FRONTEND_URL=https://admin.avtoline.az
BACKEND_PUBLIC_URL=https://avtoline.az
CORS_ORIGINS=https://avtoline.az,https://www.avtoline.az,https://admin.avtoline.az

NEXT_PUBLIC_SITE_URL=https://avtoline.az
NEXT_PUBLIC_API_URL=https://avtoline.az/api
VITE_API_URL=https://avtoline.az/api

EMAIL_FROM=noreply@avtoline.az
```

`VITE_*` is compile-time — rebuild admin after changing `VITE_API_URL`.

## Contact & mailbox addresses

Four `@avtoline.az` inboxes are provisioned. Status as of 2026-08-01:

| Address | Purpose | Wired where |
|---------|---------|-------------|
| `noreply@avtoline.az` | Transactional sender (password reset, etc.) | `EMAIL_FROM` env var → `app.email.from` → `EmailService.java` (ZeptoMail `from.address`). Already live. |
| `support@avtoline.az` | General public support inbox | `SITE_SUPPORT_EMAIL` (`packages/shared/src/seo/site.ts`) → footer, static info pages (About/FAQ/Legal/Help), contact page's "Email" channel, legal-page contact/privacy/appeal/support paragraphs (all locales). CMS rebrand filters (`sanitizePublicContent.ts`, `ContentBrandCopy.java`) normalize any stray legacy address in stored CMS rows to this one. |
| `complaints@avtoline.az` | Listing reports / abuse | `SITE_COMPLAINTS_EMAIL` (`packages/shared/src/seo/site.ts`) → the FAQ/Help "Report abuse" paragraphs (all locales) only. `ReportListingButton.tsx`/`ReportListingModal.tsx` is **not** a mailto — it's a real API-backed modal (`POST /api/cars/{carId}/reports`, see `REPORTS.md` §2/§4); the mobile app has its own equivalent flow against `POST /api/mobile/v1/listings/{id}/reports`. |
| `businesses@avtoline.az` | Dealer / Importer business inquiries | Wired 2026-08-10, now that the showroom program is live (`PUBLIC_SHOWROOM_PROGRAM_ENABLED=true`). `SITE_BUSINESS_EMAIL` (`packages/shared/src/seo/site.ts`) → footer (second contact line, `footer.business`), and the `dealers-help` guide's support section (`/komek/avtosalonlar`, un-stubbed from its old `redirect('/')`). The old `dealers@avtoline.az` copy in that guide was replaced; the page's content was also rewritten to describe the real Dealer ("Diller") vs Importer ("İdxalçı") application flow (`/account/business`) instead of the stale tier system it used to describe. |

## Reverse proxy sketch

Terminate TLS at the load balancer / nginx, then:

- `/api` → backend `:8080` (preserve path; Spring serves under `/api`)
- `/` → Next.js
- `admin.avtoline.az` → admin static assets (`dist/`)

WebSocket (notifications): allow the same origins as `CORS_ORIGINS`.

Auth cookies (HttpOnly `ACCESS_TOKEN` + readable `XSRF-TOKEN`): set `COOKIE_DOMAIN=.avtoline.az`, `COOKIE_SECURE=true`, `COOKIE_SAME_SITE=None` so public and `admin.avtoline.az` share the session against `avtoline.az/api`.

## DNS checklist

1. Apex `A`/`ALIAS` → load balancer / hosting  
2. `admin` `CNAME` → same LB or admin host  
3. Optional `www` → redirect  
4. SES: verify `avtoline.az` (and `noreply@avtoline.az`)  
5. S3 CORS: allow `https://avtoline.az` and `https://admin.avtoline.az`

## Content-Security-Policy

- **Public (Next):** production headers in `apps/public/next.config.ts` — no `unsafe-eval`; images/media/connect allow `'self'` + S3 (`AWS_S3_BUCKET` / `AWS_REGION`) and optional catalog CDN base. Dev has no CSP (HMR).
- **Admin (Vite):** security headers in `apps/admin/vite.config.ts` (`preview`); set the same CSP at nginx/CloudFront for `admin.avtoline.az` in production.

## What stays localhost

Daily `npm run dev` / `.env.development.example` — no Avtoline hostnames required until you deploy.
