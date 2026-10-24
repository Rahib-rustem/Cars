# Monorepo Architecture Guide

> How to structure the Cars Sale Platform as a professional Turborepo monorepo.
> Covers workspace layout, shared packages, build pipeline, and development workflow.

---

## Table of Contents

1. [Why a Monorepo](#1-why-a-monorepo)
2. [Monorepo Structure](#2-monorepo-structure)
3. [Turborepo Setup](#3-turborepo-setup)
4. [Shared Packages](#4-shared-packages)
5. [Apps](#5-apps)
6. [Build Pipeline](#6-build-pipeline)
7. [Development Workflow](#7-development-workflow)
8. [Package Naming & Imports](#8-package-naming--imports)
9. [TypeScript Configuration](#9-typescript-configuration)
10. [Environment Variables](#10-environment-variables)
11. [Dependency Management](#11-dependency-management)
12. [TODO Tasks](#12-todo-tasks)

---

## 1. Why a Monorepo

The Cars Sale Platform has three separate apps that share significant code: backend API, public-facing frontend, and admin panel. Without a monorepo, you end up with:

| Problem | Without Monorepo | With Monorepo |
|---|---|---|
| API types drift | Frontend and admin define their own types, they go out of sync with backend | One shared `types` package, all apps always in sync |
| API client duplication | Each app re-implements Axios setup, interceptors, error handling | One `api-client` package used everywhere |
| Component duplication | Admin builds a Button, public builds a Button — two different behaviors | One `ui` package with shared primitives |
| Dependency versions | Each app can have different versions of React, TypeScript, etc. | Root `package.json` locks shared dep versions |
| Cross-app refactoring | Changing a type means finding all apps that need updating | One change propagates everywhere via TypeScript |
| CI/CD | Build all three apps every time | Turborepo caches — only rebuild what changed |

**The monorepo is not a "big repo" — it's an organized repo.** Each app is still independently deployable.

---

## 2. Monorepo Structure

```
cars/
│
├── apps/
│   ├── api/                      ← Spring Boot backend
│   ├── public/                   ← Next.js 15 (public site)
│   └── admin/                    ← React + Vite (admin panel)
│
├── packages/
│   ├── types/                    ← Shared TypeScript types (DTOs, enums)
│   ├── api-client/               ← Shared Axios client factory
│   ├── design-system/            ← Shared design tokens (colors, spacing, etc.)
│   ├── ui/                       ← Shared React primitives (Button, Input, etc.)
│   └── shared/                   ← Shared utilities (formatPrice, formatDate, etc.)
│
├── docs/                         ← All project documentation
├── turbo.json                    ← Turborepo pipeline config
├── package.json                  ← Root workspace config
└── tsconfig.json                 ← Root TypeScript config (extended by all apps)
```

### apps/ — The Deployable Units

Each app is a self-contained deployable unit with its own `package.json`, build config, and runtime.

| App | Framework | Port | Deployed To |
|---|---|---|---|
| `api` | Spring Boot (Java) | 8080 | AWS Elastic Beanstalk |
| `public` | Next.js 15 | 3000 | Vercel / AWS Amplify |
| `admin` | React 18 + Vite | 9000 | Vercel / S3 + CloudFront |

### packages/ — Shared Code

Packages are not deployable on their own. They are compiled libraries consumed by the apps.

| Package | Contents | Used By |
|---|---|---|
| `@cars/types` | TypeScript interfaces, enums matching backend DTOs | public, admin |
| `@cars/api-client` | Axios factory, request/response interceptors | public, admin |
| `@cars/design-system` | Color tokens, spacing, typography tokens | public, admin |
| `@cars/ui` | Shared React components (Button, Input, Card, etc.) | public, admin |
| `@cars/shared` | formatPrice, formatDate, cn(), validation helpers | public, admin |

---

## 3. Turborepo Setup

### Install

```bash
# From the root of the monorepo
npm install turbo --save-dev

# Or use the globally installed version
npx turbo
```

### Root `package.json`

```json
{
  "name": "cars",
  "version": "1.0.0",
  "private": true,
  "workspaces": [
    "apps/*",
    "packages/*"
  ],
  "scripts": {
    "dev":        "turbo run dev --filter='{@cars/public,@cars/admin}'",
    "dev:public": "npm run dev --workspace=@cars/public",
    "dev:admin":  "npm run dev --workspace=@cars/admin",
    "build":      "turbo run build",
    "lint":       "turbo run lint",
    "test":       "turbo run test",
    "clean":      "turbo run clean"
  },
  "devDependencies": {
    "turbo": "^2.0.0",
    "typescript": "^5.3.0"
  },
  "engines": {
    "node": ">=18.0.0",
    "npm": ">=9.0.0"
  },
  "packageManager": "npm@9.0.0"
}
```

### `turbo.json`

```json
{
  "$schema": "https://turbo.build/schema.json",
  "globalDependencies": ["**/.env.*local"],
  "pipeline": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": ["dist/**", ".next/**", "build/**"]
    },
    "dev": {
      "cache": false,
      "persistent": true,
      "dependsOn": []
    },
    "lint": {
      "dependsOn": ["^lint"]
    },
    "test": {
      "dependsOn": ["^build"],
      "outputs": ["coverage/**"]
    },
    "clean": {
      "cache": false
    }
  }
}
```

**Key point:** `"dependsOn": ["^build"]` means before building `@cars/public`, Turborepo will first build all its dependencies (`@cars/ui`, `@cars/types`, etc.). The `^` prefix means "dependencies must be built first."

---

## 4. Shared Packages

### `@cars/types` — Shared TypeScript Types

This package mirrors the backend DTOs exactly. When the backend changes a field, you update it here and TypeScript errors will immediately surface in all apps.

```
packages/types/src/
├── car.ts           ← Car, CarResponse, CreateCarRequest, CarFilters
├── user.ts          ← User, RegisterRequest, LoginRequest, AuthResponse
├── dealer.ts        ← Dealer, DealerResponse
├── media.ts         ← CarMedia, MediaType
├── inquiry.ts       ← Inquiry, InquiryRequest
├── enums.ts         ← FuelType, Transmission, CarCondition, CarStatus, Role
├── api.ts           ← PageResponse<T>, ApiError, ApiResponse<T>
└── index.ts         ← Re-exports everything
```

#### Example — `enums.ts`
```typescript
export enum FuelType {
  GASOLINE = 'GASOLINE',
  DIESEL = 'DIESEL',
  ELECTRIC = 'ELECTRIC',
  HYBRID = 'HYBRID',
  PLUG_IN_HYBRID = 'PLUG_IN_HYBRID',
  LPG = 'LPG',
  CNG = 'CNG',
}

export enum CarStatus {
  PENDING_REVIEW = 'PENDING_REVIEW',
  ACTIVE = 'ACTIVE',
  SOLD = 'SOLD',
  REJECTED = 'REJECTED',
  ARCHIVED = 'ARCHIVED',
}

export enum Role {
  BUYER = 'BUYER',
  DEALER = 'DEALER',
  ADMIN = 'ADMIN',
}
```

#### Example — `car.ts`
```typescript
import { FuelType, Transmission, CarCondition, CarStatus } from './enums'
import type { MediaItem } from './media'
import type { PageResponse } from './api'

export interface CarResponse {
  id: number
  make: string
  model: string
  year: number
  price: number
  mileage: number
  color: string
  fuelType: FuelType
  transmission: Transmission
  condition: CarCondition
  status: CarStatus
  bodyType: string | null
  engineSize: number | null
  horsepower: number | null
  doors: number | null
  seats: number | null
  description: string | null
  vin: string | null
  location: string | null
  country: string | null
  viewCount: number
  primaryImageUrl: string | null
  media: MediaItem[]
  dealerId: number
  dealerName: string
  createdAt: string
  updatedAt: string
}

export interface CreateCarRequest {
  make: string
  model: string
  year: number
  price: number
  mileage: number
  color: string
  fuelType: FuelType
  transmission: Transmission
  condition: CarCondition
  bodyType?: string
  engineSize?: number
  horsepower?: number
  doors?: number
  seats?: number
  description?: string
  vin?: string
  location?: string
  country?: string
}

export interface CarFilters {
  make?: string
  model?: string
  yearMin?: number
  yearMax?: number
  priceMin?: number
  priceMax?: number
  mileageMax?: number
  fuelType?: FuelType
  transmission?: Transmission
  condition?: CarCondition
  bodyType?: string
  location?: string
  page?: number
  size?: number
  sort?: string
}

export type CarsPage = PageResponse<CarResponse>
```

#### `package.json` for `@cars/types`
```json
{
  "name": "@cars/types",
  "version": "1.0.0",
  "type": "module",
  "main": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.js"
    }
  },
  "scripts": {
    "build": "tsc",
    "dev": "tsc --watch",
    "clean": "rm -rf dist"
  },
  "devDependencies": {
    "typescript": "^5.3.0"
  }
}
```

---

### `@cars/api-client` — Shared Axios Client Factory

Rather than each app creating its own Axios instance, one factory function is shared. Each app creates its own instance with its own base URL and auth strategy.

```
packages/api-client/src/
├── createClient.ts    ← Axios factory function
├── config.ts          ← Default timeout, headers
├── safeParseJson.ts   ← Safe JSON parsing utility
└── index.ts
```

#### `createClient.ts`
```typescript
import axios, { AxiosInstance, AxiosRequestConfig } from 'axios'

export interface ClientConfig {
  baseURL: string
  getToken?: () => string | null
  onUnauthorized?: () => void
  timeout?: number
}

export function createClient(config: ClientConfig): AxiosInstance {
  const client = axios.create({
    baseURL: config.baseURL,
    timeout: config.timeout ?? 15000,
    headers: {
      'Content-Type': 'application/json',
    },
  })

  // Add auth token to every request
  client.interceptors.request.use((req) => {
    const token = config.getToken?.()
    if (token) {
      req.headers.Authorization = `Bearer ${token}`
    }
    return req
  })

  // Handle 401 — redirect to login
  client.interceptors.response.use(
    (res) => res,
    (error) => {
      if (error.response?.status === 401) {
        config.onUnauthorized?.()
      }
      return Promise.reject(error)
    }
  )

  return client
}
```

#### Usage in each app

```typescript
// apps/public/src/lib/api/client.ts
import { createClient } from '@cars/api-client'
import { getSession } from 'next-auth/react'
import { signOut } from 'next-auth/react'

export const api = createClient({
  baseURL: process.env.NEXT_PUBLIC_API_URL!,
  getToken: () => {
    // Next.js doesn't have synchronous session access in client —
    // the token is injected by the Axios interceptor via NextAuth session
    return (window as any).__auth_token ?? null
  },
  onUnauthorized: () => signOut({ callbackUrl: '/login' }),
})
```

```typescript
// apps/admin/src/lib/api/client.ts
import { createClient } from '@cars/api-client'
import { getAuthToken, clearAuthToken } from '@/shared/utils/authToken'

export const api = createClient({
  baseURL: import.meta.env.VITE_API_URL,
  getToken: () => getAuthToken(),
  onUnauthorized: () => {
    clearAuthToken()
    window.location.href = '/login'
  },
})
```

---

### `@cars/shared` — Shared Utilities

Pure functions with no React dependency. Safe to use in both apps and packages.

```
packages/shared/src/
├── format/
│   ├── formatPrice.ts       ← "$25,000" or "AED 25,000"
│   ├── formatMileage.ts     ← "45,000 km"
│   ├── formatDate.ts        ← "Jul 4, 2026"
│   └── index.ts
├── validation/
│   ├── validateVin.ts       ← VIN format check
│   ├── validatePhone.ts
│   └── index.ts
├── cn.ts                    ← clsx + tailwind-merge
└── index.ts
```

#### Example — `formatPrice.ts`
```typescript
export interface FormatPriceOptions {
  currency?: string      // 'USD' | 'EUR' | 'AED' | 'AZN'
  locale?: string        // 'en-US' | 'az-AZ' | 'ru-RU'
  compact?: boolean      // "25K" instead of "25,000"
}

export function formatPrice(
  amount: number,
  options: FormatPriceOptions = {}
): string {
  const { currency = 'USD', locale = 'en-US', compact = false } = options

  if (compact) {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(amount)
  }

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}
```

---

### `@cars/ui` — Shared React Primitives

Basic building blocks shared between the public app and admin panel. These are unstyled or minimally styled — each app can layer its own design system on top.

```
packages/ui/src/
├── DataTable.tsx           ← Generic paginated data table
├── EmptyState.tsx          ← No results UI
├── ImageUpload.tsx         ← Image upload with preview
├── SegmentedControl.tsx    ← Toggle between options
├── ListingCard.tsx         ← Car card shared between both apps
├── hooks/
│   ├── useAsyncData.ts     ← Generic data loading hook
│   ├── usePagedQuery.ts    ← Pagination state management
│   ├── useDebouncedValue.ts
│   ├── useFieldErrors.ts   ← API error → field errors mapping
│   └── useConfirmModal.ts
└── index.ts
```

---

### `@cars/design-system` — Design Tokens

NOT a component library — just raw design token values. Apps import these to configure Tailwind and build their own components consistently.

```
packages/design-system/src/
├── tokens/
│   ├── colors.ts        ← Full color palette with semantic names
│   ├── spacing.ts       ← Spacing scale
│   ├── typography.ts    ← Font families, sizes, weights, line heights
│   ├── shadows.ts       ← Shadow definitions
│   ├── borderRadius.ts  ← Radius scale
│   ├── transitions.ts   ← Duration + easing values
│   └── zIndex.ts        ← Layering scale
├── components/          ← Component-specific tokens (button, card, modal, table)
└── index.ts
```

See `docs/DESIGN_SYSTEM.md` for the full token reference.

---

## 5. Apps

### `apps/public` — Next.js 15

The public-facing car marketplace. Fully server-rendered for SEO.

```
apps/public/
├── src/
│   ├── app/                    ← Next.js App Router pages
│   ├── components/             ← Page-specific components
│   ├── design-system/          ← Full component library (public-specific)
│   ├── shared/                 ← App-level shared code
│   │   ├── components/         ← Cross-page shared components
│   │   ├── hooks/              ← Custom React hooks
│   │   ├── contexts/           ← React contexts (I18n, Toast)
│   │   ├── libs/api/           ← API function modules
│   │   └── utils/
│   ├── store/                  ← Redux store (if needed)
│   └── types/                  ← App-specific type extensions
├── package.json
├── next.config.ts
├── tailwind.config.ts
└── tsconfig.json
```

### `apps/admin` — React + Vite

Internal admin panel. SPA without SSR requirements.

```
apps/admin/
├── src/
│   ├── modules/                ← Feature modules (see ADMIN_ARCHITECTURE.md)
│   ├── pages/                  ← Route entry points (thin wrappers)
│   ├── shared/
│   │   ├── components/         ← Admin component library
│   │   ├── hooks/              ← Custom hooks
│   │   ├── contexts/           ← Auth, Toast, I18n
│   │   └── utils/
│   ├── design-system/
│   │   └── tokens.ts           ← Admin design tokens
│   ├── api/                    ← API function modules
│   └── store/                  ← Redux store
├── package.json
├── vite.config.ts
├── tailwind.config.ts
└── tsconfig.json
```

---

## 6. Build Pipeline

Turborepo builds packages in dependency order automatically. For the cars project:

```
Build order:
  1. @cars/types          (no dependencies)
  2. @cars/shared         (depends on nothing)
  3. @cars/api-client     (depends on @cars/types)
  4. @cars/design-system  (depends on nothing)
  5. @cars/ui             (depends on @cars/types, @cars/design-system)
  6. @cars/public         (depends on all packages above)
  7. @cars/admin          (depends on all packages above)
```

The `^build` dependency in `turbo.json` handles this automatically. You just run:

```bash
turbo run build
# Turborepo figures out the order and parallelizes what it can
```

### Caching

Turborepo caches build outputs. If `@cars/types` hasn't changed since last build, it won't rebuild — it restores from cache instantly.

```bash
# First build: builds everything
turbo run build
# → Compiled in 45s

# Second build (no changes):
turbo run build
# → cache hit, replaying output
# → Done in 0.4s
```

Cache is stored locally in `.turbo/` and optionally in Turbo Remote Cache (cloud) for CI/CD teams.

---

## 7. Development Workflow

### Starting Everything

```bash
# Start all apps concurrently
npm run dev
# Starts: public (port 3000), admin (port 9000)
# Backend started separately via IntelliJ or: cd apps/api && mvn spring-boot:run

# Start just one app
npm run dev:public
npm run dev:admin
```

### Backend build qovluqları (2026-10-18)

| | Əvvəl | Sonra |
|---|---|---|
| `npm run dev:backend` | `mvn spring-boot:run` → `backend/target/classes` | `mvn -Dcars.build.dir=target-dev clean spring-boot:run` → **`backend/target-dev/`**, hər açılışda təmiz kompilyasiya |
| pre-push backend testləri | `mvn test` → `backend/target/` | `mvn -Dcars.build.dir=target-verify clean test` → **`backend/target-verify/`** |
| VS Code Java (jdt.ls) | fonda `target/classes`-ə yazırdı | `.vscode/settings.json`: `java.autobuild.enabled: false` |
| IDE / CI / Docker / `scripts/generate-mobile-api.sh` | `target/` | dəyişməyib (`cars.build.dir` defoltu `target`) |

**Niyə:** VS Code-un Java serveri və Maven eyni `target/classes`-ə yazırdı. Nəticədə class faylları kəsik yazılırdı (`ClassFormatError: Invalid method Code length 0`, backend açılmırdı), işləyən backend isə köhnə və yeni class-ları qarışıq yükləyirdi (`NoSuchMethodError` → bütün elan API-ləri 500). İndi dev server və testlər heç bir IDE-nin toxunmadığı öz qovluğundan işləyir və hər dəfə sıfırdan kompilyasiya olunur.

### Working on a Shared Package

```bash
# Start the package in watch mode
cd packages/types && npm run dev
# tsc --watch rebuilds on every change

# Then start the app that uses it
cd apps/public && npm run dev
# Next.js hot-reload picks up package changes automatically
```

### Adding a Dependency

```bash
# Add to a specific app
npm install axios --workspace=apps/public

# Add to a specific package
npm install clsx --workspace=packages/shared

# Add a shared devDependency at root
npm install typescript --save-dev
```

### Running Tests

```bash
# All tests
turbo run test

# Only for a specific app
turbo run test --filter=@cars/public

# Only changed since last commit
turbo run test --filter=[HEAD^1]
```

---

## 8. Package Naming & Imports

All packages use the `@cars/` scope prefix:

```
@cars/types
@cars/api-client
@cars/shared
@cars/ui
@cars/design-system
```

### Importing in Apps

```typescript
// Import shared types
import type { CarResponse, CarFilters } from '@cars/types'

// Import shared utility
import { formatPrice, cn } from '@cars/shared'

// Import shared component
import { DataTable } from '@cars/ui'

// Import design tokens (in tailwind.config.ts)
import { colors, spacing } from '@cars/design-system'
```

### Importing Within a Package

Inside a package, use relative imports only. Never import from another package unless it's listed as a dependency in that package's `package.json`.

```typescript
// GOOD — relative import within the package
import { FuelType } from '../enums'

// BAD — cross-package import without declaring the dependency
import { cn } from '@cars/shared'  // only OK if @cars/shared is in package.json
```

---

## 9. TypeScript Configuration

### Root `tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  }
}
```

### Per-App `tsconfig.json`

Each app extends the root config and adds app-specific settings:

```json
// apps/public/tsconfig.json
{
  "extends": "../../tsconfig.json",
  "compilerOptions": {
    "plugins": [{ "name": "next" }],
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["src/**/*", "next-env.d.ts"],
  "exclude": ["node_modules"]
}
```

```json
// apps/admin/tsconfig.json
{
  "extends": "../../tsconfig.json",
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"]
    }
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules"]
}
```

### Per-Package `tsconfig.json`

```json
// packages/types/tsconfig.json
{
  "extends": "../../tsconfig.json",
  "compilerOptions": {
    "outDir": "./dist",
    "rootDir": "./src"
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

---

## 10. Environment Variables

Each app manages its own environment variables. Never share `.env` files across apps.

### `apps/public/.env.local`
```
NEXT_PUBLIC_API_URL=http://localhost:8080
NEXT_PUBLIC_CDN_URL=http://localhost:4566
NEXTAUTH_SECRET=your-secret-here
NEXTAUTH_URL=http://localhost:3000
```

### `apps/admin/.env.local`
```
VITE_API_URL=http://localhost:8080
VITE_WS_URL=ws://localhost:8080
```

### Turborepo Global Env

In `turbo.json`, list env vars that should invalidate the cache when changed:

```json
{
  "globalEnv": ["NODE_ENV", "NEXT_PUBLIC_API_URL", "VITE_API_URL"]
}
```

---

## 11. Dependency Management

### Rule: Hoist Shared DevDependencies to Root

TypeScript, ESLint, Prettier, Turbo — these are the same version everywhere. Install them at the root to keep everything in sync:

```bash
npm install --save-dev typescript eslint prettier turbo
```

### Rule: App-Specific Runtime Dependencies Stay in the App

React is runtime — Next.js and Vite manage their own React version:

```bash
npm install react react-dom --workspace=apps/public
npm install react react-dom --workspace=apps/admin
```

### Rule: Packages List Their Peer Dependencies

Packages that use React must declare it as `peerDependency`, not `dependency`:

```json
// packages/ui/package.json
{
  "peerDependencies": {
    "react": ">=18.0.0",
    "react-dom": ">=18.0.0"
  }
}
```

This prevents React from being bundled twice.

### Updating Dependencies

```bash
# Update all workspaces
npm update

# Check for outdated packages
npm outdated --workspaces

# Update a specific package across all workspaces
npm update axios --workspaces
```

---

## 12. TODO Tasks

### Monorepo Setup
- [ ] Initialize root `package.json` with workspaces
- [ ] Install and configure Turborepo
- [ ] Create `turbo.json` with build pipeline
- [ ] Create root `tsconfig.json`
- [ ] Create `.gitignore` (include `.turbo/`, `dist/`, `.next/`)

### Shared Packages
- [ ] Scaffold `packages/types` — move all DTOs/enums here
- [ ] Scaffold `packages/api-client` — extract Axios factory
- [ ] Scaffold `packages/shared` — extract format/util functions
- [ ] Scaffold `packages/design-system` — extract token definitions
- [ ] Scaffold `packages/ui` — extract shared components

### Apps
- [ ] Move backend code to `apps/api/`
- [ ] Create `apps/public/` with Next.js setup
- [ ] Create `apps/admin/` with Vite + React setup
- [ ] Wire each app to consume shared packages

### CI/CD
- [ ] Update CI pipeline to use `turbo run build`
- [ ] Configure Turborepo Remote Cache for faster CI
- [ ] Set up per-app deployment triggers (only deploy if that app's output changed)

---

## Reference Links

- [Turborepo Docs](https://turbo.build/repo/docs)
- [npm Workspaces](https://docs.npmjs.com/cli/v9/using-npm/workspaces)
- [Turborepo Caching](https://turbo.build/repo/docs/core-concepts/caching)
- [TypeScript Project References](https://www.typescriptlang.org/docs/handbook/project-references.html)
