# Testing — How to Run & What's Covered

> All automated test layers for the Cars Sale Platform: backend (JUnit),
> frontend unit (Vitest + Testing Library), and end-to-end (Playwright).

---

## 1. Backend tests (JUnit / Mockito / @SpringBootTest)

```bash
# Requires a running Postgres matching DB_* env (defaults: localhost:5432/carsdb).
# Several suites use @SpringBootTest and boot the full context (Flyway + JPA).
mvn -f backend/pom.xml test
```

126 tests. Notable regression / integration suites, roughly in the order they were added:

| Test | Guards against |
|---|---|
| `VehicleCatalogBackfillRunnerTest` | Model losing its model-group when it appears in both `modelGroups[]` and the flat `models[]` (the "Hyundai has no models / BMW has no generations" bug) |
| `VehicleGenerationRepositoryTest` | Generation `legacy_source_id` reuse across models — identity is the composite `(model_id, legacy_source_id)` |
| `SeoServiceTest` | Footer popular-makes ordered by listing count instead of curated catalog rank; `LADA` vs `LADA (VAZ)` fuzzy-match |
| `CarServiceMediaTest` | Re-saving a listing re-watermarking its unchanged photos (watermark idempotency) |
| `AuthFlowIntegrationTest` | OTP send/verify round trip (V54 column-width regression), used-code replay, per-phone rate limit, password login, refresh-token rotation + reuse-detection, admin bootstrap gate closing after the first admin — also caught and fixed a real bug: the OTP wrong-attempt counter was never persisted, since the same-tx increment rolled back with the unauthorized throw |
| `CarServiceIntegrationTest` | Listing create→approve→edit (resets to pending)→sold/delete, ownership checks, near-duplicate/VIN guard, NEW-condition vs damage-flag conflict |
| `MediaServiceValidationTest` | Presign type/size limits; confirmUpload trust boundary — foreign-host URLs, path traversal, cross-user folder access, content-sniffed fake images, min-dimension gate |
| `ListingModerationPipelineTest` | Hard rules reject before any AI call; AI reject/approve/review applied correctly; only TRUSTED + high-confidence APPROVE auto-publishes; both AI providers down never auto-decides |
| `CarSpecificationTest` | Filter predicates composing with AND (not OR); ACTIVE-only default visibility; SOLD never leaking through |
| `AdminModerationServiceTest` | The manual admin approve/reject/archive/delete queue — status transitions, rejection reason persistence/clearing, `ai_moderation_events` audit row (stage=ADMIN) |
| `InquiryServiceTest` | Thread creation vs reuse on a second message, seller-reply read/unread flip, cross-role authorization (only the buyer or the listing's seller may read/post), seller can't message their own listing |
| `AccountServiceTest` | `GET /api/account/summary` for a plain user with no blocking listings/applications/reviews — the common case, not an edge case — used to 500 (`EnumSet.copyOf()` on an empty collection) |
| `LegacyErrorMapperTest` | Forces the class to load and exercises its regex — a malformed pattern there previously broke class init permanently for the JVM's lifetime, turning every `IllegalArgumentException` anywhere in the app into a raw 500 |
| `RedisNotificationRelayTest` | WebSocket notification delivered via Redis pub/sub reaches a session that only exists on a *different* simulated backend instance — the cross-instance fan-out `NotificationRelay` exists to fix |

CI runs these in the `backend` job against a `postgres:16-alpine` service container.

## 2. Frontend unit tests (Vitest + Testing Library)

```bash
npm run test                      # all workspaces via turbo
npm run test --workspace=@cars/public   # one app
npx vitest --config apps/public/vitest.config.ts   # watch mode
```

- Config: `apps/{public,admin}/vitest.config.ts` (jsdom, globals, jest-dom matchers).
- Coverage so far: `FilterSuggestInput` (make-logo resolution, clear button, scoped model
  suggestions, controlled-value pick flow) in public; `PermissionGate` (super-admin bypass,
  exact/array permission matching, logged-out denial) in admin — which also caught a real
  bug: `selectPermissions` returned a fresh `[]` on every call when no user was set,
  breaking Redux selector memoization.

CI runs these in the `frontend-tests` job.

## 3. End-to-end tests (Playwright, `apps/e2e`)

```bash
npm run test:e2e        # from repo root; starts public+admin dev servers itself
```

Requirements:
- A running backend on `:8080` with these env flags (CI sets them; locally export them
  before `npm run dev`): `OTP_EXPOSE_CODE=true` (echoes the OTP code in the API response
  instead of sending SMS — dev-only, hard-disabled on the prod profile),
  `AI_MODERATION_ENABLED=false`, `EMAIL_ENABLED=false`, `REDIS_ENABLED=false`.
- **A fresh/disposable database.** The admin spec bootstraps the first superadmin via
  `/api/auth/admin/register` (fixed e2e credentials, falls back to login on re-runs).
  Do not point it at a database whose data you care about.
- `npx playwright install chromium` once, from `apps/e2e`.
- Override targets with `E2E_PUBLIC_URL` / `E2E_ADMIN_URL` to reuse already-running servers.

Specs:
- `tests/public/search-filter.spec.ts` — make suggest dropdown, SEO hub URL, filter panel.
- `tests/public/create-listing.spec.ts` — full buyer happy path: API OTP login → picker
  cascade (make→model→year→body→generation→fuel→drivetrain→transmission→color→market) →
  price/mileage/city → 3-photo presigned upload → contact → publish → result modal.
- `tests/public/edit-listing.spec.ts` — owner edits their own listing (price change);
  confirms the edit resets status to PENDING_REVIEW rather than silently staying live.
- `tests/public/delete-listing.spec.ts` — owner deletes their own listing from `/account`;
  found and fixed a real bug (see below).
- `tests/public/favorites.spec.ts` — anonymous visitor favorites a listing, persists in
  localStorage across a reload (no login required — `FavoritesContext`'s "local" mode).
- `tests/public/inquiry.spec.ts` — authenticated buyer sends a message to the seller from
  the listing detail page and sees it appear in the thread.
- `tests/admin/vehicle-catalog-crud.spec.ts` — admin bootstrap/login via API, then
  create → edit → delete a make through the real UI.

`tests/public/helpers/fixtures.ts`'s `createActiveListing()` backs the favorites/inquiry
specs: bootstraps/logs in an admin over the API, uploads 3 real photos through the actual
presign→PUT→confirm flow, and creates the car via `POST /api/admin/cars` (admin-created
listings skip the moderation queue and go straight to ACTIVE — no dependency on the buyer
create-listing flow or AI moderation). `tests/public/helpers/createListingFlow.ts` holds the
shared picker-cascade driver (`fillAndPublishListing`) reused by create/edit/delete specs, plus
`getMyLatestListingId()` (buyers list their own listings via `/api/account/listings` —
`/api/dashboard/listings` is DEALER-only, a real gap: buyers have no delete UI under
`/dashboard`, only under `/account`, via a completely separate component/endpoint pair).

**Real bug found via delete-listing.spec.ts**: `BuyerAccountView` and `MyListingsView`'s list
reload had no request-cancellation guard. Under React's dev-mode double-effect invocation (or
any two overlapping reloads — e.g. a fast delete-then-reload), an earlier, now-stale request
could resolve *after* a newer one and silently overwrite fresh state with stale data — the
deleted listing would reappear. Fixed both with a generation-counter guard (same pattern
already used in `AuthContext.tsx`'s `bootGen`): only the most recently *initiated* load is
allowed to commit its result. This is a real defensive-programming gap, not e2e-only — it can
happen in production too (any two closely-timed reloads racing), just harder to trigger without
`next dev`'s double-invoke amplifying the window.

CI runs these in the `e2e` job (boots the backend on the runner, uploads the Playwright
HTML report as an artifact on failure).

**Known flakiness source (not a bug)**: `delete-listing.spec.ts` occasionally needs longer
than default timeouts when running very late in a long full-suite run on a loaded machine —
traced at the network level to `next dev` cold-compiling the `/account` route on first visit,
not a logic race (confirmed: the reload resolves in ~50ms once compiled). Given a 15s timeout.
CI's runner isn't fighting a dozen other local dev processes for CPU, so this is unlikely to
reproduce there, but if it ever does, that's the explanation to reach for first.

Auth helpers worth knowing before writing new specs:
- Public app: session cookies alone are **not** enough — `AuthContext` only trusts a cached
  `auth_user` localStorage entry (or a UI login). `tests/public/helpers/auth.ts` handles both.
- Admin app: hydrates purely from session cookies; API login is sufficient.
- Buyer routes: use `/elanlar/yarat` — `/dashboard/*` is AuthGuard-gated to DEALER/ADMIN.
- **CSRF**: fetch a fresh token from `GET /api/auth/csrf` immediately before *every* mutating
  call, not once and reused. Spring Security's BREACH-protection XOR-masks a new token
  representation on each `/csrf` response, and a token captured earlier — especially one
  spanning a session change like `/otp/verify` or `/admin/register` — intermittently fails
  validation on a later call. Both `helpers/auth.ts` and `helpers/fixtures.ts` do this via a
  small `csrfHeaders(page)` helper; copy that pattern rather than hoisting one token.
- Server-rendered pages (e.g. the car detail page) fetch data via `serverApiGet`, which reads
  `NEXT_PUBLIC_API_URL` — a *separate* env var from the client-side `/api` rewrite
  (`API_PROXY_TARGET`). When pointing the public dev server at a non-default backend port,
  set both, or SSR pages will silently 404 while client-fetched pages work fine.

---

## Lint

```bash
npm run lint   # turbo, both apps
```

Flat configs: `apps/public/eslint.config.mjs` (Next's `core-web-vitals`/`typescript` configs
bridged via `@eslint/eslintrc`'s `FlatCompat`, since `eslint-config-next` doesn't ship a
native flat export yet) and `apps/admin/eslint.config.js` (`typescript-eslint` recommended +
`eslint-plugin-react-hooks` — pinned to `5.2.0`, not the `7.x` "React Compiler" line, which
assumes React 19 semantics this React-18 codebase doesn't follow and flags the app's
deliberate always-latest-ref pattern as errors). Both configs set
`@typescript-eslint/no-unused-vars` to ignore `_`-prefixed names, matching the codebase's
existing destructure-and-discard convention (`const { x: _x, ...rest } = props`). CI runs
this in the `lint` job. Remaining output is a handful of `react-hooks/exhaustive-deps`
warnings (non-blocking) — each is a hook that intentionally narrows its dependency array to
avoid re-triggering on every parent-object change; left as warnings, not silenced.

## Known follow-ups (documented, deliberately not silently "fixed")

1. **Email/SES**: `EMAIL_ENABLED=false` everywhere; prod SES configuration
   (verified sender/domain, region) has never been exercised end-to-end.
2. **Redis**: `REDIS_ENABLED=false` locally, `true` by default on the prod profile.
   Rate limiting (`RateLimitStore`) and WebSocket notification delivery
   (`NotificationRelay`) both have a Redis-backed implementation that fans out across
   instances, gated behind the same flag — no further work needed before scaling the
   backend past one instance, just turn it on and point it at a real Redis (e.g.
   ElastiCache). `RedisNotificationRelayTest` proves the WS fan-out against a real Redis:
   a notification published from one simulated instance reaches a session only open on
   another.
3. **`ORDER_LISTINGS_ENABLED=false`**: the by-order listing flow is feature-flagged off;
   its code paths are untested and should get coverage before the flag is ever enabled.
4. **Real AI provider integration** (Gemini/OpenAI actual API calls): `ListingModerationPipelineTest`
   mocks the AI clients — this tests our handling of their responses, not the providers
   themselves. No test exercises a real API call (would need live keys and costs money).
5. **Dealer-specific flows**: business application review/approval, dealer verification,
   salon setup, brand authorizations — no automated coverage yet.
