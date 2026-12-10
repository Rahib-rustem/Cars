# Avtoline — Project Overview

> Azerbaijan car marketplace (**avtoline.az**) — Spring Boot, Next.js, Flutter, PostgreSQL, and AWS.

Production hosts: `avtoline.az` (public), `avtoline.az/api` (API), `admin.avtoline.az` (admin), plus native iOS/Android apps built from `apps/mobile/`. See [`docs/DOMAINS.md`](./docs/DOMAINS.md).

> **This file is a short entry point.** The full, code-verified picture of the platform — exact
> dependency versions, every backend module, every business flow, DB schema, mobile app, and an
> honest audit of which other docs are stale — lives in **[`docs/MASTER.md`](./docs/MASTER.md)**.
> Start there for anything beyond a first orientation.

---

## Applications

| App | Stack | Who it's for |
|---|---|---|
| `backend/` | Spring Boot 3.5 (Java 21) REST API | All clients |
| `apps/public/` | Next.js 15 (App Router) | Buyers, sellers, dealers — the public site |
| `apps/admin/` | Vite + React + RTK Query | Internal moderation/admin panel |
| `apps/mobile/` | Flutter + Dart | Native iOS/Android app — code complete, in release prep (see [`docs/MOBILE_APP_TODO.md`](./docs/MOBILE_APP_TODO.md)) |

---

## Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Backend** | Spring Boot 3.5 (Java 21) | REST API, business logic, auth |
| **Frontend Web** | Next.js 15 (TypeScript), React 18 | SSR public site + admin SPA |
| **Mobile** | Flutter (Dart), Riverpod, go_router | Native iOS/Android app, built on a generated OpenAPI client |
| **Database** | PostgreSQL 16 (AWS RDS) | Relational data — 34 tables, see `docs/DATABASE.md` |
| **File Storage** | AWS S3 + CloudFront | Images and videos |
| **Auth** | JWT (Spring Security), phone OTP + Telegram OTP (buyers), email/password (dealers/admin) | Stateless authentication |
| **Deployment** | One server, Docker Compose, automatic deploy from `main` (`docs/DEPLOY_OVH.md`) | Hosting |
| **DB Migrations** | Flyway | Version-controlled schema |
| **API Docs** | SpringDoc (Swagger UI) + generated OpenAPI client for mobile | API documentation & codegen |

Exact pinned versions for every dependency (not just the highlights above) are in
[`docs/MASTER.md`](./docs/MASTER.md) §1, cross-checked against `package.json`/`pom.xml`/`pubspec.yaml`.

---

## Documentation

**Start with [`docs/MASTER.md`](./docs/MASTER.md)** — it indexes every file below, flags which
ones are stale, and gives the full architecture/business-flow picture in one place. Individual
docs worth knowing about directly:

| File | Description |
|---|---|
| [`docs/DATABASE.md`](./docs/DATABASE.md) | Full DB schema — 34 tables, every column/relation |
| [`docs/DEALERS.md`](./docs/DEALERS.md) | Dealer/Salon/Importer system — application flow, profile state machine, admin surfaces |
| [`docs/LISTINGS.md`](./docs/LISTINGS.md) | Car listing lifecycle — create → moderation → status → bump → phone reveal |
| [`docs/ADMIN.md`](./docs/ADMIN.md) | Permissions/roles, moderation queue, user management, statistics |
| [`docs/AUTH.md`](./docs/AUTH.md) | Auth flows — buyer phone/Telegram OTP, dealer email/password, admin, JWT |
| [`docs/INQUIRY.md`](./docs/INQUIRY.md) | Buyer–seller messaging |
| [`docs/FAVORITES.md`](./docs/FAVORITES.md) | Favorites (anonymous localStorage + server-synced) |
| [`docs/ACCOUNT.md`](./docs/ACCOUNT.md) | Account summary/profile/deletion |
| [`docs/REPORTS.md`](./docs/REPORTS.md) | Listing reports |
| [`docs/CONTENT.md`](./docs/CONTENT.md) | CMS static pages + platform settings |
| [`docs/NOTIFICATIONS.md`](./docs/NOTIFICATIONS.md) / [`docs/REALTIME.md`](./docs/REALTIME.md) | Notification channel rules + WebSocket delivery |
| [`docs/VEHICLE_CATALOG.md`](./docs/VEHICLE_CATALOG.md) | Make/model/generation catalog |
| [`docs/SEO.md`](./docs/SEO.md) | SEO strategy, structured data, revalidation |
| [`docs/I18N.md`](./docs/I18N.md) | az/en/ru translation system |
| [`docs/DOMAINS.md`](./docs/DOMAINS.md) | Production domains vs localhost |
| [`docs/AWS.md`](./docs/AWS.md) / [`docs/PROD_READINESS_TODO.md`](./docs/PROD_READINESS_TODO.md) | Infra how-to / actual live infra status |
| [`docs/MOBILE_APP_TODO.md`](./docs/MOBILE_APP_TODO.md) | Mobile master plan, quality gates, task sequence |
| [`docs/MOBILE_API_CONTRACT.md`](./docs/MOBILE_API_CONTRACT.md) / [`docs/MOBILE_DATA_FLOWS.md`](./docs/MOBILE_DATA_FLOWS.md) | Native API contract + mobile data-flow diagrams |
| [`docs/adr/mobile/`](./docs/adr/mobile/) | Mobile architecture decision records (platform, app architecture, IDs, API/auth contract, MVP scope) |
| [`docs/mobile-release/`](./docs/mobile-release/) | Store listing copy, signing runbook, release runbook, privacy disclosures, smoke test matrix |
| [`apps/mobile/ARCHITECTURE.md`](./apps/mobile/ARCHITECTURE.md) / [`apps/mobile/DEPENDENCIES.md`](./apps/mobile/DEPENDENCIES.md) | Mobile app internals — layer boundaries, dependency rationale |
| [`docs/TESTING.md`](./docs/TESTING.md) | Test layers, how to run each suite |
| [`docs/BEST_PRACTICES.md`](./docs/BEST_PRACTICES.md) | Coding standards, conventions |
| [`docs/DESIGN_SYSTEM.md`](./docs/DESIGN_SYSTEM.md) | Design tokens, component library |

Several docs are known to be **stale** (superseded by real code, not yet rewritten) —
`docs/MASTER.md` §15 lists each one with what's wrong. Treat `MASTER.md` as the tie-breaker
whenever another doc disagrees with it.

---

## Task Board

Historical, phase-based build plan in `tasks/` — phases 1–5 (foundation → admin panel) and
phase 6 (mobile app) are complete. Useful as a record of what was built and in what order; for
*current* status use `docs/MASTER.md` §16 (TODO tracker), not this board.

| Folder | Phase | Summary |
|---|---|---|
| [`tasks/phase-1-foundation/`](./tasks/phase-1-foundation/) | Phase 1 | Monorepo setup, shared packages |
| [`tasks/phase-2-design-system/`](./tasks/phase-2-design-system/) | Phase 2 | Tokens, custom icons, components |
| [`tasks/phase-3-backend/`](./tasks/phase-3-backend/) | Phase 3 | Admin endpoints, WebSocket, media API, statistics |
| [`tasks/phase-4-public-app/`](./tasks/phase-4-public-app/) | Phase 4 | Next.js public app — scaffold, SEO, listings, dealers, dashboard |
| [`tasks/phase-5-admin-panel/`](./tasks/phase-5-admin-panel/) | Phase 5 | React admin — scaffold, permissions, all modules |
| [`tasks/phase-6-mobile-app/`](./tasks/phase-6-mobile-app/) | Phase 6 | Flutter mobile app — decisions, backend readiness, foundation, catalog/auth, user features, listing/business, release & operations |

See [`tasks/README.md`](./tasks/README.md) for the full overview and dependency order.

---

## Project Structure

```
cars/
├── apps/
│   ├── public/               ← Next.js 15 public marketplace
│   ├── admin/                ← Vite + React admin panel
│   ├── mobile/                ← Flutter iOS/Android app
│   └── e2e/                  ← Playwright end-to-end tests
├── backend/                  ← Spring Boot 3.5 (Java 21, Maven)
│   └── src/
│       ├── main/java/com/cars/ ← Domain modules and REST API
│       ├── main/resources/     ← Config, catalog data, Flyway migrations
│       └── test/               ← Unit and integration tests
├── packages/
│   ├── api-client/           ← Shared API client primitives
│   ├── shared/               ← Shared runtime utilities and i18n
│   ├── types/                ← Cross-app TypeScript contracts
│   └── ui/                   ← Shared UI components
├── docs/                     ← Architecture and operations documentation
├── scripts/                  ← Catalog, seed, import and QA tooling
├── tasks/                    ← Delivery task board
├── docker-compose.yml        ← Local infrastructure
├── package.json              ← npm workspaces and root commands
└── turbo.json                ← Monorepo task pipeline
```

---

## User Roles

| Role | Permissions |
|---|---|
| **BUYER** | Browse, search, save favorites, send inquiries |
| **DEALER** | All BUYER permissions + create/edit/delete own listings, manage inquiries, Salon/Importer business profile |
| **ADMIN** | Full access — approve/reject listings, manage all users and content |

---

## Environment Variables

See [`.env.example`](./.env.example) at the repo root for the full, current list — this section
only calls out the ones that trip people up.

### Backend
```
DB_USERNAME=
DB_PASSWORD=
JWT_SECRET=
AWS_REGION=
AWS_S3_BUCKET=
AWS_ACCESS_KEY_ID=
AWS_SECRET_ACCESS_KEY=
CORS_ORIGINS=http://localhost:3000
```

### Frontend (`apps/public/.env.local`)
```
NEXT_PUBLIC_API_URL=http://localhost:8080/api
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

> There is no `NEXTAUTH_SECRET`/`NEXTAUTH_URL` — `apps/public` does not use NextAuth (the
> `next-auth` package was removed 2026-08-18 as an unused dependency; see `docs/MASTER.md` §1.4).
