# Task: Admin Panel Scaffold

> Ref: `docs/ADMIN_ARCHITECTURE.md`
> Estimated time: 3–4 hours
> Prerequisite: Phase 1 complete, Phase 2 tokens complete

---

## 1. Create Vite App

- [ ] `npm create vite@latest apps/admin -- --template react-ts`
- [ ] Rename to `@cars/admin` in `package.json`
- [ ] Install: `react-router-dom`, `redux toolkit`, `react-redux`, `axios`, `recharts`
- [ ] Install: `tailwindcss`, `postcss`, `autoprefixer`

## 2. Tailwind Config

- [ ] Import tokens from `@cars/design-system`
- [ ] Same config as public app
- [ ] Verify tokens resolve

## 3. Redux Store (`src/store/`)

- [ ] `store/index.ts` — `configureStore` with `auth` and `notifications` reducers
- [ ] `store/hooks.ts` — typed `useAppDispatch`, `useAppSelector`
- [ ] `store/slices/authSlice.ts`:
  - State: `{ user: AdminUser | null, isAuthenticated, isLoading }`
  - Actions: `setUser`, `logout`, `setLoading`
  - `AdminUser`: id, email, firstName, lastName, isSuperAdmin, permissions[]
- [ ] `store/slices/notificationsSlice.ts`:
  - State: `{ items: Notification[], unreadCount: number }`
  - Actions: `setNotifications`, `addNotification`, `markRead`, `markAllRead`, `removeNotification`, `setUnreadCount`

## 4. React Router (`src/App.tsx`)

- [ ] `<BrowserRouter>` → `<Routes>`
- [ ] Public routes: `/login`
- [ ] Protected routes: everything else wrapped in `<ProtectedRoute>`
- [ ] Route map:
  ```
  /           → Home (dashboard overview)
  /cars       → Cars (list)
  /cars/:id   → CarDetail
  /moderation → ModerationQueue
  /dealers    → Dealers
  /users      → Users
  /inquiries  → Inquiries
  /statistics → Statistics (lazy loaded)
  /settings   → Settings
  /login      → Login
  *           → NotFound
  ```
- [ ] Lazy load heavy modules: `Statistics`, `Settings`

## 5. Main Layout (`src/shared/components/MainLayout.tsx`)

- [ ] Sidebar (desktop: fixed left) + main content area
- [ ] Mobile: sidebar off-canvas drawer
- [ ] Header bar: page title, notification bell, user avatar/menu
- [ ] `<Outlet>` for route content

## 6. Sidebar (`src/shared/components/Sidebar.tsx`)

- [ ] Logo at top
- [ ] Navigation items with icons (custom SVG icons from `@cars/design-system`)
- [ ] Active item highlighted
- [ ] Items filtered by permission (see `02-auth-permissions.md`)
- [ ] Pending count badges on Moderation item

## 7. API Client (`src/api/baseApi.ts`)

- [ ] `createClient` from `@cars/api-client`
- [ ] `baseURL = import.meta.env.VITE_API_URL + '/api'`
- [ ] `getToken()`: reads from localStorage via `getAuthToken()`
- [ ] `onUnauthorized()`: dispatch `logout()`, navigate to `/login`

## 8. Environment

- [ ] `apps/admin/.env.local`:
  ```
  VITE_API_URL=http://localhost:8080
  VITE_WS_URL=ws://localhost:8080
  ```
- [ ] Dev server runs on port `9000`

## 9. Verify

- [ ] `npm run dev --workspace=@cars/admin` starts on port 9000
- [ ] `/login` renders without errors
- [ ] Redux DevTools extension shows auth and notifications state
- [ ] After login: `user` in Redux store, redirected to `/`
- [ ] Sidebar renders with correct icons
