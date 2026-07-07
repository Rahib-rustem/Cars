# Task: Auth Module (Public App)

> Ref: `docs/FRONTEND.md` — Authentication
> Estimated time: 2–3 hours

---

## Module Structure

```
src/modules/auth/
├── views/
│   ├── LoginView.tsx
│   └── RegisterView.tsx
├── components/
│   ├── LoginForm.tsx
│   ├── RegisterForm.tsx
│   └── AuthCard.tsx
└── hooks/
    └── useAuthRedirect.ts
```

---

## 1. Login Page (`app/login/page.tsx`)

- [ ] Metadata: `title: 'Login'`, canonical: `/login`
- [ ] Redirect to `/dashboard` if already logged in
- [ ] Renders `<LoginView />`

### `LoginForm.tsx`

- [ ] Fields: `email` (Input), `password` (Input type="password")
- [ ] Validation (Zod): email format, password min 8 chars
- [ ] Submit: calls `signIn('credentials', { email, password })`
- [ ] Loading state on submit button
- [ ] Error state: show error message from NextAuth below form
- [ ] "Forgot password" link (future — shows "coming soon" toast for now)
- [ ] "Register" link at bottom

---

## 2. Register Page (`app/register/page.tsx`)

- [ ] Metadata: `title: 'Create Account'`
- [ ] Redirect to `/dashboard` if already logged in
- [ ] Renders `<RegisterView />`

### `RegisterForm.tsx`

- [ ] Fields: `firstName`, `lastName`, `email`, `password`, `confirmPassword`
- [ ] Optional dealer fields (shown when `role = DEALER` selected):
  - `companyName` (required for dealers)
  - `phone`
- [ ] Role toggle: Buyer / Dealer (radio/segmented control)
- [ ] Validation (Zod):
  - Email format
  - Password: min 8 chars, at least 1 number
  - `confirmPassword` matches `password`
  - `companyName` required when role=DEALER
- [ ] Submit: `POST /api/auth/register` → auto sign-in on success
- [ ] Success: redirect to `/dashboard`
- [ ] Errors: field-level errors from API 400 response

---

## 3. Protected Routes (`src/shared/components/AuthGuard.tsx`)

- [ ] `<AuthGuard>` component: redirects to `/login` if not authenticated
- [ ] Used on `/dashboard/*` pages
- [ ] Preserves `callbackUrl` query param so user returns to original page after login

---

## 4. `useAuthRedirect.ts` hook

- [ ] After successful login: redirects to `callbackUrl` query param, falls back to `/dashboard`
- [ ] Used in LoginForm submit handler

---

## 5. Auth State in Header

- [ ] Logged out: show "Login" and "Register" buttons
- [ ] Logged in as BUYER: show avatar, "Dashboard" link, "Logout"
- [ ] Logged in as DEALER: show avatar, "My Listings", "Dashboard", "Logout"

---

## 6. Verify

- [ ] Login with valid credentials → redirected to `/dashboard`
- [ ] Login with invalid credentials → error shown, form not cleared
- [ ] Register as buyer → auto login → redirected to `/dashboard`
- [ ] Register as dealer → company name required, otherwise 400 error shown
- [ ] Visit `/dashboard` while logged out → redirected to `/login?callbackUrl=/dashboard`
- [ ] After login → redirected back to `/dashboard`
- [ ] Logout → session cleared, redirected to homepage
