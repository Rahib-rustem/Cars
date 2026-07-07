# Task: Admin Auth & Permission System

> Ref: `docs/ADMIN_ARCHITECTURE.md` — Sections 7 & 8
> Estimated time: 3–4 hours

---

## 1. Login Page (`/login`)

- [ ] Fields: email, password
- [ ] Validation: email format, password required
- [ ] Submit: `POST /api/admin/auth/login` (or `/api/auth/login` with role check)
- [ ] On success: store token in `localStorage` via `saveAuthToken()`, dispatch `setUser()`, navigate to `/`
- [ ] On failure: error Alert shown
- [ ] No "Register" link (admin accounts created by super admin)

---

## 2. Auth Context / Bootstrap (`src/shared/contexts/AuthContext.tsx`)

- [ ] On app load: check `localStorage` for token
- [ ] If token found: `GET /api/auth/me` → dispatch `setUser()`
- [ ] If 401: dispatch `logout()`, redirect to `/login`
- [ ] While loading: full-screen `<Loading />` (prevents flash of protected content)

---

## 3. `ProtectedRoute` (`src/shared/components/ProtectedRoute.tsx`)

```typescript
interface ProtectedRouteProps {
  children: ReactNode
  requiredPermission?: string   // e.g. "cars.read"
  requireSuperAdmin?: boolean
}
```

- [ ] Not authenticated → redirect to `/login`
- [ ] `requireSuperAdmin` but not super admin → redirect to `/`
- [ ] `requiredPermission` but no permission → redirect to `/` with toast "Access denied"
- [ ] Otherwise: render children

---

## 4. Permission Constants (`src/shared/utils/permissions.ts`)

- [ ] Define `PERMISSIONS` object (type-safe, avoids string typos):
  ```typescript
  export const PERMISSIONS = {
    CARS_READ: 'cars.read',
    CARS_MANAGE: 'cars.manage',
    DEALERS_READ: 'dealers.read',
    DEALERS_MANAGE: 'dealers.manage',
    USERS_READ: 'users.read',
    USERS_MANAGE: 'users.manage',
    MODERATION_READ: 'moderation.read',
    MODERATION_MANAGE: 'moderation.manage',
    INQUIRIES_READ: 'inquiries.read',
    STATISTICS_READ: 'statistics.read',
    SETTINGS_MANAGE: 'settings.manage',
  } as const
  ```
- [ ] `type Permission = typeof PERMISSIONS[keyof typeof PERMISSIONS]`

---

## 5. `usePermissions` Hook

```typescript
const { can, canAny, canAll, isSuperAdmin } = usePermissions()

can('cars.read')                           // boolean
canAny(['cars.read', 'cars.manage'])       // boolean
canAll(['cars.read', 'cars.manage'])       // boolean
isSuperAdmin                               // boolean
```

- [ ] Super admin always returns `true` from `can()`
- [ ] Reads from Redux `auth.user.permissions`

---

## 6. Sidebar Permission Filtering

- [ ] `navItems` array: each item has optional `permission` key
- [ ] `Sidebar` filters with `can(item.permission)` before rendering
- [ ] Super-admin-only items filtered with `isSuperAdmin`
- [ ] Example:
  ```typescript
  { path: '/moderation', label: 'Moderation', icon: ShieldIcon, permission: PERMISSIONS.MODERATION_READ }
  { path: '/statistics', label: 'Statistics', icon: StatsIcon, permission: PERMISSIONS.STATISTICS_READ }
  ```

---

## 7. Auth Token Utils (`src/shared/utils/authToken.ts`)

- [ ] `saveAuthToken(token: string)` → `localStorage.setItem('adminToken', token)`
- [ ] `getAuthToken()` → `localStorage.getItem('adminToken')`
- [ ] `clearAuthToken()` → `localStorage.removeItem('adminToken')`
- [ ] `dispatchAuthTokenChanged()` → `window.dispatchEvent(new Event('authTokenChanged'))`

---

## 8. Backend: Admin Auth Endpoint

- [ ] `POST /api/admin/auth/login` — email + password
  - Response: `{ token: string, user: AdminUserResponse }`
  - `AdminUserResponse`: id, email, firstName, lastName, isSuperAdmin, permissions[]
- [ ] `GET /api/auth/me` — returns current user from token (already exists if standard auth exists — just needs to return permissions)

---

## 9. Verify

- [ ] Non-admin token → `GET /api/auth/me` returns correct permissions array
- [ ] ProtectedRoute with `requiredPermission="cars.read"` blocks user without that permission
- [ ] Sidebar shows only permitted items for each admin role
- [ ] Token stored in localStorage persists page refresh
- [ ] Page refresh → auth bootstraps from token → no flash of login page
