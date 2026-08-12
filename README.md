# Avtoline — Project Overview

> Azerbaijan car marketplace (**avtoline.az**) — Spring Boot, Next.js, PostgreSQL, and AWS.

Production hosts: `avtoline.az` (public), `avtoline.az/api` (API), `admin.avtoline.az` (admin). See [`docs/DOMAINS.md`](./docs/DOMAINS.md).

---

## Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Backend** | Spring Boot 3.5 (Java 21) | REST API, business logic, auth |
| **Frontend Web** | Next.js 15 (TypeScript) | SSR web app, SEO, UI |
| **Mobile** | Flutter + Dart (planned) | Native iOS/Android app; see `docs/MOBILE_APP_TODO.md` |
| **Database** | PostgreSQL 16 (AWS RDS) | Relational data |
| **File Storage** | AWS S3 + CloudFront | Images and videos |
| **Auth** | JWT (Spring Security) | Stateless authentication |
| **Deployment** | AWS EC2 + Elastic Beanstalk | Backend hosting |
| **Frontend Deploy** | Vercel or AWS Amplify | Frontend hosting |
| **DB Migrations** | Flyway | Version-controlled schema |
| **API Docs** | SpringDoc (Swagger UI) | API documentation |

---

## Documentation Index

| File | Description |
|---|---|
| [`docs/DOMAINS.md`](./docs/DOMAINS.md) | Production domains (`avtoline.az`) vs localhost |
| [`docs/AWS.md`](./docs/AWS.md) | AWS account setup, services, cost management |
| [`docs/BACKEND.md`](./docs/BACKEND.md) | Spring Boot architecture, tasks, best practices |
| [`docs/FRONTEND.md`](./docs/FRONTEND.md) | Next.js architecture, pages, components, tasks |
| [`docs/BEST_PRACTICES.md`](./docs/BEST_PRACTICES.md) | Coding standards, conventions, security & performance checklists |
| [`docs/MONOREPO.md`](./docs/MONOREPO.md) | Turborepo monorepo structure, shared packages, build pipeline |
| [`docs/DESIGN_SYSTEM.md`](./docs/DESIGN_SYSTEM.md) | Design tokens, full component library, variants, accessibility |
| [`docs/ADMIN_ARCHITECTURE.md`](./docs/ADMIN_ARCHITECTURE.md) | Admin panel module pattern, permissions, routing, API layer |
| [`docs/REALTIME.md`](./docs/REALTIME.md) | WebSocket notifications, connection management, message protocol |
| [`docs/MEDIA.md`](./docs/MEDIA.md) | Image pre-signed URL upload, TUS video upload, HLS streaming |
| [`docs/SEO.md`](./docs/SEO.md) | SEO strategy, JSON-LD structured data, slug system, Core Web Vitals |
| [`docs/I18N.md`](./docs/I18N.md) | Internationalization — English, Azerbaijani, Russian support |
| [`docs/AI.md`](./docs/AI.md) | AI features, cost map, fallback chains, admin control panel, budget rules |
| [`docs/AUTH.md`](./docs/AUTH.md) | Auth flows — buyer phone OTP, dealer email/password, admin, JWT, security |
| [`docs/MOBILE_APP_TODO.md`](./docs/MOBILE_APP_TODO.md) | Flutter mobile architecture, quality gates, and phased execution plan |
| [`docs/MOBILE_API_CONTRACT.md`](./docs/MOBILE_API_CONTRACT.md) | Native API baseline, auth gaps, and contract-test matrix |
| [`docs/DEALERS.md`](./docs/DEALERS.md) | Dealer tiers, verification flow, profile pages, dashboard, admin management |
| [`docs/LIMITS.md`](./docs/LIMITS.md) | Free tier limits, enforcement rules, admin overrides, future paid tiers |

---

## Task Board

All actionable build tasks are in `tasks/`. Start here when writing code.

| Folder | Phase | Summary |
|---|---|---|
| [`tasks/phase-1-foundation/`](./tasks/phase-1-foundation/) | Phase 1 | Monorepo setup, shared packages |
| [`tasks/phase-2-design-system/`](./tasks/phase-2-design-system/) | Phase 2 | Tokens, custom icons, 30+ components |
| [`tasks/phase-3-backend/`](./tasks/phase-3-backend/) | Phase 3 | Admin endpoints, WebSocket, media API, statistics |
| [`tasks/phase-4-public-app/`](./tasks/phase-4-public-app/) | Phase 4 | Next.js public app — scaffold, SEO, listings, dealers, dashboard |
| [`tasks/phase-5-admin-panel/`](./tasks/phase-5-admin-panel/) | Phase 5 | React admin — scaffold, permissions, all modules |

See [`tasks/README.md`](./tasks/README.md) for the full overview and dependency order.

---

## Project Structure

```
cars/
├── apps/
│   ├── public/               ← Next.js 15 public marketplace
│   ├── admin/                ← Vite + React admin panel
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

> The feature lists below describe product scope and roadmap. For current implementation
> status and dependency order, use [`tasks/README.md`](./tasks/README.md) and the automated
> test suites as the source of truth.

---

## User Roles

| Role | Permissions |
|---|---|
| **BUYER** | Browse, search, save favorites, send inquiries |
| **DEALER** | All BUYER permissions + create/edit/delete own listings, manage inquiries |
| **ADMIN** | Full access — approve/reject listings, manage all users and content |

---

## Core Features

### Phase 1 — MVP
- [ ] User registration & login (Buyer / Dealer)
- [ ] Dealer profile creation
- [ ] Car listing CRUD (create, read, update, delete)
- [ ] Image & video upload to AWS S3
- [ ] Browse & search listings (make, model, year, price, location)
- [ ] Car detail page
- [ ] Send inquiry to dealer
- [ ] Admin listing approval flow
- [ ] Responsive web design (mobile-friendly)

### Phase 2 — Growth
- [ ] Save / favorite listings
- [ ] Email notifications (SendGrid or AWS SES)
- [ ] Dealer public profile page with ratings
- [ ] Advanced location-based search
- [ ] Compare cars side by side
- [ ] Recently viewed cars
- [ ] SEO optimization (sitemap, structured data)
- [ ] PWA support (installable on mobile)

### Phase 3 — Monetization
- [ ] Featured / promoted listings (paid)
- [ ] Dealer subscription plans (Stripe integration)
- [ ] VIN check integration
- [ ] Price history & market value
- [ ] Analytics dashboard for dealers

---

## Development Order (Recommended)

```
Week 1-2  → AWS setup + backend project scaffold + database schema
Week 3-4  → Auth (register/login) + Car listing API + S3 upload
Week 5-6  → Search & filters + Dealer API + Inquiry API
Week 7-8  → Frontend scaffold + Auth pages + Home page
Week 9-10 → Listings page + Car detail page + Search
Week 11-12 → Dealer dashboard + Buyer dashboard + Admin panel
Week 13-14 → Testing + bug fixes + deployment to AWS
Week 15+  → Phase 2 features
```

---

## Environment Variables

### Backend (.env or AWS Secrets Manager)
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

### Frontend (.env.local)
```
NEXT_PUBLIC_API_URL=http://localhost:8080
NEXT_PUBLIC_CDN_URL=http://localhost:4566
NEXTAUTH_SECRET=
NEXTAUTH_URL=http://localhost:3000
```
