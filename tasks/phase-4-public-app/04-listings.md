# Task: Listings Module (Public App)

> Ref: `docs/FRONTEND.md`, `docs/SEO.md`, `docs/MEDIA.md`
> Estimated time: 8–10 hours (largest module)

---

## Module Structure

```
src/modules/listings/
├── views/
│   ├── HomepageView.tsx          ← landing page with hero + featured
│   ├── CarsListView.tsx          ← search + results grid
│   └── CarDetailView.tsx         ← single listing detail
├── components/
│   ├── home/
│   │   ├── HeroSection.tsx       ← headline + quick search bar
│   │   ├── QuickSearchBar.tsx    ← make/model/price inline form
│   │   ├── FeaturedListings.tsx  ← 8 featured cars
│   │   └── CategoryBrowse.tsx    ← browse by fuel type, body type
│   ├── list/
│   │   ├── SearchFilters.tsx     ← sidebar filter panel
│   │   ├── CarGrid.tsx           ← responsive cards grid
│   │   ├── CarCard.tsx           ← single car card
│   │   ├── SortBar.tsx           ← results count + sort dropdown
│   │   └── ActiveFilters.tsx     ← active filter chips
│   ├── detail/
│   │   ├── CarGallery.tsx        ← photo/video gallery
│   │   ├── CarSpecs.tsx          ← specs grid
│   │   ├── CarDescription.tsx    ← sanitized HTML description
│   │   ├── DealerCard.tsx        ← dealer info + contact button
│   │   ├── InquiryModal.tsx      ← contact dealer modal
│   │   └── SimilarListings.tsx   ← 4 similar cars
│   └── create/
│       ├── CreateListingForm.tsx ← multi-step form wrapper
│       └── steps/
│           ├── Step1VehicleInfo.tsx
│           ├── Step2Specs.tsx
│           ├── Step3Media.tsx    ← ImageUploader + VideoUploader
│           └── Step4Review.tsx
├── hooks/
│   ├── useCarsList.ts
│   ├── useCarDetail.ts
│   ├── useCarsFilters.ts
│   ├── useCreateListing.ts
│   └── useInquiry.ts
├── services/
│   └── carsApi.ts               ← API functions for this module
├── validation/
│   └── createListingSchema.ts   ← Zod schema for create form
└── models/
    └── listing-form.types.ts
```

---

## Homepage (`/`)

- [ ] `HeroSection`: full-width background, headline "Find Your Perfect Car", `QuickSearchBar`
- [ ] `QuickSearchBar`: make (select), model (text input), max price (input), "Search" button
  - On submit: navigates to `/cars?make=Toyota&priceMax=20000`
- [ ] `FeaturedListings`: fetch 8 ACTIVE cars sorted by `viewCount DESC` — SSR
- [ ] `CategoryBrowse`: electric / gasoline / diesel / hybrid — each links to `/cars?fuelType=ELECTRIC`
- [ ] All above are Server Components — zero client JS
- [ ] Homepage JSON-LD: `WebSite` schema with `SearchAction`
- [ ] Metadata: platform default title + description

---

## Cars List Page (`/cars`)

### Search Filters (client component)

- [ ] Make (select — dynamic from API `GET /api/cars/makes`)
- [ ] Model (text — filters based on selected make)
- [ ] Year range (two inputs: from/to)
- [ ] Price range (RangeSlider)
- [ ] Mileage max (input)
- [ ] Fuel type (CheckboxGroup)
- [ ] Transmission (CheckboxGroup)
- [ ] Condition (RadioGroup: All / New / Used)
- [ ] Body type (CheckboxGroup)
- [ ] Location (input)
- [ ] "Apply Filters" button + "Clear All" link
- [ ] Active filters shown as dismissible Badge chips above results

### Results Grid

- [ ] Sort: Newest / Price low-high / Price high-low / Mileage
- [ ] Results count: "142 cars found"
- [ ] `CarCard`: primary image, year/make/model, price, mileage, fuel type, transmission, location, dealer name
- [ ] Responsive: 1 col mobile, 2 col sm, 3 col lg, 4 col xl
- [ ] Loading: skeleton cards (not spinner)
- [ ] Empty: `EmptyState` with "Try adjusting your filters"
- [ ] Pagination at bottom

### SEO on List Page

- [ ] `generateMetadata`: title changes with filters: `"Used Toyota Cars for Sale | Cars Platform"`
- [ ] Canonical: `/cars` without filters (avoids duplicate content)
- [ ] `noIndex` on paginated pages beyond page 1 (optional but clean)

---

## Car Detail Page (`/cars/[slug]`)

### Server Component (SSR)

- [ ] Fetch car by slug via `GET /api/cars/slug/{slug}`
- [ ] Increment view count via `POST /api/cars/{id}/view` (fire-and-forget)
- [ ] `generateMetadata`: full title, description, OG image
- [ ] `generateStaticParams`: pre-generate top 1000 listings at build time
- [ ] JSON-LD: `Car` schema

### Components

- [ ] `CarGallery`: photo thumbnails + full-size viewer + video player (hls.js)
- [ ] `CarSpecs`: grid of all specs (year, make, model, mileage, fuel, transmission, color, etc.)
- [ ] `CarDescription`: sanitized HTML (`DOMPurify` or `sanitize-html`)
- [ ] `DealerCard`: logo, company name, "Contact Dealer" button
- [ ] `InquiryModal`: form with name, email, phone, message, car reference
- [ ] `SimilarListings`: 4 cards, same make or similar price — SSR

### `InquiryModal`

- [ ] Fields: name, email, phone, message
- [ ] If logged in: pre-fill name + email from session
- [ ] Validation: all required, email format, message min 20 chars
- [ ] Submit: `POST /api/inquiries`
- [ ] Success: modal closes, success toast: "Message sent! The dealer will contact you soon."

---

## Create Listing (`/dashboard/create`)

- [ ] Protected: requires DEALER or ADMIN role
- [ ] Multi-step (Stepper component):
  - Step 1: Make, Model, Year, Condition, Body Type
  - Step 2: Price, Mileage, Color, Fuel Type, Transmission, Engine, Doors, Seats, VIN, Location, Description
  - Step 3: Photos (ImageUploader — up to 20) + Video (VideoUploader — optional)
  - Step 4: Review all → Submit
- [ ] Validation per step: can't proceed to next step with errors
- [ ] Step 3: pre-signed URL upload flow (see `docs/MEDIA.md`)
- [ ] Submit: `POST /api/cars` → redirect to `/dashboard/listings`
- [ ] Toast on success: "Listing submitted for review!"

---

## Verify

- [ ] Homepage loads without JS (view source — car cards in HTML)
- [ ] Search filters update URL params and re-fetch results
- [ ] Car detail page: structured data visible in Google's Rich Results Test
- [ ] Inquiry form: submits, success toast shown, inquiry in DB
- [ ] Create listing: all 4 steps work, images upload, listing appears in dashboard
