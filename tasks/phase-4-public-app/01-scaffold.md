# Task: Public App Scaffold

> Ref: `docs/FRONTEND.md`, `docs/MONOREPO.md`
> Estimated time: 3–4 hours
> Prerequisite: Phase 1 complete, Phase 2 tokens complete

---

## 1. Create Next.js App

- [ ] `npx create-next-app@latest apps/public --typescript --tailwind --app --no-src-dir`
  - Or manually scaffold to match exact structure
- [ ] Move `src/` to the correct location per monorepo layout
- [ ] Rename to `@cars/public` in `package.json`

## 2. Tailwind Config

- [ ] Import tokens from `@cars/design-system`
- [ ] Extend theme with all token groups (colors, spacing, shadows, borderRadius, typography)
- [ ] Add content paths: `../../packages/design-system/src/**/*.tsx`
- [ ] Verify `className="bg-primary-500"` works

## 3. Fonts

- [ ] Self-host Inter via `next/font/local` or `next/font/google`
- [ ] Apply to root layout with `font-sans` class
- [ ] Add `font-display: swap` to prevent FOUT
- [ ] Preload: `{ weight: ['400', '500', '600', '700'] }`
- [ ] No runtime font JS — fonts resolve at build time

## 4. Root Layout (`app/layout.tsx`)

- [ ] `<html lang="en">` — lang updated dynamically by I18nProvider
- [ ] Import and apply Inter font
- [ ] Wrap with `<Providers>` (client component boundary)
- [ ] `<Metadata>` with default title, description, openGraph base

## 5. Providers (`src/shared/components/Providers.tsx`)

- [ ] `'use client'` directive
- [ ] Wrap with: `SessionProvider` (NextAuth), `I18nProvider`, `ToastProvider`
- [ ] Order matters: `SessionProvider` outermost

## 6. NextAuth Setup

- [ ] Install `next-auth`
- [ ] Create `app/api/auth/[...nextauth]/route.ts`
- [ ] Configure `CredentialsProvider`:
  - `authorize()` calls `POST /api/auth/login`
  - Returns `{ id, email, role, accessToken }`
- [ ] `callbacks.jwt()`: store `accessToken` in JWT
- [ ] `callbacks.session()`: expose `session.user.accessToken`
- [ ] `NEXTAUTH_SECRET` and `NEXTAUTH_URL` in `.env.local`

## 7. API Client Instance (`src/lib/api/client.ts`)

- [ ] Use `createClient` from `@cars/api-client`
- [ ] `baseURL = process.env.NEXT_PUBLIC_API_URL`
- [ ] `getToken()`: reads from NextAuth session (client-side) or header injection (server-side)
- [ ] `onUnauthorized()`: calls `signOut({ callbackUrl: '/login' })`

## 8. i18n Context

- [ ] `I18nProvider` reads language from cookie (not localStorage — SSR-safe)
- [ ] `setLanguage()` updates cookie + re-renders
- [ ] `useI18n()` hook: `{ t, language, setLanguage }`
- [ ] Translations imported from `@cars/shared/i18n`

## 9. Core App Pages (empty shells — content in modules)

- [ ] `app/page.tsx` — imports `HomepageModule`
- [ ] `app/cars/page.tsx` — imports `CarsListModule`
- [ ] `app/cars/[slug]/page.tsx` — imports `CarDetailModule`
- [ ] `app/dealers/page.tsx` — imports `DealersModule`
- [ ] `app/dealers/[id]/page.tsx` — imports `DealerDetailModule`
- [ ] `app/login/page.tsx` — imports `LoginModule`
- [ ] `app/register/page.tsx` — imports `RegisterModule`
- [ ] `app/dashboard/page.tsx` — imports `DealerDashboardModule` (protected)
- [ ] `app/not-found.tsx` — 404 page
- [ ] `app/error.tsx` — global error boundary

## 10. Layout Shells

- [ ] `src/shared/components/Header.tsx` — logo, nav links, auth state, language switcher
- [ ] `src/shared/components/Footer.tsx` — links, copyright
- [ ] `src/shared/components/MobileMenu.tsx` — hamburger drawer for mobile nav

## 11. Performance Baseline

- [ ] Run `npm run build` — verify 0 errors, 0 TypeScript errors
- [ ] Run Lighthouse: target ≥ 90 on Performance, 100 on Accessibility
- [ ] Verify no render-blocking resources in HTML `<head>`
- [ ] Verify Inter font preload link is in `<head>`

## 12. Verify

- [ ] `npm run dev --workspace=@cars/public` starts on port 3000
- [ ] Homepage renders without JS errors
- [ ] Login flow works end-to-end (NextAuth → backend → session)
- [ ] `session.user.accessToken` available in client components
