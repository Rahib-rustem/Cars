# Platform Limits Guide

All services are free at launch. Limits exist to prevent spam and protect infrastructure — not to force upgrades.
Every limit has a clear upgrade path (Tier 1 → Tier 2 verified dealer).

---

## 1. Buyer Limits

| Feature | Limit | Reason |
|---|---|---|
| Browse & search | Unlimited | Core experience, never limited |
| AI natural language search | 20/day | GPT API cost protection |
| Save favorites | 50 listings | DB storage |
| Send inquiries | 5/day | Anti-spam |
| Compare cars side-by-side | 3 at once | UX clarity |
| Accounts per phone number | 1 | Identity integrity |

---

## 2. Dealer Limits

### Tier 1 — Regular Dealer (unverified)

| Feature | Limit |
|---|---|
| Active listings | 5 total |
| Photos per listing | 10 |
| Videos per listing | 1 |
| New listings per day | 3 |
| AI description generator | **Unlimited** |
| VIN auto-fill | 10/month |
| Listing duration | 30 days (auto-expires, can renew) |
| Dealer profile page | Basic (no cover photo, no services) |
| Listing analytics | No |

### Tier 2 — Verified Salon

| Feature | Limit |
|---|---|
| Active listings | 50 total |
| Photos per listing | 20 |
| Videos per listing | 2 |
| New listings per day | 10 |
| AI description generator | **Unlimited** |
| VIN auto-fill | Unlimited |
| Listing duration | 90 days (auto-expires, can renew) |
| Dealer profile page | Full (cover photo, logo, services, map, working hours) |
| Listing analytics | Yes (views, inquiries, click-through per listing) |
| Verification badges | Salon, Rəsmi (if brand authorization submitted) |

---

## 3. AI Feature Limits

| Feature | Buyers | Tier 1 Dealer | Tier 2 Dealer |
|---|---|---|---|
| AI natural language search | 20/day | 20/day | 50/day |
| AI description generator | N/A | Unlimited | Unlimited |
| VIN auto-fill | N/A | 10/month | Unlimited |
| AI Price Badge (view) | Unlimited | Unlimited | Unlimited |

**AI description generator is unlimited for all dealers** — cost is ~$0.00006 per generation, negligible at any scale. This is a differentiator vs turbo.az and should be marketed as "Free AI for every listing."

---

## 4. Media Limits

| Item | Tier 1 | Tier 2 |
|---|---|---|
| Max image size | 10 MB each | 10 MB each |
| Allowed image formats | JPEG, PNG, WebP | JPEG, PNG, WebP |
| Max video size | 200 MB | 500 MB |
| Max video duration | 60 seconds | 90 seconds |
| Video formats | MP4, MOV, AVI | MP4, MOV, AVI |
| Total storage per listing | ~100 MB | ~300 MB |

---

## 5. How Limits Are Enforced

**Rule: backend always validates. Frontend shows friendly messages.**

Frontend never trusts itself to enforce limits — it only shows the current state. All enforcement is on the backend before any DB write.

```java
// Example: before creating a listing
int activeCount = carRepository.countActiveByDealer(dealerId);
int dailyCount  = carRepository.countCreatedTodayByDealer(dealerId);
int maxActive   = getMaxActiveListings(dealer);   // checks override table first
int maxDaily    = getMaxDailyListings(dealer);

if (activeCount >= maxActive) {
    throw new LimitExceededException("MAX_ACTIVE_LISTINGS", maxActive);
}
if (dailyCount >= maxDaily) {
    throw new LimitExceededException("MAX_DAILY_LISTINGS", maxDaily);
}
```

**Frontend message when limit hit:**
```
"You have reached your limit of 5 active listings.
 Delete an existing listing or apply for Salon verification
 to increase your limit to 50."
 
 [ Apply for Verification → ]   [ Manage My Listings → ]
```

The message always tells the user exactly what to do next — and verification is the natural next step.

---

## 6. Admin Overrides

Super admin can set custom limits for any dealer, overriding tier defaults.
Useful for strategic partnerships or testing.

```sql
CREATE TABLE dealer_overrides (
  dealer_id           BIGINT PRIMARY KEY REFERENCES dealers(id),
  max_active_listings INTEGER,    -- NULL = use tier default
  max_daily_listings  INTEGER,    -- NULL = use tier default
  ai_search_daily     INTEGER,    -- NULL = use tier default
  reason              TEXT NOT NULL,
  set_by              BIGINT REFERENCES users(id),
  set_at              TIMESTAMP DEFAULT NOW()
);
```

Override resolution order:
```
1. Check dealer_overrides table (most specific)
2. Check dealer tier (Tier 1 vs Tier 2)
3. Fall back to platform defaults
```

---

## 7. Listing Expiry

Listings auto-expire after their duration (30 or 90 days).

- 3 days before expiry: email + in-app notification "Your listing expires soon"
- On expiry: status → `EXPIRED`, removed from public search
- Dealer can renew from dashboard (resets duration, resets to PENDING_REVIEW if content changed)
- Expired listings kept in DB for 6 months, then soft-deleted

---

## 8. Rate Limiting (API level)

Applied via Spring's rate limiting or a simple Redis counter:

| Endpoint | Limit |
|---|---|
| `POST /api/auth/otp/request` | 10/hour per IP |
| `POST /api/auth/login` | 10/hour per IP |
| `POST /api/cars` (create listing) | 20/hour per dealer |
| `POST /api/inquiries` | 10/hour per user |
| `POST /api/ai/search` | 20/day per user |
| `POST /api/ai/description` | 100/day per dealer (burst protection) |
| `GET /api/cars/vin/{vin}` | 20/hour per dealer |

---

## 9. Future Paid Tiers (not at launch)

When the platform is ready to monetize, these limits become the free tier and a paid tier is introduced:

| Feature | Free (current) | Pro (future) |
|---|---|---|
| Active listings | 5 / 50 | Unlimited |
| Featured placement in search | No | Yes |
| Listing duration | 30 / 90 days | 180 days |
| Analytics | Basic / Full | + Export to CSV |
| Priority support | No | Yes |

No code changes needed to add paid tiers — the `dealer_overrides` table and tier system already support it. Only billing integration needs to be added.
