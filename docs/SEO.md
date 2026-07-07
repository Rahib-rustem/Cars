# SEO Guide

Cars is primarily a content-discovery platform — buyers find listings through search engines, not direct navigation.
SEO is not an afterthought; it is the main acquisition channel for the public app.

---

## 1. Strategy Overview

| Goal | How |
|---|---|
| Car listing in Google Image Search | `next/image` + `alt` text + OG image |
| "Toyota Corolla for sale Baku" → our listing | JSON-LD Car schema + title/description per listing |
| Dealer discovery | JSON-LD AutoDealer + dedicated dealer pages |
| Long-tail query capture | Dynamic titles matching search intent |
| Fast indexing | Sitemap.xml + Robots.txt + prerendered HTML |

---

## 2. Next.js Metadata API

Every page uses `generateMetadata()` (async server function) or the static `metadata` export.

### Root Layout Defaults

```typescript
// app/layout.tsx
export const metadata: Metadata = {
  metadataBase: new URL('https://carsplatform.com'),
  title: {
    template: '%s | Cars Platform',
    default: 'Buy & Sell Cars | Cars Platform',
  },
  description: 'Browse thousands of new and used cars from verified dealers. Best prices, verified listings, fast delivery across Azerbaijan.',
  openGraph: {
    type: 'website',
    siteName: 'Cars Platform',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true },
  },
  verification: {
    google: 'GOOGLE_VERIFICATION_CODE',
  },
}
```

### Dynamic Page Metadata

```typescript
// app/cars/[slug]/page.tsx
export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const car = await getCarBySlug(params.slug)
  if (!car) return { title: 'Listing Not Found' }

  const title = `${car.year} ${car.make} ${car.model} — ${formatPrice(car.price)}`
  const description = `Buy this ${car.year} ${car.make} ${car.model}. ${formatMileage(car.mileage)} · ${car.fuelType} · ${car.location}. Contact ${car.dealerName}.`

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: [{ url: car.primaryImageUrl, width: 1200, height: 630, alt: title }],
    },
    twitter: { title, description, images: [car.primaryImageUrl] },
    alternates: { canonical: `https://carsplatform.com/cars/${car.slug}` },
  }
}
```

---

## 3. JSON-LD Structured Data

### `src/shared/utils/structuredData.ts`

```typescript
export function carListingSchema(car: CarResponse) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Car',
    'name': `${car.year} ${car.make} ${car.model}`,
    'brand': { '@type': 'Brand', 'name': car.make },
    'model': car.model,
    'modelDate': String(car.year),
    'vehicleIdentificationNumber': car.vin,
    'mileageFromOdometer': {
      '@type': 'QuantitativeValue',
      'value': car.mileage,
      'unitCode': 'KMT',
    },
    'fuelType': car.fuelType,
    'vehicleTransmission': car.transmission,
    'color': car.color,
    'numberOfDoors': car.doors,
    'itemCondition': car.condition === 'NEW'
      ? 'https://schema.org/NewCondition'
      : 'https://schema.org/UsedCondition',
    'offers': {
      '@type': 'Offer',
      'price': car.price,
      'priceCurrency': 'USD',
      'availability': car.status === 'ACTIVE'
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      'seller': {
        '@type': 'AutoDealer',
        'name': car.dealerName,
      },
    },
    'image': car.imageUrls,
  }
}

export function dealerSchema(dealer: DealerResponse) {
  return {
    '@context': 'https://schema.org',
    '@type': 'AutoDealer',
    'name': dealer.companyName,
    'telephone': dealer.phone,
    'email': dealer.email,
    'address': {
      '@type': 'PostalAddress',
      'addressLocality': dealer.city,
    },
  }
}

export function breadcrumbSchema(items: { name: string; url: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    'itemListElement': items.map((item, index) => ({
      '@type': 'ListItem',
      'position': index + 1,
      'name': item.name,
      'item': item.url,
    })),
  }
}

export function websiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    'name': 'Cars Platform',
    'url': 'https://carsplatform.com',
    'potentialAction': {
      '@type': 'SearchAction',
      'target': 'https://carsplatform.com/cars?q={search_term_string}',
      'query-input': 'required name=search_term_string',
    },
  }
}
```

### Inject in Pages

```tsx
// In each page component:
<script
  type="application/ld+json"
  dangerouslySetInnerHTML={{ __html: JSON.stringify(carListingSchema(car)) }}
/>
```

---

## 4. URL Slug System

### Rules

1. Slugs are generated server-side when a listing is created — stored in the database
2. Slugs are unique — duplicates get a numeric suffix (`-2`, `-3`)
3. Slugs never change after creation (to preserve incoming links and Google rankings)
4. Old slugs can be redirected via a `car_slug_redirects` table (future)

### Pattern

```
{year}-{make}-{model}-{bodyType}-{mileage}km-{city}
→ "2022-toyota-corolla-sedan-45000km-baku"

Max 80 characters — truncate at word boundary
```

### Implementation

```typescript
// @cars/shared/src/format/slugGenerator.ts

const AZ_CHARS: Record<string, string> = {
  'ə': 'e', 'ı': 'i', 'ö': 'o', 'ü': 'u', 'ğ': 'g',
  'ç': 'c', 'ş': 's', 'Ə': 'E', 'İ': 'I',
}

export function generateCarSlug(car: {
  year: number; make: string; model: string;
  bodyType: string; mileage: number; location: string
}): string {
  const parts = [car.year, car.make, car.model, car.bodyType, `${car.mileage}km`, car.location]
  return parts
    .join('-')
    .toLowerCase()
    .split('')
    .map(c => AZ_CHARS[c] ?? c)
    .join('')
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80)
    .replace(/-[^-]*$/, '') // trim trailing partial word
}
```

---

## 5. Sitemap

```typescript
// app/sitemap.ts
import type { MetadataRoute } from 'next'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [cars, dealers] = await Promise.all([
    getAllActiveCars(),   // GET /api/cars?status=ACTIVE&size=10000
    getAllDealers(),
  ])

  return [
    {
      url: 'https://carsplatform.com',
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: 'https://carsplatform.com/cars',
      changeFrequency: 'hourly',
      priority: 0.9,
    },
    ...cars.map(car => ({
      url: `https://carsplatform.com/cars/${car.slug}`,
      lastModified: new Date(car.updatedAt),
      changeFrequency: 'daily' as const,
      priority: 0.8,
    })),
    ...dealers.map(dealer => ({
      url: `https://carsplatform.com/dealers/${dealer.slug}`,
      lastModified: new Date(dealer.updatedAt),
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
  ]
}
```

---

## 6. Robots.txt

```typescript
// app/robots.ts
export default function robots() {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/dashboard/', '/account/', '/api/'],
      },
    ],
    sitemap: 'https://carsplatform.com/sitemap.xml',
  }
}
```

---

## 7. Core Web Vitals

| Metric | Target | Our Approach |
|---|---|---|
| LCP (Largest Contentful Paint) | < 2.5s | `priority={true}` on first listing image, preload hero image |
| CLS (Cumulative Layout Shift) | < 0.1 | All images have explicit sizes, no late-loading layout shifts |
| FID / INP (Interaction to Next Paint) | < 200ms | Server Components (no hydration cost), minimal client JS |

### Image Optimization

```tsx
// Primary image on listing detail — MUST be priority
<Image
  src={car.primaryImageUrl}
  alt={`${car.year} ${car.make} ${car.model}`}
  fill
  priority           // ← preloads in <head>
  sizes="(max-width: 768px) 100vw, 60vw"
/>
```

### Server Components

- [ ] Homepage hero: Server Component (no hydration)
- [ ] Featured listings: Server Component
- [ ] Car detail page: Server Component (client boundary only at gallery + inquiry modal)
- [ ] Dealer profile: Server Component

---

## 8. SEO Checklist Per Page

| Page | Title | Description | OG Image | JSON-LD | Canonical |
|---|---|---|---|---|---|
| Homepage | Platform default | Platform description | Homepage banner | WebSite | `/` |
| Cars list | "Cars for Sale" | "Browse N cars..." | Category image | None | `/cars` |
| Car detail | "{Year} {Make} {Model}" | Year/mileage/price/dealer | Primary car image | Car | `/cars/{slug}` |
| Dealer list | "Car Dealers" | Platform + dealers | Default | None | `/dealers` |
| Dealer profile | "{Name} — Dealer" | Dealer + city | Dealer logo | AutoDealer | `/dealers/{slug}` |
| Login/Register | "Login" / "Register" | — | — | None | noindex |
| Dashboard | — | — | — | None | noindex |

---

## 9. Common Mistakes to Avoid

- **Never use `<title>` directly** — always via `metadata` or `generateMetadata`
- **Don't set canonical to paginated URLs** — canonical always points to page 1 or the canonical form
- **Don't block Googlebot on any public page** — only dashboard and API should be in disallow
- **Never serve the same content on two URLs** — use redirects, not duplicates
- **JSON-LD must be valid** — test every schema type at [schema.org Validator](https://validator.schema.org/)
