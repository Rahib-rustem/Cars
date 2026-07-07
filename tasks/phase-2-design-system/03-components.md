# Task: UI Components

> Ref: `docs/DESIGN_SYSTEM.md` — Sections 5–10
> Estimated time: 8–12 hours
> Prerequisite: `01-tokens.md` and `02-icons.md` complete

---

## Setup

- [ ] Install `class-variance-authority` (CVA), `clsx`, `tailwind-merge` in `packages/design-system`
- [ ] Verify `cn()` utility is available from `@cars/shared`
- [ ] All components live in `packages/design-system/src/components/`
- [ ] All components exported from `packages/design-system/src/index.ts`

---

## Form Components

### Button

- [ ] Variants: `primary`, `secondary`, `outline`, `ghost`, `danger`, `success`, `link`
- [ ] Sizes: `sm` (h-8), `md` (h-10), `lg` (h-11), `xl` (h-14)
- [ ] Props: `isLoading`, `disabled`, `fullWidth`, `leftIcon`, `rightIcon`, `href`
- [ ] When `href` provided: renders as `<a>` (or Next.js `<Link>` via polymorphic pattern)
- [ ] Loading state: spinner replaces leftIcon, disables click
- [ ] Focus ring on all variants
- [ ] Defined with CVA — not hardcoded strings

### Input

- [ ] Props: `label`, `error`, `helperText`, `leftElement`, `rightElement`, `required`
- [ ] Auto password toggle (eye icon) when `type="password"`
- [ ] Error state: red border + red helper text
- [ ] Required: asterisk after label
- [ ] `aria-describedby` wired to error/helper text id

### Select

- [ ] Props: `label`, `options: {value, label}[]`, `placeholder`, `error`, `helperText`, `required`
- [ ] Consistent styling with Input
- [ ] Error state same as Input

### Textarea

- [ ] Props: `label`, `error`, `helperText`, `maxLength`, `rows`
- [ ] Character counter shown when `maxLength` provided
- [ ] Resize: vertical only (`resize-y`)

### Checkbox

- [ ] Props: `label`, `description`, `error`
- [ ] Custom styled checkbox (not native `<input type="checkbox">` appearance)
- [ ] Accessible: label wraps input

### CheckboxGroup

- [ ] Props: `label`, `options: {value, label}[]`, `value: string[]`, `onChange`

### Radio / RadioGroup

- [ ] Radio: `name`, `value`, `label`, `description`
- [ ] RadioGroup: `label`, `options: {value, label, description?}[]`, `value`, `onChange`

### Switch

- [ ] Toggle on/off
- [ ] Props: `label`, `checked`, `onChange`, `disabled`
- [ ] Smooth CSS transition

### RangeSlider

- [ ] Dual-handle range (min/max)
- [ ] Props: `label`, `min`, `max`, `step`, `value: [number, number]`, `onChange`, `formatValue`
- [ ] Used in price/year filter

### SearchInput

- [ ] Debounced (300ms default)
- [ ] Clear button (X icon) when value present
- [ ] `isLoading` prop shows spinner inside
- [ ] Props: `value`, `onChange`, `onClear`, `placeholder`, `isLoading`

### Stepper

- [ ] Step indicator for multi-step forms
- [ ] Props: `steps: {label}[]`, `currentStep: number`
- [ ] Shows: completed (check), current (highlighted), upcoming (gray)

---

## Display Components

### Card

- [ ] Sub-components: `Card`, `CardHeader`, `CardBody`, `CardFooter`
- [ ] Variants: `default` (border), `elevated` (shadow), `outlined` (thick border), `ghost`
- [ ] Props: `padding` (none/sm/md/lg), `hover` (hover shadow), `variant`

### Badge

- [ ] Variants: `default`, `primary`, `success`, `error`, `warning`, `info`
- [ ] Props: `icon`, `dismissible`, `onDismiss`, `outlined`
- [ ] Dismissible: shows X icon, calls `onDismiss` on click

### Avatar

- [ ] Shows image if `src` provided
- [ ] Falls back to initials if only `name` provided
- [ ] Falls back to user icon silhouette if neither
- [ ] Sizes: xs (24px), sm (32px), md (40px), lg (48px), xl (64px), 2xl (96px)
- [ ] Optional `status` dot: `online` (green), `offline` (gray), `busy` (red)

### DataTable

- [ ] Column definition: `key`, `header`, `sortable`, `render`
- [ ] Props: `columns`, `data`, `totalCount`, `page`, `pageSize`, `onPageChange`, `isLoading`, `emptyMessage`
- [ ] Loading state: skeleton rows (not spinner)
- [ ] Empty state: `EmptyState` component
- [ ] Sortable columns: sort icon, calls `onSort`

### Pagination

- [ ] Shows page numbers with ellipsis for large ranges
- [ ] First/last page buttons
- [ ] Props: `currentPage`, `totalPages`, `onPageChange`, `showFirstLast`

### Accordion

- [ ] Single or multi-open
- [ ] Props: `items: {title, content}[]` or as `Accordion` + `AccordionItem` sub-components
- [ ] Smooth height animation

### Tabs

- [ ] Props: `tabs: {id, label, content}[]`, `defaultTab`, `onChange`
- [ ] Underline variant (default) and pills variant

### Tag

- [ ] Small chip/pill label
- [ ] Optional remove button
- [ ] Props: `variant`, `onRemove`

### Breadcrumb

- [ ] Props: `items: {label, href?}[]` — last item has no href (current page)
- [ ] `>` separator between items
- [ ] Last item not a link

---

## Feedback Components

### Alert

- [ ] Variants: `success`, `error`, `warning`, `info`
- [ ] Props: `title`, `dismissible`, `onDismiss`, `children`
- [ ] Icon auto-picked based on variant

### Loading

- [ ] Spinner variants: `primary`, `white`, `gray`
- [ ] Sizes: sm, md, lg
- [ ] Fullscreen overlay mode: `fullscreen` prop
- [ ] Children shown as text label below spinner

### Skeleton

- [ ] Base shimmer animation
- [ ] Variants: `text`, `circle`, `rectangle`
- [ ] Accepts `className` for sizing

### Toast / ToastProvider

- [ ] `ToastProvider` wraps app — renders toast container
- [ ] `useToast()` hook: `toast.success()`, `toast.error()`, `toast.warning()`, `toast.info()`
- [ ] Options: `duration` (default 4000ms), `Infinity` for persistent
- [ ] Position: top-right
- [ ] Max 5 toasts at once — oldest dismissed automatically

### Progress

- [ ] Linear progress bar
- [ ] Props: `value`, `max`, `label`, `variant` (success/warning/error/primary)

### EmptyState

- [ ] Props: `icon`, `title`, `description`, `action`

---

## Layout Components

### Container

- [ ] Sizes: sm (640px), md (768px), lg (1280px, default), xl (1536px), full (100%)
- [ ] Horizontal padding: `px-4 md:px-6 lg:px-8`
- [ ] Props: `size`, `padding` (none/default)

### Grid

- [ ] Props: `cols` (1–4), `gap` (1–12)
- [ ] Responsive: `cols={3}` = 1 col mobile, 2 col sm, 3 col lg

### Stack / HStack / VStack

- [ ] `Stack`: direction, gap, align, justify, wrap
- [ ] `HStack`: horizontal shorthand
- [ ] `VStack`: vertical shorthand

---

## Overlay Components

### Modal

- [ ] Focus trap (Tab cycles within modal)
- [ ] Close on `Escape` key
- [ ] Close on backdrop click (optional, `closeOnBackdropClick`)
- [ ] Props: `isOpen`, `onClose`, `title`, `size` (sm/md/lg/xl/full), `footer`
- [ ] Returns focus to trigger element on close
- [ ] `aria-modal`, `role="dialog"`, `aria-labelledby` wired correctly

### Dropdown

- [ ] Trigger: any ReactNode
- [ ] Items: `{label, onClick, icon?, disabled?}[]`
- [ ] Divider items: `{type: 'divider'}`
- [ ] Closes on outside click
- [ ] Keyboard accessible

---

## Quality Checklist (apply to every component)

- [ ] Accepts `className` prop for extension
- [ ] Never uses hardcoded colors (only token classes)
- [ ] Exports TypeScript interface for props
- [ ] Has a loading/empty/error state where relevant
- [ ] ARIA attributes on all interactive elements
- [ ] Keyboard accessible (Tab, Enter, Space, Escape)
- [ ] Mobile touch targets ≥ 44×44px (except sm Button in dense tables)
