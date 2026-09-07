# Cars Platform — Master Task Board

> All build tasks organised by phase. Work through phases in order.
> Each phase folder contains detailed task files with item-level checklists.

---

## Status Legend

```
[ ] — Not started
[x] — Done
[~] — In progress
[-] — Blocked / skipped
```

---

## Phases Overview

| Phase | Folder | Description | Prerequisite |
|---|---|---|---|
| 1 | `phase-1-foundation/` | Monorepo wiring, shared packages | Nothing |
| 2 | `phase-2-design-system/` | Tokens, icons, all components | Phase 1 |
| 3 | `phase-3-backend/` | Admin endpoints, WebSocket, media, statistics | Nothing (parallel with Phase 2) |
| 4 | `phase-4-public-app/` | Next.js public site, SEO, all modules | Phases 2 + 3 |
| 5 | `phase-5-admin-panel/` | React admin SPA, permissions, all modules | Phases 2 + 3 |
| 6 | `phase-6-mobile-app/` | Flutter iOS/Android app, backend readiness, release | Current backend/public baseline + approved mobile contracts |

Phases 2 and 3 can run in parallel — design system doesn't depend on backend changes.

---

## Phase 1 — Foundation

| File | Summary |
|---|---|
| [`01-monorepo-setup.md`](./phase-1-foundation/01-monorepo-setup.md) | Root package.json, turbo.json, tsconfig, scripts |
| [`02-shared-packages.md`](./phase-1-foundation/02-shared-packages.md) | types, api-client, shared, design-system, ui packages |

---

## Phase 2 — Design System

| File | Summary |
|---|---|
| [`01-tokens.md`](./phase-2-design-system/01-tokens.md) | Color, spacing, typography, shadow, radius, z-index, transition tokens |
| [`02-icons.md`](./phase-2-design-system/02-icons.md) | All custom SVG icon components (no external package) |
| [`03-components.md`](./phase-2-design-system/03-components.md) | All 30+ UI components with variants |

---

## Phase 3 — Backend

| File | Summary |
|---|---|
| [`01-admin-endpoints.md`](./phase-3-backend/01-admin-endpoints.md) | Admin-only REST endpoints, role guard, DTO layer |
| [`02-websocket-notifications.md`](./phase-3-backend/02-websocket-notifications.md) | Spring WebSocket gateway, notification service, message protocol |
| [`03-media-api.md`](./phase-3-backend/03-media-api.md) | Pre-signed URL upload, multipart video, confirm, delete, reorder |
| [`04-statistics.md`](./phase-3-backend/04-statistics.md) | Dashboard stats, monthly trends, top listings |

---

## Phase 4 — Public App

| File | Summary |
|---|---|
| [`01-scaffold.md`](./phase-4-public-app/01-scaffold.md) | Next.js 15, NextAuth, providers, layout, fonts |
| [`02-seo.md`](./phase-4-public-app/02-seo.md) | Metadata, JSON-LD, sitemap, robots, slug system |
| [`03-auth.md`](./phase-4-public-app/03-auth.md) | Login, register, forgot password, NextAuth config |
| [`04-listings.md`](./phase-4-public-app/04-listings.md) | Homepage, search, listing detail, create listing |
| [`05-dealers.md`](./phase-4-public-app/05-dealers.md) | Dealer list, dealer profile page |
| [`06-dashboard.md`](./phase-4-public-app/06-dashboard.md) | Dealer dashboard (my listings, inquiries, account) |
| [`07-auto-services-hub.md`](./phase-4-public-app/07-auto-services-hub.md) | "Avto xidmətlər" hub-u (banner + 4 tab, yalnız Avtosalon aktiv), sadə 4-sahəli avtosalon qoşulma forması, köhnə `/account/business` kabinet girişinin silinməsi, footer dəyişiklikləri. Branch: `codex/auto-services-flow`. Ümumi sənədlər: `docs/SHOWROOM_JOIN_FLOW.md`, `docs/AUTO_SERVICES_PRODUCT_FLOW.md` |

### Paused content workstream

| Status | Task | Branch | Scope |
|---|---|---|---|
| `[-]` | Existing Chinese-vehicle blog audit and improvement | `feature/vehicle-model-content-guides` | Keep the current drafts unchanged for now. When resumed, improve the existing BYD, Li Auto, Zeekr, Xiaomi, Changan, Haval, Geely, Chery, GWM and Jetour material; do not add new models. The detailed queue lives in `docs/MODEL_CONTENT_AUDIT.md` inside that branch. |

---

## Phase 5 — Admin Panel

| File | Summary |
|---|---|
| [`01-scaffold.md`](./phase-5-admin-panel/01-scaffold.md) | Vite + React Router + Redux + layout |
| [`02-auth-permissions.md`](./phase-5-admin-panel/02-auth-permissions.md) | Login, ProtectedRoute, permission system, sidebar |
| [`03-cars-module.md`](./phase-5-admin-panel/03-cars-module.md) | Car listings CRUD + moderation actions |
| [`04-moderation-module.md`](./phase-5-admin-panel/04-moderation-module.md) | Pending queue, bulk approve/reject |
| [`05-statistics-module.md`](./phase-5-admin-panel/05-statistics-module.md) | Dashboard charts, KPI cards |
| [`06-realtime-notifications.md`](./phase-5-admin-panel/06-realtime-notifications.md) | WebSocket hook, notification bell, sidebar badges |

---

## Phase 6 — Flutter Mobile App

> This is the active mobile plan. Tasks are strict quality gates and must be completed in order.

| File | Summary |
|---|---|
| [`README.md`](./phase-6-mobile-app/README.md) | Ordered Flutter mobile task board |
| [`01-decisions-and-contracts.md`](./phase-6-mobile-app/01-decisions-and-contracts.md) | ADRs, MVP scope, API and data contracts |
| [`02-backend-mobile-readiness.md`](./phase-6-mobile-app/02-backend-mobile-readiness.md) | Bearer auth, OpenAPI, devices and version policy |
| [`03-flutter-foundation.md`](./phase-6-mobile-app/03-flutter-foundation.md) | Flavors, architecture, security and CI foundation |
| [`04-catalog-and-auth.md`](./phase-6-mobile-app/04-catalog-and-auth.md) | Native catalog and session lifecycle |
| [`05-user-features.md`](./phase-6-mobile-app/05-user-features.md) | Favorites, inquiries, profile and account deletion |
| [`06-listing-and-business.md`](./phase-6-mobile-app/06-listing-and-business.md) | Media, listings, Showroom and Importer flows |
| [`07-release-and-operations.md`](./phase-6-mobile-app/07-release-and-operations.md) | Push, observability, stores and rollout |

---

## Related Docs

All architecture documentation lives in `docs/`. Read these before starting each phase:

| Phase | Read Before Starting |
|---|---|
| Phase 1 | `docs/MONOREPO.md` |
| Phase 2 | `docs/DESIGN_SYSTEM.md` |
| Phase 3 | `docs/BACKEND.md`, `docs/REALTIME.md`, `docs/MEDIA.md` |
| Phase 4 | `docs/FRONTEND.md`, `docs/SEO.md`, `docs/I18N.md` |
| Phase 5 | `docs/ADMIN_ARCHITECTURE.md`, `docs/REALTIME.md` |
| Phase 6 | `docs/MOBILE_APP_TODO.md`, `docs/AUTH.md`, `docs/LISTINGS.md`, `docs/MEDIA.md`, `docs/NOTIFICATIONS.md` |
| All | `docs/BEST_PRACTICES.md`, `docs/AWS.md` |
