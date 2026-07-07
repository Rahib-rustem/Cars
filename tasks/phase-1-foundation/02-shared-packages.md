# Task: Shared Packages

> Ref: `docs/MONOREPO.md` — Section 4 (Shared Packages)
> Estimated time: 4–6 hours
> Prerequisite: `01-monorepo-setup.md` complete

---

## Package 1: `@cars/types`

> All TypeScript types that mirror backend DTOs. Single source of truth.

- [ ] `package.json` — name `@cars/types`, type `module`, exports `./dist/index.js`
- [ ] `tsconfig.json` — extends root, outputs to `dist/`
- [ ] `src/enums.ts`:
  - [ ] `FuelType` (GASOLINE, DIESEL, ELECTRIC, HYBRID, PLUG_IN_HYBRID, LPG, CNG)
  - [ ] `Transmission` (MANUAL, AUTOMATIC, CVT, DCT)
  - [ ] `CarCondition` (NEW, USED, CERTIFIED_PRE_OWNED)
  - [ ] `CarStatus` (PENDING_REVIEW, ACTIVE, SOLD, REJECTED, ARCHIVED)
  - [ ] `Role` (BUYER, DEALER, ADMIN)
  - [ ] `MediaType` (IMAGE, VIDEO)
  - [ ] `VideoProcessingStatus` (PENDING, PROCESSING, READY, FAILED)
- [ ] `src/api.ts` — `PageResponse<T>`, `ApiError`, `ApiResponse<T>`
- [ ] `src/car.ts` — `CarResponse`, `CreateCarRequest`, `UpdateCarRequest`, `CarFilters`, `CarSummary`
- [ ] `src/media.ts` — `CarMediaResponse`, `PresignRequest`, `PresignResponse`, `MediaOrderItem`
- [ ] `src/user.ts` — `User`, `RegisterRequest`, `LoginRequest`, `AuthResponse`
- [ ] `src/dealer.ts` — `Dealer`, `DealerResponse`, `DealerProfile`
- [ ] `src/inquiry.ts` — `Inquiry`, `InquiryRequest`, `InquiryResponse`
- [ ] `src/notification.ts` — `Notification`, `NotificationType`, `NotificationCategory`
- [ ] `src/statistics.ts` — `DashboardStats`, `MonthlyData`, `TopListing`
- [ ] `src/index.ts` — re-exports all
- [ ] Build succeeds: `npm run build --workspace=@cars/types`

---

## Package 2: `@cars/api-client`

> Axios factory function shared by both apps.

- [ ] `package.json` — depends on `axios`, `@cars/types`
- [ ] `src/createClient.ts`:
  - [ ] Factory accepts `baseURL`, `getToken()`, `onUnauthorized()`, `timeout`
  - [ ] Request interceptor: attach `Authorization: Bearer <token>`
  - [ ] Response interceptor: call `onUnauthorized()` on 401
- [ ] `src/config.ts` — default timeout (15000ms), default headers
- [ ] `src/index.ts` — exports `createClient`, `ClientConfig`
- [ ] Build succeeds: `npm run build --workspace=@cars/api-client`

---

## Package 3: `@cars/shared`

> Pure utility functions. No React, no browser APIs.

- [ ] `package.json` — zero runtime dependencies
- [ ] `src/cn.ts` — `cn()` using `clsx` + `tailwind-merge`
- [ ] `src/format/formatPrice.ts` — currency formatting, compact option
- [ ] `src/format/formatMileage.ts` — "45,000 km"
- [ ] `src/format/formatDate.ts` — "Jul 4, 2026"
- [ ] `src/format/formatFileSize.ts` — "2.4 MB"
- [ ] `src/format/formatTimeAgo.ts` — "3 hours ago"
- [ ] `src/validation/validateVin.ts` — 17-char VIN check
- [ ] `src/validation/validatePhone.ts`
- [ ] `src/i18n/index.ts` — `Language` type, `getTranslation()`, `t()` function
- [ ] `src/i18n/translations/en.ts` — English strings
- [ ] `src/i18n/translations/az.ts` — Azerbaijani strings
- [ ] `src/i18n/translations/ru.ts` — Russian strings
- [ ] `src/index.ts` — re-exports all
- [ ] Build succeeds: `npm run build --workspace=@cars/shared`

---

## Package 4: `@cars/design-system`

> Design tokens only. No React components here — components are in `@cars/ui`.

- [ ] `package.json` — zero runtime dependencies
- [ ] `src/tokens/colors.ts` — full palette (primary, success, error, warning, info, gray)
- [ ] `src/tokens/spacing.ts` — scale 1–24 + named aliases (xs, sm, md, lg, xl, 2xl, 3xl)
- [ ] `src/tokens/typography.ts` — fontFamily, fontSize, fontWeight, lineHeight, letterSpacing
- [ ] `src/tokens/shadows.ts` — sm, md, lg, xl, card, card-hover, primary, success, error
- [ ] `src/tokens/borderRadius.ts` — none, sm, md, lg, xl, 2xl, full
- [ ] `src/tokens/zIndex.ts` — base, raised, dropdown, sticky, fixed, modalBackdrop, modal, popover, toast
- [ ] `src/tokens/transitions.ts` — duration (fast/normal/slow), easing (default/in/out/spring)
- [ ] `src/index.ts` — exports all token objects
- [ ] Build succeeds: `npm run build --workspace=@cars/design-system`

---

## Package 5: `@cars/ui`

> Shared React components and hooks used by both apps.
> (Full component library lives in each app — this package has cross-app shared primitives only.)

- [ ] `package.json` — peerDependencies: react >=18, react-dom >=18
- [ ] `src/DataTable.tsx` — generic paginated sortable table
- [ ] `src/EmptyState.tsx` — no results with icon, title, description, action
- [ ] `src/ApiErrorBoundary.tsx` — React error boundary for API errors
- [ ] `src/ImageUpload.tsx` — drag-drop image picker with preview
- [ ] `src/ListingCard.tsx` — shared car card used in both public and admin
- [ ] `src/SegmentedControl.tsx` — toggle between 2–4 options
- [ ] `src/hooks/useAsyncData.ts` — generic data loading with loading/error/data state
- [ ] `src/hooks/usePagedQuery.ts` — page + pageSize + sort state
- [ ] `src/hooks/useDebouncedValue.ts` — debounce any value
- [ ] `src/hooks/useFieldErrors.ts` — map API 400 errors to field-level errors
- [ ] `src/hooks/useConfirmModal.ts` — imperative confirm dialog
- [ ] `src/index.ts` — re-exports all
- [ ] Build succeeds: `npm run build --workspace=@cars/ui`

---

## Cross-Package Verification

- [ ] `apps/public` can import `import type { CarResponse } from '@cars/types'`
- [ ] `apps/public` can import `import { formatPrice } from '@cars/shared'`
- [ ] `apps/admin` can import `import { createClient } from '@cars/api-client'`
- [ ] TypeScript resolves types from `packages/*/dist/*.d.ts` correctly
- [ ] `turbo run build` builds packages in correct dependency order
