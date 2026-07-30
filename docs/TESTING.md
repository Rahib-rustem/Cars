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

108 tests. Notable regression / integration suites, roughly in the order they were added:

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
- `tests/admin/vehicle-catalog-crud.spec.ts` — admin bootstrap/login via API, then
  create → edit → delete a make through the real UI.

CI runs these in the `e2e` job (boots the backend on the runner, uploads the Playwright
HTML report as an artifact on failure).

Auth helpers worth knowing before writing new specs:
- Public app: session cookies alone are **not** enough — `AuthContext` only trusts a cached
  `auth_user` localStorage entry (or a UI login). `tests/public/helpers/auth.ts` handles both.
- Admin app: hydrates purely from session cookies; API login is sufficient.
- Buyer routes: use `/elanlar/yarat` — `/dashboard/*` is AuthGuard-gated to DEALER/ADMIN.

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
2. **Redis**: `REDIS_ENABLED=false`; single-instance in-memory fallbacks are fine today,
   but rate-limiting/websocket fan-out need Redis before running multiple backend instances.
3. **`ORDER_LISTINGS_ENABLED=false`**: the by-order listing flow is feature-flagged off;
   its code paths are untested and should get coverage before the flag is ever enabled.
4. **Inquiry (buyer↔seller chat) and favorites**: no automated coverage yet, backend or e2e.
