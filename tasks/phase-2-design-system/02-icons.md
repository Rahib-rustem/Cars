# Task: Custom SVG Icons

> Ref: `docs/DESIGN_SYSTEM.md` — "No external icon packages"
> Estimated time: 3–4 hours
> Note: ALL icons are custom SVG React components. Zero icon library dependencies.

---

## Icon Component Standard

Every icon must follow this exact pattern:

```tsx
// packages/design-system/src/icons/NameIcon.tsx
interface IconProps {
  className?: string
  size?: number          // defaults to 24
  strokeWidth?: number   // defaults to 1.5
}

export function NameIcon({ className, size = 24, strokeWidth = 1.5 }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* SVG paths */}
    </svg>
  )
}
```

Rules:
- `currentColor` on stroke — inherits text color automatically
- `aria-hidden="true"` — decorative, screen readers skip it
- `fill="none"` by default (outline style) — use `fill="currentColor"` only for solid icons
- `viewBox="0 0 24 24"` — standard 24×24 grid

---

## Icons to Build

### Navigation & UI

- [ ] `ArrowLeftIcon` — back navigation
- [ ] `ArrowRightIcon` — forward, continue
- [ ] `ArrowUpIcon`
- [ ] `ArrowDownIcon`
- [ ] `ChevronLeftIcon`
- [ ] `ChevronRightIcon`
- [ ] `ChevronUpIcon`
- [ ] `ChevronDownIcon`
- [ ] `XIcon` — close, dismiss
- [ ] `MenuIcon` — hamburger
- [ ] `SearchIcon` — search field
- [ ] `FilterIcon` — filter panel
- [ ] `SortIcon` — sort toggle
- [ ] `MoreVerticalIcon` — kebab menu
- [ ] `MoreHorizontalIcon` — horizontal ellipsis

### Actions

- [ ] `PlusIcon` — add new
- [ ] `MinusIcon`
- [ ] `EditIcon` — pencil
- [ ] `DeleteIcon` — trash bin
- [ ] `SaveIcon` — floppy disk
- [ ] `CopyIcon`
- [ ] `DownloadIcon`
- [ ] `UploadIcon`
- [ ] `RefreshIcon` — reload
- [ ] `ShareIcon`
- [ ] `ExternalLinkIcon` — open in new tab
- [ ] `PrintIcon`

### Status & Feedback

- [ ] `CheckIcon` — success check
- [ ] `CheckCircleIcon`
- [ ] `XCircleIcon` — error
- [ ] `AlertCircleIcon` — warning
- [ ] `InfoIcon` — info
- [ ] `ClockIcon` — pending/time
- [ ] `LoadingIcon` — spinning circle (animated)
- [ ] `ApproveIcon` — thumbs up / check for moderation
- [ ] `RejectIcon` — thumbs down / X for moderation

### Cars Domain

- [ ] `CarIcon` — car side view
- [ ] `SpeedometerIcon` — mileage
- [ ] `FuelIcon` — fuel type
- [ ] `GearIcon` — transmission
- [ ] `CalendarIcon` — year
- [ ] `ColorSwatch` — car color
- [ ] `SeatIcon` — seats
- [ ] `DoorIcon` — doors
- [ ] `EngineIcon` — engine size
- [ ] `KeyIcon` — ownership / listing status

### Media & Files

- [ ] `CameraIcon` — photo upload
- [ ] `VideoIcon` — video
- [ ] `PlayIcon` — video play button
- [ ] `PauseIcon`
- [ ] `ImageIcon` — placeholder image
- [ ] `AttachmentIcon`

### Users & Auth

- [ ] `UserIcon` — single user / profile
- [ ] `UsersIcon` — users list
- [ ] `DealerIcon` — building/company
- [ ] `LockIcon` — password / secure
- [ ] `UnlockIcon`
- [ ] `EyeIcon` — show password
- [ ] `EyeOffIcon` — hide password
- [ ] `LogoutIcon`
- [ ] `ShieldIcon` — admin / security

### Communication

- [ ] `BellIcon` — notifications
- [ ] `BellOffIcon` — muted notifications
- [ ] `MessageIcon` — inquiry / chat
- [ ] `EmailIcon` — email
- [ ] `PhoneIcon`

### Location & Maps

- [ ] `LocationPinIcon` — listing location
- [ ] `MapIcon`
- [ ] `CompassIcon`

### Interface

- [ ] `HomeIcon` — dashboard / home
- [ ] `GridIcon` — grid view
- [ ] `ListIcon` — list view
- [ ] `SettingsIcon` — configuration
- [ ] `StatsIcon` — statistics / chart bar
- [ ] `StarIcon` — favourite / rating
- [ ] `HeartIcon` — save / wishlist
- [ ] `TagIcon` — price tag / category
- [ ] `BookmarkIcon`
- [ ] `LinkIcon` — URL

---

## `icons/index.ts`

- [ ] Re-export every icon from the index file:
  ```typescript
  export { ArrowLeftIcon } from './ArrowLeftIcon'
  export { ArrowRightIcon } from './ArrowRightIcon'
  // ... all icons
  ```

## Usage in Apps

```tsx
import { CarIcon, SearchIcon, BellIcon } from '@cars/design-system/icons'

// Size from token
<CarIcon size={20} className="text-primary-500" />

// Inherits parent text color
<span className="text-gray-400">
  <SearchIcon />
</span>

// Custom stroke width
<LoadingIcon strokeWidth={2} className="animate-spin" />
```

## Verify

- [ ] Every icon renders without errors
- [ ] Icons scale correctly with `size` prop
- [ ] Icons inherit color via `className="text-*"`
- [ ] `aria-hidden` on all icons
- [ ] No import from lucide, heroicons, react-icons, or any external icon package
