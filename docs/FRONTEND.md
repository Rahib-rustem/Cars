# Next.js Frontend — Architecture & Development Guide

> Professional Next.js 15 (TypeScript) frontend for the Cars Sale Platform.
> App Router, Tailwind CSS, shadcn/ui, TanStack Query, React Hook Form, NextAuth.

---

## Table of Contents

1. [Project Architecture](#1-project-architecture)
2. [Technology Stack](#2-technology-stack)
3. [Project Structure](#3-project-structure)
4. [Routing & Pages](#4-routing--pages)
5. [Authentication (NextAuth)](#5-authentication-nextauth)
6. [API Integration](#6-api-integration)
7. [State Management](#7-state-management)
8. [Component Architecture](#8-component-architecture)
9. [Styling System](#9-styling-system)
10. [Forms & Validation](#10-forms--validation)
11. [Image & Video Handling](#11-image--video-handling)
12. [SEO Strategy](#12-seo-strategy)
13. [PWA Support](#13-pwa-support)
14. [Performance Best Practices](#14-performance-best-practices)
15. [Testing Strategy](#15-testing-strategy)
16. [Deployment](#16-deployment)
17. [Mobile App (Future)](#17-mobile-app-future)
18. [TODO Tasks](#18-todo-tasks)

---

## 1. Project Architecture

```
User Browser
    │
    ▼
Next.js (App Router)
    │
    ├── Server Components (default)     ← Rendered on server, SEO-friendly
    │       └── Fetch data directly from Spring Boot API
    │
    └── Client Components ('use client') ← Interactive UI, runs in browser
            └── TanStack Query for data fetching & caching
            └── React Hook Form for forms
            └── NextAuth for auth state
```

### Server vs Client Components — Rule of Thumb
| Use Server Component | Use Client Component |
|---|---|
| Displaying data (listings, car detail) | Interactive forms |
| SEO-critical pages | Buttons, dropdowns, modals |
| Data that doesn't change on interaction | Auth-dependent UI |
| Page layouts | Real-time updates |
| API calls that need privacy | `useEffect`, `useState` |

---

## 2. Technology Stack

### Core Framework
| Tool | Version | Why This Choice |
|---|---|---|
| **Next.js** | 15 | App Router, SSR/SSG/ISR, best Next.js version — built by Vercel |
| **TypeScript** | 5 | Type safety catches bugs at compile time, not runtime |
| **Node.js** | 22 LTS | Runtime for Next.js |

### Styling
| Tool | Version | Why |
|---|---|---|
| **Tailwind CSS** | 4 | Utility-first, no CSS files to maintain, consistent design |
| **shadcn/ui** | latest | Copy-paste accessible components built on Radix UI — you own the code |
| **class-variance-authority (cva)** | latest | Type-safe component variants (e.g. button sizes/colors) |
| **clsx + tailwind-merge (cn)** | latest | Merge Tailwind classes without conflicts |

> **Why shadcn/ui over MUI/Chakra?** You copy the component code into your project. You own it, can customize fully, no vendor lock-in, smaller bundle.

### Data Fetching & State
| Tool | Version | Why |
|---|---|---|
| **TanStack Query (React Query)** | 5 | Server state management — caching, background sync, loading/error states |
| **Axios** | 1 | HTTP client — interceptors for auth headers, cleaner than raw fetch |
| **NextAuth.js** | 5 | Auth — integrates with Spring Boot JWT, handles session, CSRF |

> **Why TanStack Query over RTK Query?** No Redux required. Simpler setup. Better DX. Industry standard for Next.js. RTK Query only makes sense if you already need Redux for complex UI state.
> **Why Axios over fetch?** Axios has request/response interceptors (auto-add Bearer token, handle 401), better error handling, and cleaner config.

### Forms & Validation
| Tool | Version | Why |
|---|---|---|
| **React Hook Form** | 7 | Best performance form library — no re-renders on every keystroke |
| **Zod** | 3 | Schema-based validation — same schema for TypeScript types AND validation |

> **Why Zod?** Write one schema, get: TypeScript types + runtime validation + error messages. No duplication.

### UI & Icons
| Tool | Version | Why |
|---|---|---|
| **Lucide React** | latest | Clean, consistent icon set, tree-shakeable |
| **next/image** | built-in | Automatic WebP, lazy loading, responsive images |
| **next/font** | built-in | Self-hosted fonts, no layout shift |

### Developer Experience
| Tool | Version | Why |
|---|---|---|
| **ESLint** | 9 | Catch code quality issues |
| **Prettier** | 3 | Consistent code formatting |
| **TypeScript strict mode** | — | Catches more bugs at compile time |

### Testing
| Tool | Version | Why |
|---|---|---|
| **Vitest** | latest | Fast unit/component testing (replaces Jest) |
| **React Testing Library** | latest | Test components as users use them |
| **Playwright** | latest | E2E browser testing — tests real user flows |

### Why These Choices (Not Alternatives)
| We Use | We Don't Use | Reason |
|---|---|---|
| Next.js App Router | Pages Router | App Router = Server Components, better performance, future-proof |
| TanStack Query | RTK Query | No Redux needed, simpler, better Next.js fit |
| shadcn/ui | Material UI / Chakra | Own the code, smaller bundle, full customization |
| React Hook Form | Formik | Better performance, less re-renders |
| Zod | Yup | Better TypeScript integration, more modern API |
| Tailwind CSS | CSS Modules / Styled Components | Faster development, consistent design, smaller CSS |
| Vitest | Jest | Faster, native ESM support, compatible API |
| Playwright | Cypress | Better multi-browser support, faster, more reliable |

---

## 3. Project Structure

```
frontend/src/
│
├── app/                              ← Next.js App Router
│   │
│   ├── layout.tsx                    ← Root layout (html, body, providers)
│   ├── page.tsx                      ← Home page (/)
│   ├── loading.tsx                   ← Global loading skeleton
│   ├── not-found.tsx                 ← 404 page
│   ├── error.tsx                     ← Global error boundary
│   ├── globals.css                   ← Global styles
│   │
│   ├── (public)/                     ← Public routes (no auth required)
│   │   ├── cars/
│   │   │   ├── page.tsx              ← /cars — listings grid + search
│   │   │   └── [id]/
│   │   │       └── page.tsx          ← /cars/123 — car detail
│   │   ├── dealers/
│   │   │   ├── page.tsx              ← /dealers — dealer directory
│   │   │   └── [id]/
│   │   │       └── page.tsx          ← /dealers/45 — dealer profile
│   │   └── search/
│   │       └── page.tsx              ← /search — advanced search
│   │
│   ├── (auth)/                       ← Auth routes
│   │   ├── login/
│   │   │   └── page.tsx              ← /login
│   │   ├── register/
│   │   │   └── page.tsx              ← /register
│   │   └── layout.tsx                ← Centered auth layout
│   │
│   ├── dashboard/                    ← Protected routes
│   │   ├── layout.tsx                ← Dashboard sidebar layout
│   │   ├── page.tsx                  ← /dashboard — redirect to role dashboard
│   │   ├── dealer/
│   │   │   ├── page.tsx              ← /dashboard/dealer — overview
│   │   │   ├── listings/
│   │   │   │   ├── page.tsx          ← /dashboard/dealer/listings
│   │   │   │   ├── new/
│   │   │   │   │   └── page.tsx      ← Create new listing
│   │   │   │   └── [id]/edit/
│   │   │   │       └── page.tsx      ← Edit listing
│   │   │   ├── inquiries/
│   │   │   │   └── page.tsx          ← Dealer inquiries inbox
│   │   │   └── profile/
│   │   │       └── page.tsx          ← Dealer profile settings
│   │   └── buyer/
│   │       ├── page.tsx              ← /dashboard/buyer — overview
│   │       ├── favorites/
│   │       │   └── page.tsx          ← Saved cars (Phase 2)
│   │       └── inquiries/
│   │           └── page.tsx          ← Sent inquiries
│   │
│   ├── admin/                        ← Admin panel
│   │   ├── layout.tsx
│   │   ├── page.tsx                  ← Admin overview
│   │   ├── listings/
│   │   │   └── page.tsx              ← Pending listings approval
│   │   └── users/
│   │       └── page.tsx              ← User management
│   │
│   └── api/                          ← Next.js API routes
│       └── auth/
│           └── [...nextauth]/
│               └── route.ts          ← NextAuth handler
│
├── components/
│   │
│   ├── layout/                       ← Layout components
│   │   ├── Navbar.tsx                ← Top navigation
│   │   ├── Footer.tsx                ← Footer (2026-11-22: copyright altında operator sətri `footer.legalEntity` — fərdi sahibkarın hüquqi adı + VÖEN, vergi şəhadətnaməsindəki kimi; əvvəl yalnız copyright idi. Meta biznes doğrulaması saytı bu adla tutuşdurur)
│   │   ├── Sidebar.tsx               ← Dashboard sidebar
│   │   └── MobileMenu.tsx            ← Hamburger menu
│   │
│   ├── cars/                         ← Car-specific components
│   │   ├── CarCard.tsx               ← Car listing card (grid)
│   │   ├── CarGrid.tsx               ← Responsive grid of CarCards
│   │   ├── CarDetail.tsx             ← Full car detail view
│   │   ├── CarGallery.tsx            ← Image gallery / video player
│   │   ├── CarFilters.tsx            ← Search filter sidebar
│   │   ├── CarSearch.tsx             ← Search bar component
│   │   ├── CarBadge.tsx              ← Status/condition badge
│   │   ├── SimilarCars.tsx           ← Related listings section
│   │   └── CarForm.tsx               ← Create/edit listing form
│   │
│   ├── media/                        ← Media upload components
│   │   ├── MediaUploader.tsx         ← Drag-and-drop image/video upload
│   │   ├── MediaGallery.tsx          ← Manage uploaded media
│   │   └── VideoPlayer.tsx           ← Video player
│   │
│   ├── dealer/                       ← Dealer components
│   │   ├── DealerCard.tsx            ← Dealer listing card
│   │   ├── DealerProfile.tsx         ← Full dealer profile
│   │   └── DealerStats.tsx           ← Dashboard stats for dealer
│   │
│   ├── inquiry/                      ← Inquiry components
│   │   ├── InquiryForm.tsx           ← Contact dealer form
│   │   └── InquiryList.tsx           ← List of inquiries
│   │
│   ├── auth/                         ← Auth components
│   │   ├── LoginForm.tsx
│   │   ├── RegisterForm.tsx
│   │   └── ProtectedRoute.tsx        ← Redirect if not authenticated
│   │
│   ├── admin/                        ← Admin panel components
│   │   ├── ListingApprovalCard.tsx
│   │   └── StatsCard.tsx
│   │
│   └── ui/                           ← Base UI components (shadcn/ui)
│       ├── button.tsx
│       ├── input.tsx
│       ├── select.tsx
│       ├── dialog.tsx
│       ├── badge.tsx
│       ├── skeleton.tsx              ← Loading placeholders
│       ├── toast.tsx                 ← Notifications
│       └── ...
│
├── lib/
│   ├── api/
│   │   ├── client.ts                 ← Axios instance with auth interceptor
│   │   ├── cars.ts                   ← Car API functions
│   │   ├── auth.ts                   ← Auth API functions
│   │   ├── dealers.ts                ← Dealer API functions
│   │   ├── inquiries.ts              ← Inquiry API functions
│   │   └── media.ts                  ← Media upload functions
│   ├── auth.ts                       ← NextAuth config
│   ├── utils.ts                      ← Utility functions (cn, formatPrice, etc.)
│   └── constants.ts                  ← App-wide constants (car makes, body types, etc.)
│
├── hooks/
│   ├── useCars.ts                    ← TanStack Query hooks for cars
│   ├── useAuth.ts                    ← Auth state hook
│   ├── useMediaUpload.ts             ← File upload hook with progress
│   ├── useInfiniteScroll.ts          ← Infinite scroll pagination
│   └── useDebounce.ts                ← Debounce search input
│
└── types/
    ├── car.ts                        ← Car types & interfaces
    ├── user.ts                       ← User types
    ├── dealer.ts                     ← Dealer types
    ├── inquiry.ts                    ← Inquiry types
    ├── api.ts                        ← API response types (PageResponse, etc.)
    └── next-auth.d.ts                ← Extend NextAuth session types
```

---

## 4. Routing & Pages

### Home Page (`/`)
- Hero section with search bar
- Featured/latest car listings (12 cards)
- Popular car makes (clickable icons)
- Why choose us / trust section
- CTA to register as dealer

### Cars Listing Page (`/elanlar`)
- Filter sidebar (make, model, year, price, fuel type, transmission, condition, body type, location)
- Sort by: newest, price low-high, price high-low, mileage
- Grid / list view toggle
- Pagination (or infinite scroll)
- Active filters shown as chips with remove button
- Total results count
- URL reflects all active filters (shareable/bookmarkable URLs)

### Car Detail Page (`/elanlar/[id]`)
- Full-screen image gallery with thumbnails
- Video player (if video exists)
- All car specs in a clean table
- Price prominently displayed
- Dealer info card with contact button
- Inquiry form (Contact Dealer)
- Share buttons (link, WhatsApp)
- Similar cars section
- View count displayed
- SEO: structured data (`schema.org/Car`)

### Dealer Profile (`/dealers/[id]`)
- Dealer logo, name, verified badge
- About / description
- Contact info
- All active listings by this dealer
- Rating/reviews (Phase 2)

### Login / Register Pages
- Clean centered form
- Register: choose role (Buyer or Dealer)
- Dealer registration: extra field for company name
- Google OAuth option (Phase 2)

### Dealer Dashboard
- Stats: total listings, active/pending/sold, unread inquiries
- Listings table with status, actions (edit, delete, mark as sold)
- Inquiries inbox with read/unread count
- Quick actions: add new listing

### Admin Dashboard
- Pending listings queue — approve or reject with note
- User management table
- Platform statistics

---

## 5. Authentication (NextAuth)

### NextAuth Config
```typescript
// lib/auth.ts
export const authConfig = {
  providers: [
    CredentialsProvider({
      async authorize(credentials) {
        // Call Spring Boot /api/auth/login
        // Return user object with JWT token
      }
    })
  ],
  callbacks: {
    jwt({ token, user }) {
      // Store JWT + role + dealerId in token
    },
    session({ session, token }) {
      // Expose to session
    }
  }
}
```

### Session Shape
```typescript
interface Session {
  user: {
    id: string
    email: string
    firstName: string
    lastName: string
    role: 'BUYER' | 'DEALER' | 'ADMIN'
    dealerId?: number
    accessToken: string   // Spring Boot JWT
  }
}
```

### Protecting Pages (Server-Side)
```typescript
// In any dashboard page
import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'

export default async function DealerPage() {
  const session = await auth()
  if (!session) redirect('/login')
  if (session.user.role !== 'DEALER') redirect('/')
  // render page...
}
```

### Auth Flow
```
User submits login form
    → NextAuth CredentialsProvider
    → POST /api/auth/login to Spring Boot
    → Spring Boot returns JWT + user info
    → NextAuth stores in encrypted cookie
    → Session available via useSession() / auth()
    → Axios interceptor adds Bearer token to all requests
```

---

## 6. API Integration

### Axios Client Setup
```typescript
// lib/api/client.ts
const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL,
  timeout: 15000,
})

// Auto-add auth header to every request
api.interceptors.request.use((config) => {
  const token = getToken() // from session
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Handle 401 → redirect to login
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      signOut({ callbackUrl: '/login' })
    }
    return Promise.reject(error)
  }
)
```

### API Functions (Type-Safe)
```typescript
// lib/api/cars.ts
export const getCars = (params: CarFilters): Promise<PageResponse<CarResponse>> =>
  api.get('/elanlar', { params }).then(res => res.data)

export const getCarById = (id: number): Promise<CarResponse> =>
  api.get(`/elanlar/${id}`).then(res => res.data)

export const createCar = (data: CreateCarRequest): Promise<CarResponse> =>
  api.post('/elanlar', data).then(res => res.data)
```

### TypeScript Types Match Backend DTOs
```typescript
// types/car.ts
export interface CarResponse {
  id: number
  make: string
  model: string
  year: number
  price: number
  mileage: number
  fuelType: 'GASOLINE' | 'DIESEL' | 'ELECTRIC' | 'HYBRID' | 'PLUG_IN_HYBRID' | 'LPG' | 'CNG'
  transmission: 'MANUAL' | 'AUTOMATIC' | 'CVT'
  condition: 'NEW' | 'USED' | 'CERTIFIED_PRE_OWNED'
  status: 'PENDING_REVIEW' | 'ACTIVE' | 'SOLD' | 'REJECTED' | 'ARCHIVED'
  primaryImageUrl: string | null
  media: MediaItem[]
  dealerId: number
  dealerName: string
  createdAt: string
}
```

---

## 7. State Management

### Rule: Server State vs UI State

| State Type | Tool | Example |
|---|---|---|
| Server data (API) | TanStack Query | Car listings, user profile |
| Form state | React Hook Form | Create listing form |
| Auth state | NextAuth | Who is logged in |
| UI state | useState | Modal open/closed, sidebar |
| URL state | searchParams | Filters, pagination, sort |

**Avoid Redux/Zustand** — TanStack Query handles most "global" state that's actually server data.

### TanStack Query Setup
```typescript
// hooks/useCars.ts
export function useCars(filters: CarFilters) {
  return useQuery({
    queryKey: ['cars', filters],
    queryFn: () => getCars(filters),
    staleTime: 1000 * 60 * 5,    // Cache for 5 minutes
    placeholderData: keepPreviousData,  // No flicker when changing pages
  })
}

export function useCreateCar() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createCar,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cars'] })
      toast.success('Listing created!')
    }
  })
}
```

### URL State for Filters
Always put search filters in the URL — this makes filters bookmarkable, shareable, and works with the back button:
```
/cars?make=Toyota&priceMax=30000&fuelType=HYBRID&page=2
```
Use `useSearchParams()` + `useRouter()` to read/update filters.

---

## 8. Component Architecture

### Naming Conventions
- Pages: `page.tsx` (Next.js convention)
- Components: `PascalCase.tsx` (e.g. `CarCard.tsx`)
- Hooks: `camelCase.ts` starting with `use` (e.g. `useCars.ts`)
- Utilities: `camelCase.ts` (e.g. `formatPrice.ts`)

### Component Design Principles
- **Single responsibility** — one component does one thing
- **Props over context** — pass props for short chains, context for deep ones
- **Composition over configuration** — small composable pieces
- **Accessible by default** — use semantic HTML, ARIA labels, keyboard navigation
- **Loading states** — every data-fetching component needs a skeleton
- **Error states** — every data-fetching component needs an error fallback

### Loading Skeletons
Every component that fetches data must have a skeleton version:
```tsx
// While loading:
<CarCardSkeleton />

// When loaded:
<CarCard car={car} />
```
Use `shadcn/ui Skeleton` component as the base.

---

## 9. Styling System

### Tailwind CSS + shadcn/ui
- **Tailwind CSS** for all utility classes
- **shadcn/ui** for complex components (modals, dropdowns, tables, forms)
- `cn()` utility for conditional classes (combines `clsx` + `twMerge`)

### Design System Tokens (in `tailwind.config.ts`)
```typescript
colors: {
  primary: '#1a3c5e',       // Dark blue — trust, professionalism
  secondary: '#f97316',     // Orange — energy, action (CTA buttons)
  background: '#f8f9fa',    // Light gray background
  surface: '#ffffff',       // White cards
  muted: '#6b7280',         // Gray text
  success: '#16a34a',
  warning: '#d97706',
  error: '#dc2626',
}
```

### Responsive Design Strategy
Mobile-first. Design for small screens first, then expand:
```
Default (mobile)    → 1 column card grid
sm: (640px+)        → 2 columns
md: (768px+)        → 2-3 columns + sidebar
lg: (1024px+)       → 3-4 columns + wide sidebar
xl: (1280px+)       → 4 columns + dashboard layouts
```

---

## 10. Forms & Validation

### React Hook Form + Zod Pattern
```typescript
// Schema (validation rules)
const createCarSchema = z.object({
  make: z.string().min(1, 'Make is required'),
  model: z.string().min(1, 'Model is required'),
  year: z.number().min(1900).max(2030),
  price: z.number().positive('Price must be positive'),
  mileage: z.number().min(0),
  fuelType: z.enum(['GASOLINE', 'DIESEL', 'ELECTRIC', 'HYBRID', 'PLUG_IN_HYBRID', 'LPG', 'CNG']),
  // ...
})

// Form component
const form = useForm<CreateCarSchema>({
  resolver: zodResolver(createCarSchema),
})
```

### Form UX Best Practices
- Show validation errors inline, below each field
- Disable submit button while submitting
- Show loading spinner on submit
- Show success message after submission
- Preserve form data on validation failure (never reset on error)
- Auto-focus first error field on submit failure

---

## 11. Image & Video Handling

### Image Optimization with `next/image`
Always use `next/image` — never plain `<img>` tags:
```tsx
<Image
  src={car.primaryImageUrl}
  alt={`${car.year} ${car.make} ${car.model}`}
  fill
  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
  className="object-cover"
  priority={isAboveTheFold}
/>
```

### Image Gallery Component
- Thumbnail strip at bottom
- Click thumbnail → show full image
- Swipe gesture on mobile
- Keyboard navigation (arrow keys)
- Lightbox for full-screen view
- Show video thumbnail with play button overlay

### Media Upload UX
- Drag and drop zone
- Click to browse files
- Preview images immediately after selection (before upload)
- Upload progress bar per file
- Reorder images via drag-and-drop
- Mark primary/cover image
- Remove uploaded images

### CloudFront URL Handling
```typescript
// lib/utils.ts
export const getMediaUrl = (s3Key: string): string =>
  `${process.env.NEXT_PUBLIC_CDN_URL}/${s3Key}`
```

---

## 12. SEO Strategy

SEO is critical for a car sales platform — Google search is the primary traffic source.

### Per-Page SEO

#### Car Listing Page (`/elanlar`)
```typescript
export const metadata: Metadata = {
  title: 'Buy & Sell Cars | CarsMarket',
  description: 'Browse thousands of new and used cars. Find your perfect car at the best price.',
}
```

#### Car Detail Page (`/elanlar/[id]`)
```typescript
// Dynamic metadata from data
export async function generateMetadata({ params }): Promise<Metadata> {
  const car = await getCarById(params.id)
  return {
    title: `${car.year} ${car.make} ${car.model} — $${car.price} | CarsMarket`,
    description: `${car.year} ${car.make} ${car.model}, ${car.mileage}km, ${car.fuelType}. Located in ${car.location}.`,
    openGraph: {
      images: [car.primaryImageUrl],
    }
  }
}
```

### Structured Data (Schema.org)
Add JSON-LD to car detail pages — this enables rich results in Google:
```json
{
  "@context": "https://schema.org",
  "@type": "Car",
  "name": "2022 Toyota Corolla",
  "offers": {
    "@type": "Offer",
    "price": "25000",
    "priceCurrency": "USD"
  },
  "vehicleModelDate": "2022",
  "mileageFromOdometer": { "value": "45000", "unitCode": "KMT" },
  "fuelType": "Gasoline"
}
```

### Sitemap & Robots
- `app/sitemap.ts` — auto-generate sitemap with all active car listings
- `app/robots.ts` — allow search engines, block admin pages
- Static pages: pre-rendered with SSG
- Car listings: re-validated every hour (ISR)

---

## 13. PWA Support

A PWA lets users install the web app on their phone like a native app — no app store required.

### Features
- Installable (Add to Home Screen prompt)
- Offline support (cache key pages)
- App icon on home screen
- Push notifications (Phase 2)
- Fast on mobile (service worker caching)

### Implementation
- Add `manifest.json` with app name, icons, theme color
- Add service worker (`next-pwa` or custom)
- Cache: home page, listings page, last viewed cars
- Network-first strategy for API calls
- Cache-first strategy for images via CloudFront

---

## 14. Performance Best Practices

### Next.js Specific
- [ ] Use Server Components by default — move to Client only when needed
- [ ] Use `generateStaticParams` for car detail pages (pre-render popular listings)
- [ ] Use Incremental Static Regeneration (ISR) for listings — revalidate every 1 hour
- [ ] Use `next/image` for all images — automatic WebP, resizing, lazy loading
- [ ] Enable `next/font` for fonts — no layout shift, self-hosted
- [ ] Code splitting is automatic — don't import entire libraries

### Data Fetching
- [ ] Parallel data fetching with `Promise.all` — never sequential awaits in server components
- [ ] Use TanStack Query `prefetchQuery` for predictable navigation (hover prefetch)
- [ ] Implement pagination — never load all results at once
- [ ] Debounce search input (300ms) — don't query on every keystroke
- [ ] Cache API responses with TanStack Query (`staleTime`, `gcTime`)

### Bundle Size
- [ ] Analyze bundle with `next build && npx @next/bundle-analyzer`
- [ ] Import components individually, not entire libraries
- [ ] Use dynamic imports for heavy components (image gallery, video player)

### Core Web Vitals Targets
| Metric | Target |
|---|---|
| LCP (Largest Contentful Paint) | < 2.5s |
| FID / INP | < 100ms |
| CLS (Cumulative Layout Shift) | < 0.1 |

---

## 15. Testing Strategy

### Unit Tests (Vitest or Jest)
- Test utility functions (`formatPrice`, `formatMileage`, `cn`)
- Test custom hooks in isolation (`useCars`, `useDebounce`)
- Test form validation schemas (Zod schemas)

### Component Tests (Testing Library)
- Test component rendering with different props
- Test user interactions (click, type, submit)
- Test loading, error, and empty states
- Mock API calls

### E2E Tests (Playwright)
- Full user flows:
  - Guest browses listings and views a car
  - User registers as buyer
  - User registers as dealer
  - Dealer creates a car listing
  - Buyer sends an inquiry
  - Admin approves a listing
- Run against staging environment
- Run in CI before each deploy

---

## 16. Deployment

### Option A: Vercel (Recommended for Frontend)
Vercel is made by the creators of Next.js — zero config deployment.

- [ ] Push code to GitHub
- [ ] Connect repository to Vercel
- [ ] Set environment variables in Vercel dashboard
- [ ] Deploy: automatic on every push to `main`
- [ ] Preview deployments: automatic on every PR
- [ ] Free tier: generous for startups

### Option B: AWS Amplify
If you want everything on AWS:
- Amplify connects to GitHub and deploys Next.js
- Similar to Vercel but on AWS infrastructure
- Integrates well with other AWS services

### Environment Variables for Production
```
NEXT_PUBLIC_API_URL=https://api.yourdomain.com
NEXT_PUBLIC_CDN_URL=https://media.yourdomain.com
NEXTAUTH_URL=https://yourdomain.com
NEXTAUTH_SECRET=<strong-random-secret>
```

### CI/CD Flow (GitHub Actions)
```
Push to main branch
    → Run tests (Vitest + Playwright)
    → Type check (tsc --noEmit)
    → Lint (ESLint)
    → Build (next build)
    → Deploy to Vercel
    → Run smoke tests on production URL
```

---

## 17. Mobile App (Flutter — Planned)

### Phase 1: PWA (Start Here — Free)
The Next.js web app can work like an app on any smartphone. No app store needed. Users can install it from their browser.

### Phase 2: Flutter

The native iOS/Android application will use **Flutter + Dart**. This decision is final. Flutter
does not directly reuse the TypeScript packages; models and the API client must be generated
from the backend OpenAPI contract. Implementation must follow `docs/MOBILE_APP_TODO.md` and the
ordered tasks under `tasks/phase-6-mobile-app/`.

### Code Sharing Strategy
```
backend OpenAPI contract
├── TypeScript consumers (web/admin)
└── generated Dart client (mobile)

apps/public/     ← Next.js web
apps/mobile/     ← Flutter (planned; not an npm package)
```

Do not begin mobile implementation from the historical TODO list below; that list describes the
web scaffold and is retained only as legacy project context.

---

## 18. TODO Tasks

### Setup
- [ ] Create Next.js project: `npx create-next-app@latest frontend --typescript --tailwind --eslint --app --src-dir`
- [ ] Install dependencies: shadcn/ui, TanStack Query, React Hook Form, Zod, Axios, NextAuth, Lucide
- [ ] Configure shadcn/ui (`npx shadcn@latest init`)
- [ ] Set up Tailwind design tokens (colors, fonts)
- [ ] Configure Axios API client with auth interceptors
- [ ] Configure NextAuth with CredentialsProvider
- [ ] Set up TanStack Query provider in root layout

### Core Pages
- [ ] Build root layout (`layout.tsx`) with Navbar and Footer
- [ ] Build home page with hero section and featured listings
- [ ] Build listings page (`/elanlar`) with filter sidebar and car grid
- [ ] Build car detail page (`/elanlar/[id]`) with gallery and specs
- [ ] Build login page with form validation
- [ ] Build register page (Buyer/Dealer toggle)

### Components
- [ ] `Navbar` — responsive, shows auth state, role-specific links
- [ ] `CarCard` — image, key specs, price, dealer name
- [ ] `CarFilters` — all filter options with URL sync
- [ ] `CarGallery` — image gallery + video player
- [ ] `InquiryForm` — contact dealer form
- [ ] `MediaUploader` — drag & drop with preview and progress
- [ ] `CarForm` — create/edit listing form (all fields)
- [ ] `Skeleton` variants for all major components

### Dashboard
- [ ] Dealer dashboard layout with sidebar
- [ ] Dealer listings management table (view, edit, delete, status)
- [ ] Create/edit listing page with media uploader
- [ ] Dealer inquiries inbox
- [ ] Buyer favorites page (Phase 2)
- [ ] Buyer sent inquiries page

### Admin Panel
- [ ] Admin layout and dashboard overview
- [ ] Pending listings approval queue
- [ ] User management table

### Quality
- [ ] Add `loading.tsx` for every major route
- [ ] Add `error.tsx` for every major route
- [ ] Add `not-found.tsx` for 404 page
- [ ] Ensure all images use `next/image`
- [ ] Add proper `alt` text to all images
- [ ] Test on mobile viewport (Chrome DevTools)
- [ ] Check keyboard navigation (Tab through the site)
- [ ] Lighthouse score: target 90+ on all metrics

### SEO
- [ ] Add metadata to all pages
- [ ] Add dynamic metadata to car detail pages
- [ ] Add structured data (JSON-LD) to car detail pages
- [ ] Generate sitemap with all active listings
- [ ] Set up robots.txt
- [ ] Add OpenGraph images for social sharing

### Performance
- [ ] Run bundle analyzer, fix any heavy imports
- [ ] Add ISR revalidation to listings pages
- [ ] Test Core Web Vitals in Chrome DevTools

### Testing
- [ ] Set up Vitest for unit tests
- [ ] Write tests for utility functions
- [ ] Set up Playwright for E2E tests
- [ ] Write E2E test for car browsing flow
- [ ] Write E2E test for dealer listing creation flow

### Deployment
- [ ] Connect repository to Vercel
- [ ] Set all environment variables in Vercel
- [ ] Set up custom domain
- [ ] Test production deployment
- [ ] Set up staging environment for testing

---

## Reference Links

- [Next.js Docs](https://nextjs.org/docs)
- [Next.js App Router](https://nextjs.org/docs/app)
- [shadcn/ui Components](https://ui.shadcn.com/docs)
- [TanStack Query Docs](https://tanstack.com/query/v5/docs/react/overview)
- [React Hook Form Docs](https://react-hook-form.com/docs)
- [Zod Docs](https://zod.dev)
- [NextAuth.js v5 Docs](https://authjs.dev)
- [Tailwind CSS Docs](https://tailwindcss.com/docs)
- [Playwright Docs](https://playwright.dev/docs/intro)
- [Core Web Vitals](https://web.dev/articles/vitals)
