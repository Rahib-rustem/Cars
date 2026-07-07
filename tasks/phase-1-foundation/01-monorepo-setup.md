# Task: Monorepo Setup

> Ref: `docs/MONOREPO.md`
> Estimated time: 2–3 hours

---

## 1. Root Workspace

- [ ] Create root `package.json` with `"workspaces": ["apps/*", "packages/*"]`
- [ ] Set `"private": true`, `"engines": { "node": ">=18.0.0" }`
- [ ] Add root-level scripts: `dev`, `build`, `lint`, `test`, `clean`
- [ ] Set `"packageManager": "npm@10.0.0"`

## 2. Turborepo

- [ ] Install turbo: `npm install turbo --save-dev`
- [ ] Create `turbo.json` with pipeline:
  - `build` — `dependsOn: ["^build"]`, outputs `dist/**`, `.next/**`
  - `dev` — `cache: false`, `persistent: true`
  - `lint` — `dependsOn: ["^lint"]`
  - `test` — `dependsOn: ["^build"]`
  - `clean` — `cache: false`
- [ ] Add `globalEnv` array for env vars that invalidate cache
- [ ] Verify `turbo run build` resolves dependency order correctly

## 3. Root TypeScript Config

- [ ] Create root `tsconfig.json` with shared compiler options:
  - `"strict": true`
  - `"target": "ES2022"`
  - `"moduleResolution": "bundler"`
  - `"esModuleInterop": true`
  - `"skipLibCheck": true`
  - `"declaration": true`
  - `"declarationMap": true`

## 4. Root ESLint Config

- [ ] Install `eslint`, `@typescript-eslint/eslint-plugin`, `@typescript-eslint/parser`
- [ ] Create root `.eslintrc.js` or `eslint.config.js`
- [ ] Rules: no `any` warning, no unused vars, import order
- [ ] Add per-app overrides in each app's `.eslintrc`

## 5. Root Prettier Config

- [ ] Create `.prettierrc`:
  ```json
  {
    "semi": false,
    "singleQuote": true,
    "trailingComma": "all",
    "printWidth": 100,
    "tabWidth": 2
  }
  ```
- [ ] Add `.prettierignore` (node_modules, dist, .next, build)

## 6. Git Setup

- [ ] Create root `.gitignore`:
  - `node_modules/`, `.turbo/`, `dist/`, `build/`, `.next/`
  - `.env.local`, `.env.*.local`
  - `*.log`, `.DS_Store`
- [ ] Verify existing backend `.gitignore` still works after restructure

## 7. Environment Variable Files

- [ ] Document required env vars for each app in `docs/MONOREPO.md` (already exists)
- [ ] Create `.env.example` at root listing all required vars (no values)
- [ ] Each app gets its own `.env.local` (never committed)

## 8. Apps Directory Scaffold

- [ ] Create `apps/` directory
- [ ] Move or reference existing `backend/` — either:
  - Keep as `backend/` (simplest — no disruption)
  - Or move to `apps/api/` (cleaner monorepo)
- [ ] Create placeholder `apps/public/` folder
- [ ] Create placeholder `apps/admin/` folder

## 9. Packages Directory Scaffold

- [ ] Create `packages/` directory with subfolders:
  - `packages/types/`
  - `packages/api-client/`
  - `packages/shared/`
  - `packages/design-system/`
  - `packages/ui/`

## 10. Verify

- [ ] `npm install` at root installs all workspace dependencies
- [ ] `turbo run build` completes without errors (even on empty packages)
- [ ] `turbo run dev` starts all apps concurrently
- [ ] TypeScript can resolve `@cars/*` package imports
