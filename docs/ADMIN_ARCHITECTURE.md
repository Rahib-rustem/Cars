# Admin Panel Architecture Guide

> Module-based architecture for the Cars Sale Platform admin panel.
> Covers the module pattern, permission system, routing, state management, and API layer.

---

## Table of Contents

1. [Overview](#1-overview)
2. [Tech Stack](#2-tech-stack)
3. [Application Structure](#3-application-structure)
4. [Module Pattern](#4-module-pattern)
5. [Module Anatomy — Complete Example](#5-module-anatomy--complete-example)
6. [Pages Layer](#6-pages-layer)
7. [Routing](#7-routing)
8. [Permission System](#8-permission-system)
9. [API Layer](#9-api-layer)
10. [State Management](#10-state-management)
11. [Shared Components](#11-shared-components)
12. [Shared Hooks](#12-shared-hooks)
13. [Context Providers](#13-context-providers)
14. [Error Handling](#14-error-handling)
15. [TODO Tasks](#15-todo-tasks)

---

## 1. Overview

The admin panel is a **React 18 SPA** built with Vite. It is NOT server-rendered — there is no SEO requirement for the admin. This makes Vite + React Router the right choice over Next.js here.

### Core Design Decisions

| Decision | Choice | Reason |
|---|---|---|
| Framework | React 18 + Vite | No SSR needed, fast builds, instant HMR |
| Routing | React Router v6 | Industry standard SPA routing |
| State | Redux Toolkit | Complex cross-module state (auth, notifications, pending counts) |
| API | Axios + custom hooks | Consistent, no extra library needed |
| Styling | Tailwind CSS | Same as public app — consistent tokens |
| Real-time | WebSocket (native) | Notifications without Socket.io overhead |
| Charts | Recharts | Simple, composable, TypeScript-native |
| Bundler | Vite | 10x faster than Webpack for development |

---

## 2. Tech Stack

```
Framework:   React 18
Language:    TypeScript 5
Bundler:     Vite 5
Routing:     React Router v6
State:       Redux Toolkit 2 + React Redux
API:         Axios (via @cars/api-client)
Styling:     Tailwind CSS 3
Charts:      Recharts
Real-time:   WebSocket (see REALTIME.md)
i18n:        Custom I18nContext
Testing:     Vitest + React Testing Library
```

### Port
- Dev: `9000`
- Preview: `9001`

---

## 3. Application Structure

```
apps/admin/src/
│
├── main.tsx                    ← Entry point (React DOM render)
├── App.tsx                     ← Root component (routes + layout)
│
├── modules/                    ← Feature modules (primary code location)
│   ├── cars/
│   ├── dealers/
│   ├── users/
│   ├── moderation/
│   ├── inquiries/
│   ├── media/
│   └── ...
│
├── pages/                      ← Thin route wrappers (one file per route)
│   ├── Home.tsx
│   ├── Cars.tsx
│   ├── CarDetail.tsx
│   ├── Dealers.tsx
│   ├── Users.tsx
│   ├── ModerationQueue.tsx
│   └── ...
│
├── shared/
│   ├── components/             ← Shared UI components used across modules
│   │   ├── Button.tsx
│   │   ├── DataTable.tsx
│   │   ├── Modal.tsx
│   │   ├── Sidebar.tsx
│   │   ├── PageHeader.tsx
│   │   ├── ProtectedRoute.tsx
│   │   ├── icons/
│   │   └── index.ts
│   ├── hooks/                  ← Shared custom hooks
│   │   ├── usePagedQuery.ts
│   │   ├── useDebouncedValue.ts
│   │   ├── useConfirmModal.ts
│   │   ├── useFieldErrors.ts
│   │   └── index.ts
│   ├── contexts/               ← React contexts
│   │   ├── AuthContext.tsx
│   │   ├── ToastContext.tsx
│   │   └── I18nContext.tsx
│   └── utils/
│       ├── authToken.ts
│       ├── apiError.ts
│       ├── date.ts
│       ├── permissions.ts
│       └── export.ts
│
├── api/                        ← API function modules (one per resource)
│   ├── baseApi.ts              ← Axios client instance
│   ├── carsApi.ts
│   ├── dealersApi.ts
│   ├── usersApi.ts
│   ├── authApi.ts
│   ├── moderationApi.ts
│   ├── statisticsApi.ts
│   └── index.ts
│
├── store/
│   ├── index.ts                ← Redux store configuration
│   ├── hooks.ts                ← Typed useAppDispatch / useAppSelector
│   └── slices/
│       ├── authSlice.ts
│       ├── notificationsSlice.ts
│       └── index.ts
│
└── design-system/
    └── tokens.ts               ← Admin design tokens
```

### Key Rule: Where Code Lives

```
Feature-specific code  → modules/{feature}/
Cross-feature code     → shared/
Route entry points     → pages/
HTTP calls             → api/
Global state           → store/
```

---

## 4. Module Pattern

Each feature is a **self-contained module** with a clear internal structure. The module owns all code for that feature — its views, components, hooks, types, data mappers, and business methods.

### Why Modules?

Without modules, projects organizes code by type:
```
components/CarCard.tsx, DealerCard.tsx, UserCard.tsx
hooks/useCars.ts, useDealers.ts, useUsers.ts
```

This forces you to jump between folders when working on a feature. With modules, everything about "Cars" is in one place:

```
modules/cars/
  ← everything about cars is here
```

### Module Structure

```
modules/{feature}/
│
├── index.ts                    ← Public exports from the module
│
├── views/                      ← Page-level components (thin composers)
│   └── {Feature}ListPage.tsx
│   └── {Feature}DetailPage.tsx
│
├── components/                 ← Feature-specific UI components
│   ├── {Feature}Table.tsx
│   ├── {Feature}Card.tsx
│   ├── {Feature}Modal/
│   │   ├── {Feature}Modal.tsx  ← Modal shell (layout, footer only)
│   │   └── sections/           ← One file per accordion/tab section
│   └── index.ts
│
├── hooks/                      ← Feature-specific custom hooks
│   ├── use{Feature}List.ts     ← Data fetching + pagination
│   ├── use{Feature}Columns.tsx ← Table column definitions
│   └── use{Feature}Form.ts     ← Form state + submission
│
├── models/                     ← TypeScript types specific to this module
│   ├── {feature}-form.types.ts ← Form state shape (may differ from API DTO)
│   └── index.ts
│
├── mappers/                    ← Data transformation functions
│   └── build{Feature}SubmitPayload.ts  ← Form state → API request body
│
└── methods/                    ← Pure business logic functions
    └── has{Feature}Content.ts  ← Validation, calculations, predicates
```

### Module Size Limits

| File | Max lines | Reason |
|---|---|---|
| Views | ~100 lines | Views only compose — no logic |
| Modal shell | ~150 lines | Layout + footer only |
| Section components | ~200 lines | One accordion/tab panel |
| Hooks | ~150 lines | Single responsibility |
| Mappers | ~100 lines | One transformation |

If a file grows beyond these limits — split it.

---

## 5. Module Anatomy — Complete Example

Here is the complete Cars module for the admin panel. This is the reference pattern for all other modules.

### `modules/cars/index.ts` — Public Exports

```typescript
// Only export what pages/ needs. Hide internal implementation.
export { CarsListPage } from './views/CarsListPage'
export { CarDetailPage } from './views/CarDetailPage'
```

### `modules/cars/views/CarsListPage.tsx` — Thin Composer

```tsx
import { useI18n } from '@/shared/contexts'
import { PageHeader } from '@/shared/components'
import { CarsTable } from '../components/CarsTable'
import { CarsFilters } from '../components/CarsFilters'
import { useCarsList } from '../hooks/useCarsList'

/**
 * Composes the cars list page.
 * No business logic here — delegates to hooks and components.
 * Target: ~80 lines.
 */
export function CarsListPage() {
  const { t } = useI18n()
  const {
    cars,
    isLoading,
    filters,
    setFilters,
    page,
    setPage,
    totalCount,
  } = useCarsList()

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('cars.title')}
        description={t('cars.description')}
      />

      <CarsFilters filters={filters} onChange={setFilters} />

      <CarsTable
        cars={cars}
        isLoading={isLoading}
        totalCount={totalCount}
        page={page}
        onPageChange={setPage}
      />
    </div>
  )
}
```

### `modules/cars/hooks/useCarsList.ts` — Data Hook

```typescript
import { useState, useEffect } from 'react'
import { carsApi } from '@/api'
import { usePagedQuery } from '@/shared/hooks'
import type { CarFilters } from '@cars/types'

export function useCarsList() {
  const [filters, setFilters] = useState<CarFilters>({})
  const { page, setPage, pageSize } = usePagedQuery()

  const {
    data: cars,
    isLoading,
    error,
    refetch,
  } = useAsyncData(
    () => carsApi.getAll({ ...filters, page, size: pageSize }),
    [filters, page]
  )

  return {
    cars: cars?.content ?? [],
    totalCount: cars?.totalElements ?? 0,
    isLoading,
    error,
    filters,
    setFilters,
    page,
    setPage,
    refetch,
  }
}
```

### `modules/cars/hooks/useCarsColumns.tsx` — Table Columns

```tsx
import { Badge, Button } from '@/shared/components'
import { formatPrice } from '@cars/shared'
import { CarStatus } from '@cars/types'
import type { ColumnDef } from '@/shared/components/DataTable'
import type { CarResponse } from '@cars/types'

const statusVariant: Record<CarStatus, string> = {
  PENDING_REVIEW: 'warning',
  ACTIVE: 'success',
  SOLD: 'info',
  REJECTED: 'error',
  ARCHIVED: 'default',
}

export function useCarsColumns(options: {
  onApprove: (car: CarResponse) => void
  onReject: (car: CarResponse) => void
  onView: (car: CarResponse) => void
}): ColumnDef<CarResponse>[] {
  const { t } = useI18n()

  return [
    {
      key: 'listing',
      header: t('cars.columns.listing'),
      render: (car) => (
        <div className="flex items-center gap-3">
          {car.primaryImageUrl && (
            <img
              src={car.primaryImageUrl}
              alt=""
              className="w-12 h-10 object-cover rounded"
            />
          )}
          <div>
            <div className="font-medium">{car.year} {car.make} {car.model}</div>
            <div className="text-sm text-gray-500">{car.dealerName}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'price',
      header: t('cars.columns.price'),
      sortable: true,
      render: (car) => (
        <span className="font-semibold text-primary-600">
          {formatPrice(car.price)}
        </span>
      ),
    },
    {
      key: 'status',
      header: t('cars.columns.status'),
      render: (car) => (
        <Badge variant={statusVariant[car.status]}>
          {t(`carStatus.${car.status}`)}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: '',
      render: (car) => (
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost" onClick={() => options.onView(car)}>
            {t('common.view')}
          </Button>
          {car.status === 'PENDING_REVIEW' && (
            <>
              <Button size="sm" variant="success" onClick={() => options.onApprove(car)}>
                {t('common.approve')}
              </Button>
              <Button size="sm" variant="danger" onClick={() => options.onReject(car)}>
                {t('common.reject')}
              </Button>
            </>
          )}
        </div>
      ),
    },
  ]
}
```

### `modules/cars/models/car-form.types.ts` — Form Types

```typescript
/**
 * Car form state type.
 * May differ from CarResponse — form fields use strings for number inputs,
 * and may have extra UI-only state (like "is uploading").
 */
export interface CarFormState {
  make: string
  model: string
  year: string          // string in form, number in API
  price: string
  mileage: string
  color: string
  fuelType: string
  transmission: string
  condition: string
  bodyType: string
  engineSize: string
  horsepower: string
  doors: string
  seats: string
  description: string
  vin: string
  location: string
  country: string
}

export const carFormDefaults: CarFormState = {
  make: '',
  model: '',
  year: '',
  price: '',
  mileage: '',
  color: '',
  fuelType: '',
  transmission: '',
  condition: '',
  bodyType: '',
  engineSize: '',
  horsepower: '',
  doors: '',
  seats: '',
  description: '',
  vin: '',
  location: '',
  country: '',
}
```

### `modules/cars/mappers/buildCarSubmitPayload.ts` — Data Mapper

```typescript
import type { CarFormState } from '../models/car-form.types'
import type { CreateCarRequest } from '@cars/types'

/**
 * Transforms the form state into the API request body.
 * Handles type coercions (string → number) and optional field filtering.
 */
export function buildCarSubmitPayload(form: CarFormState): CreateCarRequest {
  return {
    make: form.make.trim(),
    model: form.model.trim(),
    year: parseInt(form.year, 10),
    price: parseFloat(form.price),
    mileage: parseInt(form.mileage, 10),
    color: form.color.trim(),
    fuelType: form.fuelType as any,
    transmission: form.transmission as any,
    condition: form.condition as any,
    bodyType: form.bodyType || undefined,
    engineSize: form.engineSize ? parseInt(form.engineSize, 10) : undefined,
    horsepower: form.horsepower ? parseInt(form.horsepower, 10) : undefined,
    doors: form.doors ? parseInt(form.doors, 10) : undefined,
    seats: form.seats ? parseInt(form.seats, 10) : undefined,
    description: form.description || undefined,
    vin: form.vin || undefined,
    location: form.location || undefined,
    country: form.country || undefined,
  }
}
```

---

## 6. Pages Layer

Pages are intentionally thin. They exist only to:
1. Map route paths to module views
2. Apply route-level protection

```typescript
// pages/Cars.tsx
import { CarsListPage } from '@/modules/cars'

export function Cars() {
  return <CarsListPage />
}

// pages/CarDetail.tsx
import { CarDetailPage } from '@/modules/cars'
import { useParams } from 'react-router-dom'

export function CarDetail() {
  const { id } = useParams<{ id: string }>()
  return <CarDetailPage id={Number(id)} />
}
```

**Rule:** Pages never contain state, hooks, or logic. If you're adding business code to a page, move it to the module's view or hooks.

---

## 7. Routing

All routes are defined in `App.tsx` using React Router v6. Every protected route is wrapped in `<ProtectedRoute>`.

```tsx
// App.tsx (routes section)
<Routes>
  {/* Public routes — no auth required */}
  <Route path="/login" element={<Login />} />

  {/* Protected routes */}
  <Route path="/" element={<ProtectedRoute><Home /></ProtectedRoute>} />

  <Route
    path="/elanlar"
    element={
      <ProtectedRoute requiredPermission="cars.read">
        <Cars />
      </ProtectedRoute>
    }
  />
  <Route
    path="/elanlar/:id"
    element={
      <ProtectedRoute requiredPermission="cars.read">
        <CarDetail />
      </ProtectedRoute>
    }
  />
  <Route
    path="/moderation"
    element={
      <ProtectedRoute requiredPermission="moderation.read">
        <ModerationQueue />
      </ProtectedRoute>
    }
  />
  <Route
    path="/avtosalonlar"
    element={
      <ProtectedRoute requiredPermission="dealers.read">
        <Dealers />
      </ProtectedRoute>
    }
  />
  <Route
    path="/users"
    element={
      <ProtectedRoute requiredPermission="users.read">
        <Users />
      </ProtectedRoute>
    }
  />
  <Route
    path="/admin-users"
    element={
      <ProtectedRoute requireSuperAdmin>
        <AdminUsers />
      </ProtectedRoute>
    }
  />
  <Route
    path="/settings"
    element={
      <ProtectedRoute requiredPermission="settings.manage">
        <Settings />
      </ProtectedRoute>
    }
  />

  {/* Error pages (no auth required) */}
  <Route path="/500" element={<ServerError />} />
  <Route path="*" element={<NotFound />} />
</Routes>
```

### Lazy Loading for Heavy Modules

Some modules (Statistics, CMS, Transactions) are large. Load them only when visited:

```typescript
const Statistics = lazy(() => import('./pages/Statistics'))
const CMS = lazy(() => import('./pages/CMS'))
const Transactions = lazy(() => import('./pages/Transactions'))

// Wrap routes in <Suspense>
<Suspense fallback={<PageSpinner />}>
  <Routes>
    <Route path="/statistics" element={<Statistics />} />
    ...
  </Routes>
</Suspense>
```

---

## 8. Permission System

### Permission Model

Each admin user has a role (either **Super Admin** or **Regular Admin**) and an optional set of fine-grained permissions. Permissions follow the pattern `{resource}.{action}`:

```
cars.read             ← Can view car listings
cars.manage           ← Can edit/delete any car listing
dealers.read
dealers.manage
users.read
users.manage
moderation.read       ← Can see moderation queue
moderation.manage     ← Can approve/reject listings
inquiries.read
statistics.read
settings.manage
admin_users.manage    ← Super Admin only
roles.manage          ← Super Admin only
```

### `ProtectedRoute` Component

```tsx
// shared/components/ProtectedRoute.tsx
import { Navigate } from 'react-router-dom'
import { useAuth } from '@/shared/contexts/AuthContext'

interface ProtectedRouteProps {
  children: React.ReactNode
  requiredPermission?: string    // e.g. "cars.read"
  requireSuperAdmin?: boolean    // Only super admins
}

export function ProtectedRoute({
  children,
  requiredPermission,
  requireSuperAdmin,
}: ProtectedRouteProps) {
  const { user, isAuthenticated } = useAuth()

  // Not logged in at all
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  // Requires super admin access
  if (requireSuperAdmin && !user.isSuperAdmin) {
    return <Navigate to="/" replace />
  }

  // Requires a specific permission
  if (requiredPermission && !hasPermission(user, requiredPermission)) {
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}
```

### `usePermissions` Hook

```typescript
// shared/hooks/usePermissions.ts
import { useAuth } from '@/shared/contexts/AuthContext'

export function usePermissions() {
  const { user } = useAuth()

  return {
    can: (permission: string) => hasPermission(user, permission),
    canAll: (permissions: string[]) => permissions.every(p => hasPermission(user, p)),
    canAny: (permissions: string[]) => permissions.some(p => hasPermission(user, p)),
    isSuperAdmin: user?.isSuperAdmin ?? false,
  }
}

function hasPermission(user: AdminUser | null, permission: string): boolean {
  if (!user) return false
  if (user.isSuperAdmin) return true  // Super admin has all permissions
  return user.permissions.includes(permission)
}
```

### Using Permissions in Components

```tsx
// Show/hide UI elements based on permissions
function CarsTable({ cars }) {
  const { can } = usePermissions()

  return (
    <DataTable
      columns={[
        // columns visible to everyone with cars.read...
        ...(can('cars.manage') ? [{
          key: 'actions',
          render: (car) => (
            <>
              <Button onClick={() => editCar(car)}>Edit</Button>
              <Button variant="danger" onClick={() => deleteCar(car)}>Delete</Button>
            </>
          )
        }] : []),
      ]}
      data={cars}
    />
  )
}
```

### Sidebar Navigation Visibility

Menu items only appear if the user has the required permission:

```typescript
// shared/components/Sidebar.tsx
const navItems = [
  { path: '/', label: 'Dashboard', icon: HomeIcon },
  { path: '/elanlar', label: 'Cars', icon: CarIcon, permission: 'cars.read' },
  { path: '/moderation', label: 'Moderation', icon: ShieldIcon, permission: 'moderation.read' },
  { path: '/avtosalonlar', label: 'Dealers', icon: BuildingIcon, permission: 'dealers.read' },
  { path: '/users', label: 'Users', icon: UsersIcon, permission: 'users.read' },
  { path: '/statistics', label: 'Statistics', icon: ChartIcon, permission: 'statistics.read' },
  { path: '/settings', label: 'Settings', icon: SettingsIcon, permission: 'settings.manage' },
  // Super admin only
  { path: '/admin-users', label: 'Admin Users', icon: KeyIcon, superAdminOnly: true },
]

function Sidebar() {
  const { can, isSuperAdmin } = usePermissions()

  const visibleItems = navItems.filter(item => {
    if (item.superAdminOnly) return isSuperAdmin
    if (item.permission) return can(item.permission)
    return true
  })

  return (
    <nav>
      {visibleItems.map(item => <SidebarItem key={item.path} {...item} />)}
    </nav>
  )
}
```

---

## 9. API Layer

Each resource has its own API module in `api/`. Never call Axios directly in components or hooks — always go through the API layer.

```
api/
├── baseApi.ts          ← Axios instance (from @cars/api-client)
├── carsApi.ts
├── dealersApi.ts
├── usersApi.ts
├── authApi.ts
├── moderationApi.ts
├── statisticsApi.ts
├── inquiriesApi.ts
├── mediaApi.ts
└── index.ts            ← Re-exports all API modules
```

### `baseApi.ts`

```typescript
import { createClient } from '@cars/api-client'
import { getAuthToken, clearAuthToken } from '@/shared/utils/authToken'

export const api = createClient({
  baseURL: import.meta.env.VITE_API_URL + '/api',
  getToken: () => getAuthToken(),
  onUnauthorized: () => {
    clearAuthToken()
    window.location.href = '/login'
  },
})
```

### `carsApi.ts`

```typescript
import { api } from './baseApi'
import type { CarResponse, CreateCarRequest, CarFilters, PageResponse } from '@cars/types'

export const carsApi = {
  getAll(params: CarFilters): Promise<PageResponse<CarResponse>> {
    return api.get('/admin/cars', { params }).then(r => r.data)
  },

  getById(id: number): Promise<CarResponse> {
    return api.get(`/elanlar/${id}`).then(r => r.data)
  },

  create(data: CreateCarRequest): Promise<CarResponse> {
    return api.post('/elanlar', data).then(r => r.data)
  },

  update(id: number, data: Partial<CreateCarRequest>): Promise<CarResponse> {
    return api.put(`/elanlar/${id}`, data).then(r => r.data)
  },

  updateStatus(id: number, status: string, note?: string): Promise<void> {
    return api.patch(`/admin/cars/${id}/status`, { status, note }).then(r => r.data)
  },

  approve(id: number): Promise<void> {
    return api.patch(`/admin/cars/${id}/approve`).then(r => r.data)
  },

  reject(id: number, reason: string): Promise<void> {
    return api.patch(`/admin/cars/${id}/reject`, { reason }).then(r => r.data)
  },

  delete(id: number): Promise<void> {
    return api.delete(`/elanlar/${id}`).then(r => r.data)
  },
}
```

### `moderationApi.ts`

```typescript
import { api } from './baseApi'
import type { CarResponse, PageResponse } from '@cars/types'

export interface ModerationFilters {
  status?: string
  page?: number
  size?: number
}

export const moderationApi = {
  getPending(params: ModerationFilters): Promise<PageResponse<CarResponse>> {
    return api.get('/admin/moderation', { params }).then(r => r.data)
  },

  approve(carId: number, note?: string): Promise<void> {
    return api.post(`/admin/moderation/${carId}/approve`, { note }).then(r => r.data)
  },

  reject(carId: number, reason: string): Promise<void> {
    return api.post(`/admin/moderation/${carId}/reject`, { reason }).then(r => r.data)
  },
}
```

---

## 10. State Management

### What Goes Where

| State Type | Tool | Examples |
|---|---|---|
| Auth (who is logged in) | Redux | user object, token, permissions |
| Notifications | Redux | notification list, unread count |
| Sidebar pending counts | Redux | pending moderation count badge |
| Module data (listings, users) | Local state + `useAsyncData` | Loaded per module, not shared |
| Form state | Local state (`useState`) | Modal form fields |
| UI state | Local state | Modal open/closed, sidebar open |
| Table state | Local state | Current page, sort order |

**Rule:** Redux is only for state that must be shared across multiple unrelated modules. Everything else is local.

### Redux Store Setup

```typescript
// store/index.ts
import { configureStore } from '@reduxjs/toolkit'
import { authReducer } from './slices/authSlice'
import { notificationsReducer } from './slices/notificationsSlice'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    notifications: notificationsReducer,
  },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
```

```typescript
// store/hooks.ts — typed hooks (always use these, not raw useSelector/useDispatch)
import { useDispatch, useSelector } from 'react-redux'
import type { RootState, AppDispatch } from './index'

export const useAppDispatch = () => useDispatch<AppDispatch>()
export const useAppSelector = <T>(selector: (state: RootState) => T) =>
  useSelector(selector)
```

### `authSlice.ts`

```typescript
import { createSlice, PayloadAction } from '@reduxjs/toolkit'

interface AdminUser {
  id: number
  email: string
  firstName: string
  lastName: string
  isSuperAdmin: boolean
  permissions: string[]
}

interface AuthState {
  user: AdminUser | null
  isAuthenticated: boolean
  isLoading: boolean
}

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  isLoading: true,
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser(state, action: PayloadAction<AdminUser>) {
      state.user = action.payload
      state.isAuthenticated = true
      state.isLoading = false
    },
    logout(state) {
      state.user = null
      state.isAuthenticated = false
      state.isLoading = false
    },
    setLoading(state, action: PayloadAction<boolean>) {
      state.isLoading = action.payload
    },
  },
})

export const { setUser, logout, setLoading } = authSlice.actions
export const authReducer = authSlice.reducer
```

---

## 11. Shared Components

Components in `shared/components/` are used by multiple modules. They have no knowledge of any feature domain — they are generic.

### `PageHeader`

```tsx
<PageHeader
  title="Car Listings"
  description="Manage all car listings on the platform"
  actions={
    <Button leftIcon={<PlusIcon />}>Add Listing</Button>
  }
/>
```

### `ConfirmModal`

Used before any destructive action:

```tsx
const { confirm, ConfirmModal } = useConfirmModal()

async function handleDelete(car: CarResponse) {
  const confirmed = await confirm({
    title: 'Delete Listing',
    message: `Are you sure you want to delete "${car.year} ${car.make} ${car.model}"? This cannot be undone.`,
    confirmLabel: 'Delete',
    confirmVariant: 'danger',
  })

  if (confirmed) {
    await carsApi.delete(car.id)
    toast.success('Listing deleted')
    refetch()
  }
}

return (
  <>
    <CarsTable onDelete={handleDelete} />
    <ConfirmModal />
  </>
)
```

### `DataTable`

See `DESIGN_SYSTEM.md` for full documentation.

---

## 12. Shared Hooks

### `usePagedQuery`

```typescript
// Manages page, pageSize, and sort state consistently
const { page, setPage, pageSize, sort, setSort } = usePagedQuery({
  defaultPageSize: 20,
  defaultSort: 'createdAt,desc',
})
```

### `useDebouncedValue`

```typescript
// Prevents API calls on every keystroke
const [search, setSearch] = useState('')
const debouncedSearch = useDebouncedValue(search, 300)

useEffect(() => {
  if (debouncedSearch !== undefined) {
    refetch()
  }
}, [debouncedSearch])
```

### `useFieldErrors`

```typescript
// Maps API validation errors to field-level errors
const { fieldErrors, setApiErrors, clearErrors } = useFieldErrors()

async function handleSubmit(data: CarFormState) {
  try {
    await carsApi.create(buildCarSubmitPayload(data))
    toast.success('Car listing created!')
  } catch (error) {
    setApiErrors(error)  // Maps { "price": "must be greater than 0" } to fieldErrors.price
  }
}

// In the form
<Input
  label="Price"
  error={fieldErrors.price}
/>
```

### `useConfirmModal`

See `shared/components/ConfirmModal.tsx` above.

---

## 13. Context Providers

### `AuthContext`

Wraps the entire app. Provides auth state and actions.

```typescript
const { user, isAuthenticated, isLoading, login, logout, isAdmin, isSuperAdmin } = useAuth()
```

### `ToastContext`

Global notification system:

```typescript
const { toast } = useToast()

toast.success('Action completed!')
toast.error('Something went wrong.')
toast.warning('Your session expires soon.')
toast.info('3 new inquiries received.')
```

### `I18nContext`

Translation hook:

```typescript
const { t, language, setLanguage } = useI18n()

t('cars.title')              // "Car Listings"
t('cars.status.ACTIVE')      // "Active"
t('common.save')             // "Save"
```

Languages: Azerbaijani (`az`), English (`en`), Russian (`ru`). Translation files live in `public/locales/`.

---

## 14. Error Handling

### Global ErrorBoundary

Wraps the entire app to catch React rendering errors:

```tsx
function App() {
  return (
    <ErrorBoundary fallback={<ErrorPage />}>
      <AuthProvider>
        <ToastProvider>
          <AppContent />
        </ToastProvider>
      </AuthProvider>
    </ErrorBoundary>
  )
}
```

### API Error Handling

```typescript
// shared/utils/apiError.ts
export function extractErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message ?? 'Something went wrong'
  }
  if (error instanceof Error) {
    return error.message
  }
  return 'An unexpected error occurred'
}

// Usage in hooks
try {
  await carsApi.approve(carId)
  toast.success('Listing approved!')
} catch (error) {
  toast.error(extractErrorMessage(error))
}
```

### HTTP Status Code Handling

| Code | Behavior |
|---|---|
| 400 | Show field-level validation errors |
| 401 | Clear auth token, redirect to `/login` |
| 403 | Show "Not authorized" toast |
| 404 | Show "Not found" error in UI |
| 409 | Show specific conflict message |
| 500 | Show generic error, log to observability |

---

## 15. TODO Tasks

### Setup
- [ ] Create `apps/admin/` with Vite + React 18 + TypeScript
- [ ] Configure Tailwind CSS with design tokens
- [ ] Set up React Router v6
- [ ] Configure Redux Toolkit store
- [ ] Set up Axios client with auth interceptor
- [ ] Configure I18n context (az, en, ru)
- [ ] Create `AuthContext` with login/logout

### Shared Components
- [ ] All UI components (see DESIGN_SYSTEM.md)
- [ ] `Sidebar` with navigation and permission filtering
- [ ] `PageHeader` with title, description, actions
- [ ] `ProtectedRoute` with permission checking
- [ ] `ConfirmModal` with `useConfirmModal` hook

### Modules
- [ ] `cars` module — list, detail, edit, approve/reject
- [ ] `dealers` module — list, detail, verify
- [ ] `users` module — list, disable/enable
- [ ] `moderation` module — pending queue, bulk actions
- [ ] `inquiries` module — read-only list
- [ ] `statistics` module — charts (lazy loaded)
- [ ] `settings` module — platform configuration

### Permission System
- [ ] Define all permission keys
- [ ] Implement `ProtectedRoute` with permission check
- [ ] Implement `usePermissions` hook
- [ ] Filter sidebar navigation by permissions
- [ ] Implement Super Admin bypass

### Quality
- [ ] All destructive actions use `ConfirmModal`
- [ ] All API errors surfaced with `toast.error`
- [ ] All tables have loading skeletons
- [ ] All tables have empty states
- [ ] All forms show field-level validation errors
- [ ] All forms disabled during submission
