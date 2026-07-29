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

64 tests. Notable regression suites added alongside real bugs they pin down:

| Test | Guards against |
|---|---|
| `VehicleCatalogBackfillRunnerTest` | Model losing its model-group when it appears in both `modelGroups[]` and the flat `models[]` (the "Hyundai has no models / BMW has no generations" bug) |
| `VehicleGenerationRepositoryTest` | Generation `legacy_source_id` reuse across models — identity is the composite `(model_id, legacy_source_id)` |
| `SeoServiceTest` | Footer popular-makes ordered by listing count instead of curated catalog rank; `LADA` vs `LADA (VAZ)` fuzzy-match |
| `CarServiceMediaTest` | Re-saving a listing re-watermarking its unchanged photos (watermark idempotency) |

CI runs these in the `backend` job against a `postgres:16-alpine` service container.

## 2. Frontend unit tests (Vitest + Testing Library)

```bash
npm run test                      # all workspaces via turbo
npm run test --workspace=@cars/public   # one app
npx vitest --config apps/public/vitest.config.ts   # watch mode
```

- Config: `apps/{public,admin}/vitest.config.ts` (jsdom, globals, jest-dom matchers).
- `apps/admin` currently has no component tests — its config sets `passWithNoTests: true`
  so the pipeline stays green until the first test lands. Remove that flag when one does.
- Coverage so far: `FilterSuggestInput` (make-logo resolution, clear button, scoped model
  suggestions, controlled-value pick flow).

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

## Known follow-ups (documented, deliberately not silently "fixed")

1. **`npm run lint` is broken in both apps** (pre-dates the testing work):
   `apps/admin` has no `eslint.config.js` (ESLint 9 flat-config required);
   `apps/public` uses deprecated `next lint`, which now stops on an interactive prompt.
   Fix = add flat configs and migrate public to the ESLint CLI. Until then there is no
   `lint` job in CI.
2. **Email/SES**: `EMAIL_ENABLED=false` everywhere; prod SES configuration
   (verified sender/domain, region) has never been exercised end-to-end.
3. **Redis**: `REDIS_ENABLED=false`; single-instance in-memory fallbacks are fine today,
   but rate-limiting/websocket fan-out need Redis before running multiple backend instances.
4. **`ORDER_LISTINGS_ENABLED=false`**: the by-order listing flow is feature-flagged off;
   its code paths are untested and should get coverage before the flag is ever enabled.
5. **Admin component tests**: none yet (see `passWithNoTests` note above).
6. **OTP regression coverage**: the V54 bug (hash-at-rest broke the VARCHAR(6) `otp_codes.code`
   column, breaking all OTP logins) is currently only covered indirectly by the create-listing
   e2e spec; a fast backend integration test for `/auth/otp/send` + `verify` would catch this
   class of bug without needing the e2e stack.
