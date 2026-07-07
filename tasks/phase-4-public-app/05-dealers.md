# Task: Dealers Module (Public App)

> Estimated time: 2–3 hours

---

## Module Structure

```
src/modules/dealers/
├── views/
│   ├── DealersListView.tsx
│   └── DealerDetailView.tsx
├── components/
│   ├── DealerCard.tsx            ← card used on dealers list page
│   ├── DealerListingGrid.tsx     ← dealer's listings on their profile
│   └── DealerContactCard.tsx     ← dealer contact info block
└── hooks/
    ├── useDealersList.ts
    └── useDealerDetail.ts
```

---

## Dealers List Page (`/dealers`)

- [ ] Metadata: `title: 'Car Dealers | Cars Platform'`
- [ ] SSR: fetch paginated dealers from `GET /api/dealers`
- [ ] `DealerCard`: logo, company name, city, listing count, "View Listings" link
- [ ] Grid: 2 col mobile, 3 col md, 4 col xl
- [ ] Loading: skeleton cards
- [ ] Empty: no-dealers empty state

---

## Dealer Profile Page (`/dealers/[slug]`)

### Server Component

- [ ] Fetch dealer by slug: `GET /api/dealers/slug/{slug}`
- [ ] Fetch dealer's active listings: `GET /api/cars?dealerId={id}&status=ACTIVE`
- [ ] `generateMetadata`:
  - `title: '{companyName} — Car Dealer in {city}'`
  - `description`: "Browse listings from {companyName} in {city}..."
  - OG image: dealer logo
- [ ] `generateStaticParams`: pre-generate all dealer pages
- [ ] JSON-LD: `AutoDealer` schema with address, phone

### Components

- [ ] Dealer header: logo, company name, verified badge (if verified), city, since date
- [ ] Contact info: phone, email (obfuscated until "show" button clicked)
- [ ] `DealerListingGrid`: dealer's active listings with pagination

---

## Verify

- [ ] Dealers list SSR — visible in page source
- [ ] Dealer profile shows all their active listings
- [ ] Structured data: AutoDealer schema in Google Rich Results Test
- [ ] Verified badge shows only for verified dealers
