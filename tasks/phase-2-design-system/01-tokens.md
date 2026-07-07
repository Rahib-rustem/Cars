# Task: Design Tokens

> Ref: `docs/DESIGN_SYSTEM.md` — Sections 2 & 3
> Estimated time: 2–3 hours
> Prerequisite: `phase-1-foundation/02-shared-packages.md` — `@cars/design-system` scaffold done

---

## 1. Token Files in `packages/design-system/src/tokens/`

### `colors.ts`

- [ ] `primary` scale: 50–900 (blue)
- [ ] `success` scale: 50, 500, 600, 700 (green)
- [ ] `error` scale: 50, 500, 600, 700 (red)
- [ ] `warning` scale: 50, 500, 600 (amber)
- [ ] `info` — alias to primary
- [ ] `gray` scale: 50–900
- [ ] Export as `const colors` with `as const`

### `spacing.ts`

- [ ] Scale: 1 (4px), 2 (8px), 3 (12px), 4 (16px), 5 (20px), 6 (24px), 8 (32px), 10 (40px), 12 (48px), 16 (64px), 20 (80px), 24 (96px)
- [ ] Named aliases: xs=1, sm=2, md=4, lg=6, xl=8, 2xl=12, 3xl=16
- [ ] Export `spacing` and `spacingAliases`

### `typography.ts`

- [ ] `fontFamily.sans`: `['Inter', 'system-ui', 'sans-serif']`
- [ ] `fontFamily.mono`: `['JetBrains Mono', 'Fira Code', 'monospace']`
- [ ] `fontSize`: xs–6xl (12px–60px)
- [ ] `fontWeight`: normal, medium, semibold, bold, extrabold
- [ ] `lineHeight`: tight, snug, normal, relaxed, loose
- [ ] `letterSpacing`: tight, normal, wide, wider, widest

### `shadows.ts`

- [ ] Standard: sm, md, lg, xl, 2xl, inner
- [ ] Semantic: card, card-hover
- [ ] Colored: primary, success, error (for CTA buttons)

### `borderRadius.ts`

- [ ] none, sm (4px), md (8px), lg (12px), xl (16px), 2xl (24px), full (9999px)

### `zIndex.ts`

- [ ] base=0, raised=1, dropdown=1000, sticky=1020, fixed=1030
- [ ] modalBackdrop=1040, modal=1050, popover=1060, toast=1070

### `transitions.ts`

- [ ] duration: fast (150ms), normal (200ms), slow (300ms), verySlow (500ms)
- [ ] easing: default, in, out, spring

---

## 2. Export from `packages/design-system/src/index.ts`

- [ ] Export all token objects: `colors`, `spacing`, `spacingAliases`, `typography`, `shadows`, `borderRadius`, `zIndex`, `transitions`
- [ ] Verify TypeScript types are correct (`as const` on all)

---

## 3. Tailwind Integration (in each app)

### `apps/public/tailwind.config.ts`

- [ ] Import tokens from `@cars/design-system`
- [ ] Extend `theme.colors` with `colors`
- [ ] Extend `theme.spacing` with `spacing`
- [ ] Extend `theme.boxShadow` with `shadows`
- [ ] Extend `theme.borderRadius` with `borderRadius`
- [ ] Extend `theme.fontFamily` with `typography.fontFamily`
- [ ] Extend `theme.fontSize` with `typography.fontSize`
- [ ] Test: `className="bg-primary-500"` renders correct color
- [ ] Test: `className="shadow-card"` renders correct shadow

### `apps/admin/tailwind.config.ts`

- [ ] Same token integration as public app
- [ ] Verify same class names work identically in both apps

---

## 4. CSS Variables (optional but recommended)

- [ ] Add `globals.css` to each app mapping tokens to CSS variables:
  ```css
  :root {
    --color-primary: theme('colors.primary.500');
    --color-bg: theme('colors.gray.50');
    --color-text: theme('colors.gray.900');
    --radius-card: theme('borderRadius.lg');
  }
  ```
- [ ] Enables future dark mode toggle without JS

---

## 5. Verify

- [ ] `packages/design-system` builds with `tsc` — no TypeScript errors
- [ ] `import { colors } from '@cars/design-system'` works in both apps
- [ ] All Tailwind custom classes resolve in both apps
- [ ] No hardcoded hex values in any app code (all via tokens)
