# Task: Statistics Module

> Estimated time: 3–4 hours
> Prerequisite: Backend statistics endpoints complete (`phase-3-backend/04-statistics.md`)

---

## Module Structure

```
src/modules/statistics/
├── index.ts
├── views/
│   └── StatisticsPage.tsx     ← lazy loaded
├── components/
│   ├── KpiCards.tsx           ← 4-5 KPI number cards
│   ├── MonthlyTrendsChart.tsx ← line chart (Recharts)
│   ├── FuelDistributionChart.tsx ← pie chart
│   ├── PriceHistogramChart.tsx ← bar chart
│   └── TopListingsTable.tsx   ← top 10 by views/inquiries
└── hooks/
    └── useStatistics.ts
```

---

## Lazy Loading (Important for Performance)

- [ ] `const Statistics = lazy(() => import('./pages/Statistics'))`
- [ ] Wrapped in `<Suspense fallback={<PageSpinner />}>` in `App.tsx`
- [ ] Recharts code NOT in the main bundle — loaded only when admin visits `/statistics`

---

## `StatisticsPage.tsx`

- [ ] Route: `/statistics`
- [ ] Protected: `requiredPermission="statistics.read"`
- [ ] Date range picker at top (last 30 days / 3 months / 6 months / 12 months)
- [ ] Layout: KPI row → charts grid (2 col) → top listings table

---

## `KpiCards.tsx`

- [ ] Grid: 2 col mobile, 4 col lg
- [ ] Cards (from `GET /api/admin/statistics/summary`):
  - Total Listings (with +X new this month)
  - Active Listings
  - Pending Review (with link to `/moderation`)
  - Total Dealers
  - Total Inquiries

### `StatCard` component

- [ ] Large number (e.g. "1,420")
- [ ] Label below ("Total Listings")
- [ ] Optional delta badge: "+12 this month" in green
- [ ] Loading: skeleton

---

## `MonthlyTrendsChart.tsx`

- [ ] Recharts `LineChart` with 3 lines: listings (blue), users (green), inquiries (purple)
- [ ] X-axis: month labels ("Jan", "Feb", ...)
- [ ] Y-axis: count
- [ ] Legend at bottom
- [ ] Tooltip on hover
- [ ] Responsive: `<ResponsiveContainer width="100%" height={300}>`
- [ ] Loading: `<Skeleton className="h-72 w-full" />`

---

## `FuelDistributionChart.tsx`

- [ ] Recharts `PieChart`
- [ ] One slice per fuel type
- [ ] Custom colors: Gasoline=amber, Diesel=blue, Electric=green, Hybrid=teal
- [ ] Center label: total listings
- [ ] Tooltip: fuel type + count + percentage

---

## `PriceHistogramChart.tsx`

- [ ] Recharts `BarChart`
- [ ] X-axis: price ranges ("$0–5k", "$5–10k", ...)
- [ ] Y-axis: listing count
- [ ] Bar color: primary-500
- [ ] Tooltip on hover

---

## `TopListingsTable.tsx`

- [ ] Toggle: "By Views" / "By Inquiries" (SegmentedControl)
- [ ] Table columns: rank, thumbnail, listing title, dealer, views, inquiries
- [ ] Links to car detail page
- [ ] Limit: 10 rows

---

## Verify

- [ ] Statistics page is NOT in the initial JS bundle (verify in browser Network tab)
- [ ] All charts render with real data from backend
- [ ] Charts are responsive (resize browser window)
- [ ] Tooltips work on hover
- [ ] Top listings table: clicking a row navigates to car detail
- [ ] Empty data: charts render empty state (no crash)
