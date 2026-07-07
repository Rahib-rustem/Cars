# Task: SEO Setup

> Ref: `docs/SEO.md`, `docs/FRONTEND.md`
> Estimated time: 4–5 hours
> Critical: SEO is HOW buyers find listings — do this right before adding content.

---

## 1. Default Metadata (root layout)

- [ ] `title.template: '%s | Cars Platform'`
- [ ] `title.default: 'Buy & Sell Cars | Cars Platform'`
- [ ] `description`: compelling 150-char platform description
- [ ] `openGraph.type: 'website'`
- [ ] `openGraph.siteName`
- [ ] `openGraph.locale: 'en_US'`
- [ ] `twitter.card: 'summary_large_image'`
- [ ] `robots: { index: true, follow: true }`

---

## 2. URL Slug System

### `src/shared/utils/slugGenerator.ts`

- [ ] `generateCarSlug(car)` → `"2022-toyota-corolla-sedan-45000km-baku"`
  - Pattern: `{year}-{make}-{model}-{bodyType}-{mileage}km-{location}`
  - Lowercase, hyphens only, no special chars
  - Max 80 chars — truncate at last hyphen
- [ ] `generateDealerSlug(dealer)` → `"premium-cars-baku"`
- [ ] Both functions handle spaces, special characters, non-ASCII

### Database

- [ ] Add `slug VARCHAR(100) UNIQUE` to `cars` table: `V7__add_slug_to_cars.sql`
- [ ] Add `slug VARCHAR(100) UNIQUE` to `dealers` table: `V8__add_slug_to_dealers.sql`
- [ ] Backend: `CarService.createCar()` generates slug on create, ensures uniqueness (append `-2`, `-3` if collision)

---

## 3. Car Listing Page Metadata

### `app/cars/[slug]/page.tsx`

```typescript
export async function generateMetadata({ params }): Promise<Metadata> {
  const car = await getCarBySlug(params.slug)
  if (!car) return { title: 'Not Found' }
  return {
    title: `${car.year} ${car.make} ${car.model} — ${formatPrice(car.price)}`,
    description: `Buy ${car.year} ${car.make} ${car.model}. ${formatMileage(car.mileage)} · ${t(car.fuelType)} · ${car.location}. Contact ${car.dealerName} today.`,
    openGraph: {
      title: `${car.year} ${car.make} ${car.model}`,
      images: [{ url: car.primaryImageUrl, width: 1200, height: 630, alt: `${car.year} ${car.make} ${car.model}` }],
    },
    alternates: { canonical: `https://carsplatform.com/cars/${params.slug}` },
  }
}
```

- [ ] Above implemented
- [ ] `notFound()` called when `car === null`

---

## 4. JSON-LD Structured Data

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
      'unitCode': 'KMT'
    },
    'fuelType': car.fuelType,
    'color': car.color,
    'itemCondition': car.condition === 'NEW' ? 'NewCondition' : 'UsedCondition',
    'offers': {
      '@type': 'Offer',
      'price': car.price,
      'priceCurrency': 'USD',
      'availability': car.status === 'ACTIVE' ? 'InStock' : 'OutOfStock',
      'seller': { '@type': 'AutoDealer', 'name': car.dealerName }
    }
  }
}

export function dealerSchema(dealer: DealerResponse) { /* ... */ }
export function breadcrumbSchema(items: {name, url}[]) { /* ... */ }
```

- [ ] `carListingSchema()` — schema.org/Car
- [ ] `dealerSchema()` — schema.org/AutoDealer
- [ ] `breadcrumbSchema()` — schema.org/BreadcrumbList
- [ ] `homepageSchema()` — schema.org/WebSite with SearchAction
- [ ] Inject via `<script type="application/ld+json">` in each page's `<head>`

---

## 5. Sitemap (`app/sitemap.ts`)

```typescript
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const cars = await getAllActiveCars()
  const dealers = await getAllDealers()

  return [
    { url: 'https://carsplatform.com', lastModified: new Date(), changeFrequency: 'daily', priority: 1.0 },
    { url: 'https://carsplatform.com/cars', lastModified: new Date(), changeFrequency: 'hourly', priority: 0.9 },
    ...cars.map(car => ({
      url: `https://carsplatform.com/cars/${car.slug}`,
      lastModified: new Date(car.updatedAt),
      changeFrequency: 'daily',
      priority: 0.8,
    })),
    ...dealers.map(dealer => ({
      url: `https://carsplatform.com/dealers/${dealer.slug}`,
      lastModified: new Date(dealer.updatedAt),
      changeFrequency: 'weekly',
      priority: 0.7,
    })),
  ]
}
```

- [ ] Above implemented
- [ ] Sitemap accessible at `https://carsplatform.com/sitemap.xml`

---

## 6. `robots.ts`

- [ ] Allow all crawlers on public pages
- [ ] Disallow `/dashboard`, `/api/`
- [ ] Point to sitemap URL

---

## 7. Canonical URLs

- [ ] Every page has `alternates.canonical` set
- [ ] Car detail: `canonical = /cars/{slug}` (not `/cars/{id}`)
- [ ] Search results with filters: canonical points to `/cars` without query params (prevents duplicate pages)

---

## 8. Performance for SEO (Core Web Vitals)

- [ ] LCP (Largest Contentful Paint): primary listing image has `priority={true}` on detail page
- [ ] CLS (Cumulative Layout Shift): all images have explicit `width` and `height` or use `fill` with sized container
- [ ] FID/INP: no blocking JS on listing pages — use Server Components
- [ ] Homepage hero image: preloaded in `<head>` with `<link rel="preload">`

---

## 9. Verify

- [ ] `curl https://localhost:3000/cars/2022-toyota-corolla-baku` returns HTML with `<title>`, `<meta description>`, JSON-LD in source
- [ ] Sitemap accessible: `http://localhost:3000/sitemap.xml`
- [ ] Robots: `http://localhost:3000/robots.txt`
- [ ] Google Rich Results Test: paste listing URL, verify Car structured data detected
- [ ] Lighthouse SEO score: 100
