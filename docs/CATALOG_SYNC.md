# Web ↔ mobile catalog sync

## Single source of truth

Filter params, listing-card DTO fields, and product-flag defaults live in
`packages/shared/src/catalog/listings-api-contract.json`. CI audits enforce parity:

| Layer | Test |
|-------|------|
| Backend | `backend/src/test/java/com/cars/catalog/CatalogApiParityTest.java` |
| Shared TS | `packages/shared/src/catalog/listingsApiParity.test.ts` |
| Mobile | `apps/mobile/test/catalog/listings_api_parity_test.dart` |

Run locally:

```bash
cd backend && mvn test -Dtest=CatalogApiParityTest
npm test --workspace=@cars/shared -- --run src/catalog/listingsApiParity.test.ts
cd apps/mobile && flutter test test/catalog/listings_api_parity_test.dart
```

## Runtime product flags

Mobile reads backend truth from `GET /api/mobile/v1/catalog/config` and gates
Sifarişlə / Salon UX with `CatalogConfig.effective*`. Compile-time flags in
`apps/mobile/lib/src/core/product/product_flags.dart` must still match the
contract (parity test).

Web uses compile-time flags in `packages/shared/src/product/flags.ts` plus the
same backend filter when `ORDER_LISTINGS_ENABLED` is off.

## Cache behaviour (expected drift window)

| Surface | Catalog list/detail fetch |
|---------|---------------------------|
| **Public web** | Next.js ISR — listing pages and catalog grids can be stale for the revalidate window (see route `revalidate` in `apps/public`). |
| **Mobile** | Always hits the live mobile API (`/api/mobile/v1/catalog/*`) on pull-to-refresh and pagination. |

This is intentional: mobile buyers see fresh inventory; web trades freshness for
SEO/TTFB. Both sides read the same Postgres data and `CarService` rules — drift
is time-based cache on web only, not separate catalogs.

When debugging “web shows X, mobile shows Y”:

1. Confirm the same API host / profile (local vs prod).
2. Check `ORDER_LISTINGS_ENABLED` vs compile-time order-listing flags.
3. On web, hard-refresh or wait for ISR revalidation before comparing to mobile.
