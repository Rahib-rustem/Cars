# Task: Admin Cars Module

> Ref: `docs/ADMIN_ARCHITECTURE.md` — Module Pattern
> Estimated time: 4–5 hours
> Prerequisite: Admin scaffold + auth complete

---

## Module Structure

```
src/modules/cars/
├── index.ts
├── views/
│   ├── CarsListPage.tsx      ← thin composer (~80 lines)
│   └── CarDetailPage.tsx
├── components/
│   ├── CarsTable.tsx
│   ├── CarsFilters.tsx
│   └── CarModal/
│       ├── CarModal.tsx      ← view/edit modal shell
│       └── sections/
│           ├── BasicInfoSection.tsx
│           ├── SpecsSection.tsx
│           └── MediaSection.tsx
├── hooks/
│   ├── useCarsList.ts
│   ├── useCarsColumns.tsx
│   └── useCarModal.ts
├── models/
│   └── car-form.types.ts
└── mappers/
    └── buildCarSubmitPayload.ts
```

---

## `CarsListPage.tsx`

- [ ] Route: `/cars` (admin)
- [ ] Protected: `requiredPermission="cars.read"`
- [ ] PageHeader: "Car Listings", description, "Add Listing" button (if `can('cars.manage')`)
- [ ] `CarsFilters` component (status, make, model, dealer, date range)
- [ ] `CarsTable` component
- [ ] No logic here — delegates to hooks and components

---

## `useCarsColumns.tsx`

- [ ] Columns:
  - Listing (thumbnail + year/make/model + dealer name)
  - Price (formatted, primary color)
  - Status (Badge with semantic variant)
  - Views (number)
  - Created (formatted date)
  - Actions (View, Edit, Approve, Reject — conditional on status + permission)
- [ ] Action buttons only shown if `can('cars.manage')`
- [ ] Approve + Reject only shown if status === 'PENDING_REVIEW'

---

## `useCarsList.ts`

- [ ] Fetches from `GET /api/admin/cars` with filters + pagination
- [ ] Manages: `filters`, `page`, `pageSize`, `sort`
- [ ] Returns: `cars`, `totalCount`, `isLoading`, `error`, `refetch`

---

## `CarsTable.tsx`

- [ ] Uses shared `DataTable` component from `@cars/ui`
- [ ] Passes columns from `useCarsColumns`
- [ ] Handles: approve action (inline), reject action (opens reason modal)
- [ ] Optimistic update: status badge updates immediately, reverts on API error

---

## `CarDetailPage.tsx`

- [ ] Route: `/cars/:id`
- [ ] Fetches car detail from `GET /api/admin/cars/{id}`
- [ ] Shows all fields, media gallery, inquiry list for this car
- [ ] Approve/Reject buttons (if PENDING_REVIEW)
- [ ] Breadcrumb: Home → Cars → {make} {model}

---

## Moderation Actions

- [ ] `handleApprove(carId)`:
  - Call `PATCH /api/admin/cars/{id}/approve`
  - Success: refetch list, show toast "Listing approved"
- [ ] `handleReject(carId, reason)`:
  - Open `RejectReasonModal` — text input for reason
  - Call `PATCH /api/admin/cars/{id}/reject`
  - Success: refetch, toast "Listing rejected"
- [ ] `RejectReasonModal`: required text area, min 10 chars, Cancel + Reject buttons

---

## Filters (`CarsFilters.tsx`)

- [ ] Status (Select: All / Pending / Active / Sold / Rejected / Archived)
- [ ] Make (text input, debounced)
- [ ] Model (text input, debounced)
- [ ] Dealer (text input — search by dealer name)
- [ ] "Clear Filters" link
- [ ] Filters update URL query params (browser back button works)

---

## Verify

- [ ] Cars list shows all statuses (not just ACTIVE like public)
- [ ] Approve changes status badge instantly
- [ ] Reject requires reason — validation enforced
- [ ] Filters work and update URL
- [ ] User without `cars.manage` sees no action buttons
- [ ] User without `cars.read` redirected from `/cars`
