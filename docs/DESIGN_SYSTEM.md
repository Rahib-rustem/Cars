# Design System Guide

> The complete design system for the Cars Sale Platform.
> Covers design tokens, all components, variants, usage patterns, and accessibility.

---

## Table of Contents

1. [Philosophy](#1-philosophy)
2. [Design Tokens](#2-design-tokens)
3. [Tailwind Configuration](#3-tailwind-configuration)
4. [The cn() Utility](#4-the-cn-utility)
5. [Component Library — Form](#5-component-library--form)
6. [Component Library — Display](#6-component-library--display)
7. [Component Library — Feedback](#7-component-library--feedback)
8. [Component Library — Layout](#8-component-library--layout)
9. [Component Library — Navigation](#9-component-library--navigation)
10. [Component Library — Overlay](#10-component-library--overlay)
11. [Component Variants with CVA](#11-component-variants-with-cva)
12. [Accessibility Standards](#12-accessibility-standards)
13. [Responsive Design](#13-responsive-design)
14. [Design Do's and Don'ts](#14-design-dos-and-donts)
15. [TODO Tasks](#15-todo-tasks)

---

## 1. Philosophy

### Two-Layer Architecture

The design system is split into two layers:

```
Layer 1: packages/design-system   ← Design TOKENS (values)
Layer 2: apps/*/src/design-system ← Design COMPONENTS (built with tokens)
```

**Tokens** are raw values: a color is `#3b82f6`, a spacing is `1rem`, a shadow is `0 4px 6px ...`. They don't know about React or Tailwind.

**Components** are React components built from tokens: a `Button` uses the primary token color as its background, the medium spacing token for padding, the medium border-radius token for corners.

This separation means tokens can be updated in one place and all components reflect the change. It also means components can be replaced without touching the token system.

### Key Principles

- **Token-driven** — Never hardcode `#3b82f6` in a component. Always use the token: `bg-primary-500`.
- **Variant system** — Every component supports semantic variants (`variant="success"` not `className="bg-green-500"`).
- **Composable** — Build complex UI by composing small components. A `Card` contains `CardHeader`, `CardBody`, `CardFooter`.
- **Accessible by default** — ARIA labels, keyboard navigation, focus management, contrast ratios are built into every component.
- **Mobile-first** — All components and layouts work on mobile. Desktop is an enhancement.
- **No raw HTML elements** — Use `Button` not `<button>`. Use `Input` not `<input>`. Consistency is enforced at the component level.

---

## 2. Design Tokens

All tokens live in `packages/design-system/src/tokens/`.

### Colors

```typescript
export const colors = {
  // Primary brand — blue
  primary: {
    50:  '#eff6ff',
    100: '#dbeafe',
    200: '#bfdbfe',
    300: '#93c5fd',
    400: '#60a5fa',
    500: '#3b82f6',   // ← Main brand color (buttons, links, accents)
    600: '#2563eb',   // ← Hover state for buttons
    700: '#1d4ed8',   // ← Active/pressed state
    800: '#1e40af',
    900: '#1e3a8a',
  },

  // Success — green
  success: {
    50:  '#f0fdf4',
    500: '#22c55e',   // ← Badges, status indicators
    600: '#16a34a',   // ← Success buttons
    700: '#15803d',
  },

  // Error — red
  error: {
    50:  '#fef2f2',
    500: '#ef4444',   // ← Error badges, destructive actions
    600: '#dc2626',   // ← Error buttons
    700: '#b91c1c',
  },

  // Warning — amber
  warning: {
    50:  '#fffbeb',
    500: '#f59e0b',   // ← Warning states
    600: '#d97706',
  },

  // Info — same as primary (blue)
  info: {
    50:  '#eff6ff',
    500: '#3b82f6',
    600: '#2563eb',
  },

  // Neutral — gray
  gray: {
    50:  '#f9fafb',   // ← Page background
    100: '#f3f4f6',   // ← Input backgrounds, hover states
    200: '#e5e7eb',   // ← Borders, dividers
    300: '#d1d5db',
    400: '#9ca3af',   // ← Placeholder text, disabled states
    500: '#6b7280',   // ← Muted text
    600: '#4b5563',   // ← Secondary text
    700: '#374151',   // ← Body text
    800: '#1f2937',   // ← Headings
    900: '#111827',   // ← High-contrast text
  },
} as const
```

### Spacing Scale

```typescript
export const spacing = {
  // 4px increments
  1: '0.25rem',   // 4px
  2: '0.5rem',    // 8px
  3: '0.75rem',   // 12px
  4: '1rem',      // 16px
  5: '1.25rem',   // 20px
  6: '1.5rem',    // 24px
  8: '2rem',      // 32px
  10: '2.5rem',   // 40px
  12: '3rem',     // 48px
  16: '4rem',     // 64px
  20: '5rem',     // 80px
  24: '6rem',     // 96px
} as const

// Named aliases for common use cases
export const spacingAliases = {
  xs:  spacing[1],   // 4px — tight gaps
  sm:  spacing[2],   // 8px — small gaps
  md:  spacing[4],   // 16px — standard gaps
  lg:  spacing[6],   // 24px — section spacing
  xl:  spacing[8],   // 32px — large sections
  '2xl': spacing[12], // 48px — page sections
  '3xl': spacing[16], // 64px — hero sections
} as const
```

### Typography

```typescript
export const typography = {
  fontFamily: {
    sans: ['Inter', 'system-ui', 'sans-serif'],
    mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
  },
  fontSize: {
    xs:   '0.75rem',    // 12px — captions, labels
    sm:   '0.875rem',   // 14px — secondary text, form labels
    base: '1rem',       // 16px — body text
    lg:   '1.125rem',   // 18px — large body, card titles
    xl:   '1.25rem',    // 20px — h4
    '2xl': '1.5rem',   // 24px — h3
    '3xl': '1.875rem', // 30px — h2
    '4xl': '2.25rem',  // 36px — h1
    '5xl': '3rem',     // 48px — display
    '6xl': '3.75rem',  // 60px — hero display
  },
  fontWeight: {
    normal:   '400',
    medium:   '500',
    semibold: '600',
    bold:     '700',
    extrabold: '800',
  },
  lineHeight: {
    tight:   '1.25',
    snug:    '1.375',
    normal:  '1.5',
    relaxed: '1.625',
    loose:   '2',
  },
  letterSpacing: {
    tight:  '-0.025em',
    normal: '0',
    wide:   '0.025em',
    wider:  '0.05em',
    widest: '0.1em',
  },
} as const
```

### Shadows

```typescript
export const shadows = {
  sm:   '0 1px 2px 0 rgb(0 0 0 / 0.05)',
  md:   '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
  lg:   '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
  xl:   '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
  '2xl': '0 25px 50px -12px rgb(0 0 0 / 0.25)',
  inner: 'inset 0 2px 4px 0 rgb(0 0 0 / 0.05)',

  // Card shadow — used on listing cards and panel cards
  card:       '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
  'card-hover': '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',

  // Colored shadows for primary actions
  primary: '0 10px 15px -3px rgb(59 130 246 / 0.3)',
  success: '0 10px 15px -3px rgb(34 197 94 / 0.3)',
  error:   '0 10px 15px -3px rgb(239 68 68 / 0.3)',
} as const
```

### Border Radius

```typescript
export const borderRadius = {
  none: '0',
  sm:   '0.25rem',   // 4px — tags, small chips
  md:   '0.5rem',    // 8px — inputs, small buttons
  lg:   '0.75rem',   // 12px — cards, modals
  xl:   '1rem',      // 16px — large cards
  '2xl': '1.5rem',  // 24px — modals, sheets
  full: '9999px',    // — pills, avatars, circular buttons
} as const
```

### Z-Index

```typescript
export const zIndex = {
  base:          0,
  raised:        1,
  dropdown:   1000,    // Dropdowns, select menus
  sticky:     1020,    // Sticky headers
  fixed:      1030,    // Fixed navbar
  modalBackdrop: 1040, // Modal overlay
  modal:      1050,    // Modal content
  popover:    1060,    // Tooltips, popovers
  toast:      1070,    // Toast notifications (top layer)
} as const
```

### Transitions

```typescript
export const transitions = {
  duration: {
    fast:   '150ms',   // Hover states, icon rotations
    normal: '200ms',   // Button presses, focus rings
    slow:   '300ms',   // Modals, drawers, page transitions
    verySlow: '500ms', // Skeleton shimmer
  },
  easing: {
    default: 'cubic-bezier(0.4, 0, 0.2, 1)',    // Most transitions
    in:      'cubic-bezier(0.4, 0, 1, 1)',        // Elements entering screen
    out:     'cubic-bezier(0, 0, 0.2, 1)',         // Elements leaving screen
    spring:  'cubic-bezier(0.34, 1.56, 0.64, 1)', // Bouncy popups
  },
} as const
```

---

## 3. Tailwind Configuration

Install tokens into Tailwind so every token becomes a Tailwind class:

```typescript
// tailwind.config.ts (in each app)
import type { Config } from 'tailwindcss'
import { colors, spacing, shadows, borderRadius, typography } from '@cars/design-system'

export default {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors,
      spacing,
      boxShadow: shadows,
      borderRadius,
      fontFamily: typography.fontFamily,
      fontSize: typography.fontSize,
      fontWeight: typography.fontWeight,
      lineHeight: typography.lineHeight,
    },
  },
  plugins: [],
} satisfies Config
```

Once configured, use tokens as Tailwind classes:

```tsx
// Using token-based classes (correct)
<div className="bg-primary-500 text-white shadow-card rounded-lg p-4">

// Using hardcoded values (wrong — don't do this)
<div className="bg-[#3b82f6] text-white shadow-[0_1px_3px_rgb(0,0,0,0.1)] rounded-[12px] p-[16px]">
```

---

## 4. The cn() Utility

`cn()` merges Tailwind classes intelligently, resolving conflicts. Always use it in components.

```typescript
// packages/shared/src/cn.ts
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}
```

```tsx
// Usage in components
import { cn } from '@cars/shared'

function Button({ className, isActive, ...props }) {
  return (
    <button
      className={cn(
        // Base styles (always applied)
        'rounded-lg px-4 py-2 text-sm font-medium transition-all duration-200',
        // Conditional styles
        isActive ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700',
        // External className override (always last)
        className
      )}
      {...props}
    />
  )
}
```

**Why `cn()` instead of template literals:**

```tsx
// BAD — string concatenation doesn't resolve conflicts
className={`px-4 ${size === 'lg' ? 'px-6' : ''}`}
// Result: "px-4 px-6" — both padding classes applied, browser picks last one unpredictably

// GOOD — cn() resolves conflicts
className={cn('px-4', size === 'lg' && 'px-6')}
// Result: "px-6" — tailwind-merge knows to drop px-4 when px-6 is present
```

---

## 5. Component Library — Form

### Button

The most-used component. Every clickable action in the app uses `Button`.

```tsx
// Variants
<Button variant="primary">Create Listing</Button>
<Button variant="secondary">Cancel</Button>
<Button variant="outline">View Details</Button>
<Button variant="ghost">Close</Button>
<Button variant="danger">Delete Listing</Button>
<Button variant="success">Approve</Button>
<Button variant="link">Learn more</Button>

// Sizes
<Button size="sm">Small</Button>
<Button size="md">Medium (default)</Button>
<Button size="lg">Large</Button>
<Button size="xl">Extra Large (CTAs)</Button>

// States
<Button isLoading>Saving...</Button>
<Button disabled>Disabled</Button>
<Button fullWidth>Full Width</Button>

// With icons
<Button leftIcon={<PlusIcon />}>Add Car</Button>
<Button rightIcon={<ArrowRightIcon />}>Continue</Button>

// As link (renders <a> tag)
<Button href="/listings">Browse Listings</Button>
<Button href="/dashboard" variant="outline">My Dashboard</Button>
```

**Props:**
| Prop | Type | Default | Notes |
|---|---|---|---|
| `variant` | `primary \| secondary \| outline \| ghost \| danger \| success \| link` | `primary` | |
| `size` | `sm \| md \| lg \| xl` | `md` | |
| `isLoading` | `boolean` | `false` | Shows spinner, disables click |
| `disabled` | `boolean` | `false` | |
| `fullWidth` | `boolean` | `false` | `w-full` |
| `leftIcon` | `ReactNode` | — | |
| `rightIcon` | `ReactNode` | — | |
| `href` | `string` | — | Renders as Next.js `<Link>` |
| `className` | `string` | — | Extends base styles |

---

### Input

```tsx
// Basic
<Input label="Car Make" placeholder="e.g. Toyota" />

// Required with error
<Input
  label="Price"
  type="number"
  required
  error="Price is required"
/>

// With helper text
<Input
  label="VIN"
  helperText="17-character vehicle identification number"
  maxLength={17}
/>

// With icon
<Input
  label="Search"
  leftElement={<SearchIcon className="w-4 h-4 text-gray-400" />}
  placeholder="Search by make, model..."
/>

// Password (auto-toggles visibility)
<Input label="Password" type="password" />

// Disabled
<Input label="Listing ID" value="CAR-12345" disabled />
```

**Props:**
| Prop | Type | Notes |
|---|---|---|
| `label` | `string` | Shown above input |
| `error` | `string` | Shown below input in red |
| `helperText` | `string` | Shown below input in gray |
| `leftElement` | `ReactNode` | Icon/prefix inside input |
| `rightElement` | `ReactNode` | Icon/suffix inside input |
| `required` | `boolean` | Adds red asterisk to label |
| `disabled` | `boolean` | |

---

### Select

```tsx
const fuelTypes = [
  { value: 'GASOLINE', label: 'Gasoline' },
  { value: 'DIESEL', label: 'Diesel' },
  { value: 'ELECTRIC', label: 'Electric' },
  { value: 'HYBRID', label: 'Hybrid' },
  { value: 'PLUG_IN_HYBRID', label: 'Plug-in Hybrid' },
  { value: 'LPG', label: 'LPG' },
  { value: 'CNG', label: 'CNG' },
]

<Select
  label="Fuel Type"
  options={fuelTypes}
  placeholder="Select fuel type"
  required
  error={errors.fuelType?.message}
/>
```

---

### Textarea

```tsx
<Textarea
  label="Description"
  placeholder="Describe the vehicle condition, features, history..."
  rows={5}
  maxLength={4000}
  helperText="Up to 4000 characters"
  error={errors.description?.message}
/>
```

---

### Checkbox

```tsx
<Checkbox label="I agree to the terms and conditions" required />

<Checkbox
  label="Email me when my listing is approved"
  description="We'll notify you at your registered email address"
/>
```

---

### CheckboxGroup

```tsx
const features = [
  { value: 'leather_seats', label: 'Leather Seats' },
  { value: 'sunroof', label: 'Sunroof' },
  { value: 'gps', label: 'GPS Navigation' },
  { value: 'backup_camera', label: 'Backup Camera' },
]

<CheckboxGroup
  label="Features"
  options={features}
  value={selectedFeatures}
  onChange={setSelectedFeatures}
/>
```

---

### Radio / RadioGroup

```tsx
<RadioGroup
  label="Condition"
  options={[
    { value: 'NEW', label: 'New', description: 'Never registered' },
    { value: 'USED', label: 'Used', description: 'Previously owned' },
    { value: 'CERTIFIED_PRE_OWNED', label: 'Certified Pre-Owned', description: 'Manufacturer certified' },
  ]}
  value={condition}
  onChange={setCondition}
/>
```

---

### RangeSlider

```tsx
<RangeSlider
  label="Price Range"
  min={0}
  max={200000}
  step={1000}
  value={[priceMin, priceMax]}
  onChange={([min, max]) => {
    setPriceMin(min)
    setPriceMax(max)
  }}
  formatValue={(v) => formatPrice(v)}
/>
```

---

### SearchInput

```tsx
<SearchInput
  placeholder="Search by make, model, or keyword..."
  value={query}
  onChange={setQuery}
  onClear={() => setQuery('')}
  isLoading={isSearching}
/>
```

---

### PhoneInput

```tsx
<PhoneInput
  label="Phone Number"
  defaultCountry="AZ"
  value={phone}
  onChange={setPhone}
  error={errors.phone?.message}
/>
```

---

### Switch

```tsx
<Switch
  label="Available for test drive"
  checked={testDrive}
  onChange={setTestDrive}
/>
```

---

### Stepper

Step-by-step form wizard indicator.

```tsx
<Stepper
  steps={[
    { label: 'Vehicle Info' },
    { label: 'Specs & Features' },
    { label: 'Photos & Video' },
    { label: 'Pricing' },
    { label: 'Review' },
  ]}
  currentStep={2}
/>
```

---

## 6. Component Library — Display

### Card

```tsx
import { Card, CardHeader, CardBody, CardFooter } from '@/design-system'

// Standard card
<Card>
  <CardHeader>
    <h3 className="text-lg font-semibold">2022 Toyota Corolla</h3>
  </CardHeader>
  <CardBody>
    <p className="text-gray-600">45,000 km · Gasoline · Automatic</p>
  </CardBody>
  <CardFooter>
    <span className="text-2xl font-bold text-primary-600">$18,500</span>
    <Button size="sm">View Details</Button>
  </CardFooter>
</Card>

// Elevated card (hover shadow)
<Card variant="elevated" hover>
  <CardBody>Listing content</CardBody>
</Card>

// No padding (for images)
<Card padding="none">
  <img src={car.imageUrl} className="w-full h-48 object-cover rounded-t-lg" />
  <CardBody>Car details</CardBody>
</Card>
```

**Variants:** `default` (border), `elevated` (shadow), `outlined` (thick border), `ghost` (transparent)

---

### Badge

```tsx
// Status badges
<Badge variant="success">Active</Badge>
<Badge variant="error">Rejected</Badge>
<Badge variant="warning">Pending Review</Badge>
<Badge variant="info">New</Badge>
<Badge variant="default">Archived</Badge>

// Car-specific
<Badge variant="primary" outlined>2022</Badge>
<Badge variant="info">Electric</Badge>
<Badge variant="success" icon={<CheckIcon />}>Verified Dealer</Badge>

// Promotion badges
<Badge variant="vip">VIP Listing</Badge>
<Badge variant="premium">Premium</Badge>

// Dismissible filter chip
<Badge
  variant="primary"
  dismissible
  onDismiss={() => removeFilter('make', 'Toyota')}
>
  Toyota
</Badge>
```

---

### Avatar

```tsx
// From image
<Avatar src={dealer.logoUrl} alt={dealer.companyName} size="md" />

// Fallback to initials
<Avatar name="John Smith" size="lg" />

// With status indicator
<Avatar src={user.avatar} status="online" />
```

**Sizes:** `xs` (24px), `sm` (32px), `md` (40px), `lg` (48px), `xl` (64px), `2xl` (96px)

---

### DataTable

```tsx
const columns = [
  {
    key: 'make',
    header: 'Make',
    sortable: true,
    render: (car) => car.make,
  },
  {
    key: 'price',
    header: 'Price',
    sortable: true,
    render: (car) => formatPrice(car.price),
  },
  {
    key: 'status',
    header: 'Status',
    render: (car) => <Badge variant={statusVariant[car.status]}>{car.status}</Badge>,
  },
  {
    key: 'actions',
    header: '',
    render: (car) => (
      <HStack gap={2}>
        <Button size="sm" variant="ghost" href={`/listings/${car.id}`}>View</Button>
        <Button size="sm" variant="ghost" onClick={() => openEdit(car)}>Edit</Button>
      </HStack>
    ),
  },
]

<DataTable
  columns={columns}
  data={cars.content}
  totalCount={cars.totalElements}
  page={page}
  pageSize={size}
  onPageChange={setPage}
  isLoading={isLoading}
  emptyMessage="No car listings found"
/>
```

---

### Accordion

```tsx
<Accordion>
  <AccordionItem title="Engine & Performance">
    <p>Engine: 2.0L 4-cylinder, 150 HP</p>
    <p>Transmission: 6-speed automatic</p>
  </AccordionItem>
  <AccordionItem title="Safety Features">
    <ul>
      <li>Forward collision warning</li>
      <li>Lane departure alert</li>
    </ul>
  </AccordionItem>
</Accordion>
```

---

### Tabs

```tsx
<Tabs
  tabs={[
    { id: 'details', label: 'Details', content: <CarDetails car={car} /> },
    { id: 'specs', label: 'Specs', content: <CarSpecs car={car} /> },
    { id: 'media', label: 'Photos & Video', content: <CarMedia car={car} /> },
  ]}
  defaultTab="details"
/>
```

---

### Pagination

```tsx
<Pagination
  currentPage={page}
  totalPages={cars.totalPages}
  onPageChange={setPage}
  showFirstLast
/>
```

---

### Tag

```tsx
<Tag>Sedan</Tag>
<Tag onRemove={() => removeTag('Sedan')}>Sedan</Tag>
<Tag variant="primary">SUV</Tag>
```

---

### FilterPills (status filters)

| Before (until 2026-11-23) | Now |
|---|---|
| `flex-wrap` at every width: on a phone the 8 listing statuses / 8 inquiry stages wrapped into 3–4 ragged rows of different-width pills (118px tall) | Below `sm`: one row (34px), scrolls sideways with the scrollbar hidden, every pill `shrink-0 whitespace-nowrap`; `sm+` wraps as before. Used by Elanlarım, Sorğular, buyer Kabinet, stats periods, bulk-price modal |

## 7. Component Library — Feedback

### Alert

```tsx
<Alert variant="success" title="Listing Submitted">
  Your listing is pending review. We'll notify you within 24 hours.
</Alert>

<Alert variant="error" title="Upload Failed" dismissible onDismiss={() => setError(null)}>
  Image upload failed. Maximum size is 10MB.
</Alert>

<Alert variant="warning">
  Your listing expires in 3 days. Renew to keep it visible.
</Alert>

// Two-line body: pass your own <p>s — the body wrapper is a <div> (was a <p> until 2026-11-23,
// which made <p> inside <p> and a React hydration error on /account/profile).
<Alert variant="warning">
  <p>First line</p>
  <p className="mt-1">Second line</p>
</Alert>

<Alert variant="info">
  Add more photos to get 3x more inquiries.
</Alert>
```

---

### Loading

```tsx
// Inline spinner
<Loading size="sm" />
<Loading size="md" />
<Loading size="lg" />

// With text
<Loading>Loading listings...</Loading>

// Fullscreen overlay
<Loading fullscreen>Processing your listing...</Loading>
```

---

### Skeleton

**Cabinet loading after login (2026-11-23, mobile audit, filmed every 250 ms):**

| Before | Now |
|---|---|
| `/dashboard`: AuthGuard showed a generic `PageSkeleton`; then the "Kabinet / Menyu" row and breadcrumb popped in with a **different** skeleton (`DashboardSkeleton`), then content — two layout jumps | `DashboardShell` passes `DashboardShellSkeleton`: the real shell frame (Kabinet row, Menyu-sized box, sidebar column on lg) around the skeleton the page's own view shows (`pageSkeletonFor(pathname)`) — one continuous skeleton until content |
| `AuthGuard` returned `null` while redirecting (no session → login, wrong role → own cabinet): a blank page | It keeps the placeholder up until the redirect lands |
| `AccountView`: a dealer on `/account` saw a blank page while being sent to `/dashboard/account` | Shows `AccountFormSkeleton` (that page's skeleton) meanwhile |

Not changed, on purpose: before hydration the header renders the guest state for a frame (see `AuthContext` — the root layout reads no cookies so the shell stays statically cacheable; SEO/TTFB). On `next dev` that frame is long; in production it is one paint.


Always wrap data-fetching components with skeleton equivalents:

```tsx
// Loading state
if (isLoading) return (
  <div className="space-y-4">
    {Array.from({ length: 3 }).map((_, i) => (
      <Card key={i} padding="none">
        <Skeleton className="h-48 w-full rounded-t-lg" />
        <div className="p-4 space-y-2">
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-6 w-1/4 mt-2" />
        </div>
      </Card>
    ))}
  </div>
)

// Loaded state
return <CarGrid cars={cars} />
```

---

### Toast

```tsx
// Use the toast context
const { toast } = useToast()

// Success notification
toast.success('Listing created successfully!')

// Error notification
toast.error('Failed to save. Please try again.')

// Warning
toast.warning('Your session expires in 5 minutes.')

// Info
toast.info('3 new inquiries received.')

// Custom duration
toast.success('Saved!', { duration: 2000 })

// Persistent (requires manual dismissal)
toast.error('Connection lost. Reconnecting...', { duration: Infinity })
```

---

### EmptyState

```tsx
<EmptyState
  icon={<CarIcon className="w-12 h-12" />}
  title="No listings found"
  description="Try adjusting your filters or be the first to list in this area."
  action={
    <Button href="/create">Create a Listing</Button>
  }
/>
```

---

### Progress

```tsx
// Upload progress
<Progress value={uploadPercent} max={100} label="Uploading photos..." />

// Color variants
<Progress value={75} variant="success" />
<Progress value={45} variant="warning" />
<Progress value={20} variant="error" />
```

---

## 8. Component Library — Layout

### Container

```tsx
// Standard page container
<Container>
  <h1>Browse Cars</h1>
  <CarGrid cars={cars} />
</Container>

// Narrow (forms, auth pages)
<Container size="sm">
  <LoginForm />
</Container>

// Full width (hero sections)
<Container size="full">
  <HeroSection />
</Container>
```

**Sizes:**
| Size | Max Width | Use Case |
|---|---|---|
| `sm` | 640px | Auth forms, articles |
| `md` | 768px | Narrow content |
| `lg` | 1280px | Standard pages (default) |
| `xl` | 1536px | Wide dashboards |
| `full` | 100% | Hero sections, maps |

---

### Grid

```tsx
// Listings grid
<Grid cols={3} gap={6}>
  {cars.map(car => <CarCard key={car.id} car={car} />)}
</Grid>

// 4-column (desktop) — auto-responsive
<Grid cols={4} gap={4}>
  {dealers.map(d => <DealerCard key={d.id} dealer={d} />)}
</Grid>
```

**Responsive behavior:**
```
cols={4}: mobile=1col, sm=2col, lg=4col
cols={3}: mobile=1col, sm=2col, lg=3col
cols={2}: mobile=1col, md=2col
```

---

### Stack / HStack / VStack

```tsx
// Vertical stack
<VStack gap={4}>
  <Input label="Make" />
  <Input label="Model" />
  <Input label="Year" />
</VStack>

// Horizontal stack — buttons row
<HStack gap={3} justify="end">
  <Button variant="secondary">Cancel</Button>
  <Button variant="primary">Save Listing</Button>
</HStack>

// Centered hero content
<VStack gap={6} align="center" className="py-20">
  <h1 className="text-5xl font-bold">Find Your Perfect Car</h1>
  <p className="text-xl text-gray-600">Search 10,000+ listings</p>
  <Button size="xl">Browse Listings</Button>
</VStack>
```

---

## 9. Component Library — Navigation

### Breadcrumb

```tsx
<Breadcrumb
  items={[
    { label: 'Home', href: '/' },
    { label: 'Cars', href: '/elanlar' },
    { label: '2022 Toyota Corolla' },  // current page — no href
  ]}
/>
```

---

### Dropdown

```tsx
<Dropdown
  trigger={<Button variant="outline" rightIcon={<ChevronDownIcon />}>Sort by</Button>}
  items={[
    { label: 'Newest First', onClick: () => setSort('createdAt,desc') },
    { label: 'Price: Low to High', onClick: () => setSort('price,asc') },
    { label: 'Price: High to Low', onClick: () => setSort('price,desc') },
    { label: 'Mileage: Low to High', onClick: () => setSort('mileage,asc') },
  ]}
/>
```

---

## 10. Component Library — Overlay

### Modal

```tsx
const [open, setOpen] = useState(false)

<Button onClick={() => setOpen(true)}>Send Inquiry</Button>

<Modal
  isOpen={open}
  onClose={() => setOpen(false)}
  title="Contact Dealer"
  size="md"
  footer={
    <HStack gap={3} justify="end">
      <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
      <Button type="submit" form="inquiry-form" isLoading={isSubmitting}>Send Message</Button>
    </HStack>
  }
>
  <InquiryForm id="inquiry-form" carId={car.id} onSuccess={() => setOpen(false)} />
</Modal>
```

**Sizes:** `sm` (384px), `md` (512px), `lg` (640px), `xl` (768px), `full` (fullscreen)

---

## 11. Component Variants with CVA

`class-variance-authority` (CVA) is the pattern for defining component variants in a type-safe way. Every component with multiple variants should use it.

```typescript
// components/Button/Button.tsx
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@cars/shared'

const buttonVariants = cva(
  // Base styles (always applied)
  'inline-flex items-center justify-center font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed',
  {
    variants: {
      variant: {
        primary:   'bg-primary-600 text-white hover:bg-primary-700 focus:ring-primary-500 shadow-primary',
        secondary: 'bg-gray-100 text-gray-700 hover:bg-gray-200 focus:ring-gray-400',
        outline:   'border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 focus:ring-primary-500',
        ghost:     'text-gray-700 hover:bg-gray-100 focus:ring-gray-400',
        danger:    'bg-error-600 text-white hover:bg-error-700 focus:ring-error-500 shadow-error',
        success:   'bg-success-600 text-white hover:bg-success-700 focus:ring-success-500 shadow-success',
        link:      'text-primary-600 hover:text-primary-700 underline-offset-4 hover:underline',
      },
      size: {
        sm:  'text-sm px-3 py-1.5 h-8',
        md:  'text-sm px-4 py-2 h-10',
        lg:  'text-base px-5 py-2.5 h-11',
        xl:  'text-lg px-6 py-3 h-14',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  isLoading?: boolean
  fullWidth?: boolean
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
  href?: string
}

export function Button({
  variant,
  size,
  isLoading,
  fullWidth,
  leftIcon,
  rightIcon,
  href,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  const classes = cn(
    buttonVariants({ variant, size }),
    fullWidth && 'w-full',
    className
  )

  if (href) {
    return (
      <Link href={href} className={classes}>
        {leftIcon && <span className="mr-2">{leftIcon}</span>}
        {children}
        {rightIcon && <span className="ml-2">{rightIcon}</span>}
      </Link>
    )
  }

  return (
    <button className={classes} disabled={disabled || isLoading} {...props}>
      {isLoading && <Spinner className="mr-2 h-4 w-4 animate-spin" />}
      {leftIcon && !isLoading && <span className="mr-2">{leftIcon}</span>}
      {children}
      {rightIcon && <span className="ml-2">{rightIcon}</span>}
    </button>
  )
}
```

---

## 12. Accessibility Standards

All components comply with WCAG 2.1 AA:

### Color Contrast
- Body text on white background: minimum 4.5:1 ratio
- Large text (18px+ or 14px bold): minimum 3:1 ratio
- `gray-700` on white = 6.08:1 ✅
- `gray-500` on white = 3.28:1 ✅ (use only for supplementary text)
- `primary-600` on white = 4.56:1 ✅

### Focus Management
- Every interactive element has a visible focus ring: `focus:ring-2 focus:ring-primary-500 focus:ring-offset-2`
- Modals trap focus — Tab cycles within the modal only
- Closing a modal returns focus to the trigger element
- Skip-to-content link at the top of every page

### ARIA Patterns
```tsx
// Buttons with no text label need aria-label
<Button variant="ghost" aria-label="Close dialog">
  <XIcon />
</Button>

// Icons used as decoration must be hidden from screen readers
<Button>
  <SearchIcon aria-hidden="true" />
  Search
</Button>

// Form inputs must have visible labels (never just placeholder)
<Input label="Email Address" placeholder="you@example.com" />

// Error messages must be linked to their input
<Input
  label="Email"
  error="Please enter a valid email"
  aria-describedby="email-error"
/>

// Modal must have a title
<Modal title="Confirm Delete" isOpen={open} onClose={onClose}>
  ...
</Modal>

// A button that is a choice (chip, card, year, city) says whether it is chosen — colour alone
// is invisible to a screen reader
<Button aria-pressed={selected} onClick={() => onChange(option)}>{option.name}</Button>
```

**Selection buttons (2026-11-26).** In the create-listing form every choice button carries
`aria-pressed`: `ChipPicker` (market, fuel, drivetrain, transmission), `ExtrasPicker`, `BodyTypeMenu`,
`GenerationPicker`, `ModificationPicker`, `ModelYearMenu`, `CityGridPicker`, `ColorMenu`.
Before, only `ColorMenu` did — the others showed the choice by colour only, and e2e tests had to read
CSS classes (finding R5 of the real-data create-listing e2e).

### Keyboard Navigation
- `Tab` / `Shift+Tab`: Navigate between focusable elements
- `Enter` / `Space`: Activate buttons
- `Escape`: Close modals, dropdowns, popovers
- `Arrow keys`: Navigate within select menus, radio groups, tabs

### Touch Targets
- Minimum tap target: 44×44px on mobile
- All `Button` sizes meet this (sm = 32px is the exception, only use in dense admin tables)

---

## 13. Responsive Design

### Breakpoints (mobile-first)

```
Default (< 640px)  — Mobile: single-column, full-width
sm:  (≥ 640px)     — Large mobile / small tablet
md:  (≥ 768px)     — Tablet portrait
lg:  (≥ 1024px)    — Tablet landscape / small desktop
xl:  (≥ 1280px)    — Desktop
2xl: (≥ 1536px)    — Wide desktop
```

### Grid Breakdowns

```tsx
// Car listing grid
<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-6">

// Listing detail — specs grid
<div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">

// Search + Results layout
<div className="flex flex-col lg:flex-row gap-6">
  <aside className="w-full lg:w-72 flex-shrink-0">
    <SearchFilters />
  </aside>
  <main className="flex-1 min-w-0">
    <CarGrid />
  </main>
</div>
```

### Typography Scale

```tsx
// Page title
<h1 className="text-3xl md:text-4xl lg:text-5xl font-bold">

// Section header
<h2 className="text-2xl md:text-3xl font-semibold">

// Card title
<h3 className="text-lg md:text-xl font-semibold">

// Price
<span className="text-2xl md:text-3xl font-bold text-primary-600">
```

---

## 14. Design Do's and Don'ts

### Do's

```tsx
// ✅ Use semantic variant names
<Badge variant="success">Active</Badge>

// ✅ Always use design tokens
<h2 className="text-3xl font-bold text-gray-900">

// ✅ Accept className for extensibility
function MyComponent({ className, ...props }) {
  return <div className={cn('base-styles', className)} {...props} />
}

// ✅ Compose using sub-components
<Card>
  <CardHeader>Title</CardHeader>
  <CardBody>Content</CardBody>
</Card>

// ✅ Always show loading state
if (isLoading) return <CarCardSkeleton />
return <CarCard car={car} />

// ✅ Always show empty state
if (!cars.length) return <EmptyState title="No cars found" />
return <CarGrid cars={cars} />

// ✅ Use the Button component for links
<Button href="/elanlar/123">View Details</Button>
```

### Don'ts

```tsx
// ❌ Hardcoded colors
<div className="text-[#374151] bg-[#f3f4f6]">

// ❌ Hardcoded pixel values
<div className="w-[320px] h-[48px] rounded-[12px]">

// ❌ Raw HTML interactive elements
<button onClick={...}>  // Use <Button>
<a href="...">          // Use <Button href="...">
<input type="text" />   // Use <Input>

// ❌ Inline styles
<div style={{ color: '#374151', fontSize: 16 }}>

// ❌ String concatenation for classes
className={`btn ${isActive ? 'btn-active' : ''}`}  // Use cn()

// ❌ Skip accessibility
<div onClick={handleClick}>  // Not keyboard accessible — use <button>

// ❌ Arbitrary one-off styling
// Don't create a component that looks slightly different from existing ones.
// Instead, add a new variant to the existing component.
```

---

## 15. TODO Tasks

### Package Setup
- [ ] Create `packages/design-system/` with all token files
- [ ] Configure tokens to export from `index.ts`
- [ ] Import tokens into each app's `tailwind.config.ts`

### Component Development (Public App)
- [ ] Button (all variants, sizes, loading, icon support)
- [ ] Input (with error, helper text, icon elements, password toggle)
- [ ] Select (options, error, placeholder)
- [ ] Textarea (with character counter)
- [ ] Checkbox / CheckboxGroup
- [ ] Radio / RadioGroup
- [ ] RangeSlider (for price/year filters)
- [ ] SearchInput (debounced)
- [ ] PhoneInput
- [ ] Switch
- [ ] Stepper
- [ ] Card (variants, sub-components)
- [ ] Badge (all variants including promotion)
- [ ] Avatar (image + initials fallback)
- [ ] DataTable (sortable, paginated)
- [ ] Accordion
- [ ] Tabs
- [ ] Pagination
- [ ] Tag (with remove)
- [ ] Alert (all variants, dismissible)
- [ ] Loading (spinner, fullscreen)
- [ ] Skeleton (shapes for all major components)
- [ ] Toast (hook + provider + variants)
- [ ] EmptyState
- [ ] Progress
- [ ] Container (sizes)
- [ ] Grid (responsive)
- [ ] Stack / HStack / VStack
- [ ] Breadcrumb
- [ ] Dropdown
- [ ] Modal (sizes, footer, focus trap)

### Quality
- [ ] Ensure all components accept `className` prop
- [ ] Ensure all interactive components have ARIA attributes
- [ ] Test keyboard navigation on all components
- [ ] Verify color contrast ratios (use Chrome DevTools)
- [ ] Add Skeleton for every data-displaying component
