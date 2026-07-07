# Task: Statistics Endpoints

> Ref: `docs/BACKEND.md`, `docs/ADMIN_ARCHITECTURE.md`
> Estimated time: 2–3 hours

---

## 1. Dashboard KPIs

```
GET /api/admin/statistics/summary
```

Response:
```json
{
  "totalListings": 1420,
  "activeListings": 890,
  "pendingReview": 34,
  "totalDealers": 65,
  "verifiedDealers": 48,
  "totalUsers": 3200,
  "totalInquiries": 4500,
  "newListingsThisMonth": 120,
  "newUsersThisMonth": 210
}
```

- [ ] `StatisticsSummary` DTO with all fields
- [ ] Queries: `COUNT(*)` with status filters — all in one native SQL or JPQL
- [ ] Cache result for 5 minutes (`@Cacheable`) to avoid DB spam on page refresh

---

## 2. Monthly Trends (12 months)

```
GET /api/admin/statistics/monthly?months=12
```

Response:
```json
{
  "listings": [
    { "month": "2026-01", "count": 85 },
    { "month": "2026-02", "count": 92 },
    ...
  ],
  "users": [ ... ],
  "inquiries": [ ... ]
}
```

- [ ] `MonthlyTrend` DTO: `month` (YYYY-MM), `count`
- [ ] `MonthlyStatistics` DTO: `listings`, `users`, `inquiries` (each a list of `MonthlyTrend`)
- [ ] Query: `GROUP BY DATE_TRUNC('month', created_at)` for last N months
- [ ] Default `months=12`, max `months=24`

---

## 3. Top Listings

```
GET /api/admin/statistics/top-listings?limit=10&metric=views
```

Response: list of `CarSummary` sorted by `viewCount` or `inquiryCount`

- [ ] `metric` param: `views` | `inquiries`
- [ ] `limit` param: 1–50, default 10
- [ ] Returns `CarSummary` DTO: id, make, model, year, price, status, viewCount, inquiryCount, dealerName, primaryImageUrl

---

## 4. Fuel Type Distribution

```
GET /api/admin/statistics/fuel-distribution
```

Response:
```json
[
  { "fuelType": "GASOLINE", "count": 520, "percentage": 58.4 },
  { "fuelType": "DIESEL", "count": 180, "percentage": 20.2 },
  ...
]
```

- [ ] `FuelDistribution` DTO: `fuelType`, `count`, `percentage`
- [ ] Query: `GROUP BY fuel_type` with total count for percentage calc

---

## 5. Price Range Histogram

```
GET /api/admin/statistics/price-histogram
```

Response:
```json
[
  { "rangeLabel": "$0–$5k",  "count": 45 },
  { "rangeLabel": "$5k–$10k", "count": 120 },
  { "rangeLabel": "$10k–$20k", "count": 310 },
  ...
]
```

- [ ] Buckets: 0–5k, 5k–10k, 10k–20k, 20k–50k, 50k–100k, 100k+
- [ ] `PriceHistogramBucket` DTO: `rangeLabel`, `min`, `max`, `count`

---

## 6. `StatisticsController.java`

- [ ] All endpoints require `ADMIN` role
- [ ] `@GetMapping` on each endpoint above
- [ ] Return types are response DTOs
- [ ] Add `@CrossOrigin` or rely on global CORS config

---

## 7. `StatisticsService.java`

- [ ] Each method maps to one endpoint above
- [ ] Use `@Repository` with native SQL queries for aggregate data
- [ ] Or use Spring Data JPA `@Query` with JPQL where possible
- [ ] Create `StatisticsRepository.java` with custom query methods

---

## 8. Verify

- [ ] `GET /api/admin/statistics/summary` returns all fields
- [ ] `GET /api/admin/statistics/monthly` returns 12 months of data
- [ ] Non-ADMIN token → 403
- [ ] Empty database: all counts return 0, no NullPointerException
- [ ] Monthly data: months with no activity still appear with `count: 0`
