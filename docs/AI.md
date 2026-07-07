# AI Guide

The platform uses AI in four areas: content moderation, smart search, listing assistance, and price intelligence.
Every AI feature has a free fallback — the platform never breaks if an API is unavailable or over budget.

---

## 1. AI Features Overview

| Feature                                      | Who benefits                        | Cost tier                 |
| -------------------------------------------- | ----------------------------------- | ------------------------- |
| Content moderation (text + images + video)   | Admin — less manual review          | Free                      |
| AI Price Advisor ("Great Deal / Overpriced") | Buyers — instant trust signal       | Free (internal algorithm) |
| Natural language search                      | Buyers — find cars without filters  | Paid (cheap)              |
| AI Description Generator                     | Dealers — faster listing creation   | Paid (cheap)              |
| VIN Auto-fill                                | Dealers — pre-fill specs from VIN   | Free                      |
| Listing badge flags                          | Buyers — Rəsmi, VİN, Kredit, Barter | Free (DB fields)          |

---

## 2. Content Moderation

Every listing is automatically scanned before it enters the review queue.
The pipeline runs in this exact order — fastest and cheapest checks first.

```
Listing submitted
    │
    ▼
[1] bad-words (profanity)     — instant, local library, FREE
    │ if CRITICAL → auto-reject
    ▼
[2] OpenAI Moderation API     — hate / harassment / sexual / violence, FREE unlimited
    │ if CRITICAL → auto-reject with reason
    ▼
[3] NSFW.js (TensorFlow)      — image scan, runs on server, FREE
    │ if score > 0.85 → auto-reject
    │ if score 0.60–0.85 → flag for human review
    ▼
[4] FFmpeg + NSFW.js          — video frame extraction + scan, FREE
    │ if any frame > 0.85 → auto-reject
    ▼
Result:
  SAFE     → auto-approve, listing goes active
  WARNING  → sent to moderation queue (human reviews)
  CRITICAL → auto-rejected, dealer notified with reason
```

### Services Used

| Service                                          | Purpose                                | Cost                            |
| ------------------------------------------------ | -------------------------------------- | ------------------------------- |
| `bad-words` npm package                          | Profanity/slur detection               | $0                              |
| OpenAI Moderation API (`omni-moderation-latest`) | Text content policy                    | $0 — completely free, unlimited |
| NSFW.js + TensorFlow.js                          | Image NSFW detection, runs on-server   | $0 — no external calls          |
| FFmpeg                                           | Extract frames from video for scanning | $0                              |

**Total moderation cost: $0/month, unlimited volume.**

### Why This Works

- OpenAI's Moderation API is a separate endpoint from their paid chat/completion APIs — it is permanently free with no rate limit
- NSFW.js runs on your server using TensorFlow.js — no external API calls at all
- The only external cost would be Sightengine (optional cloud fallback) — only needed if NSFW.js confidence is inconclusive and you want a second opinion

### Optional: Sightengine Fallback (not required at launch)

If NSFW.js confidence is between 0.40–0.60 (uncertain), optionally call Sightengine:

- Free tier: 500 calls/month
- After free tier: $0.0009/call (~$4.50 per 5,000 calls)
- When quota exhausted: flag for human review instead

---

## 3. AI Price Advisor

Shows a badge on every listing card: **Great Deal / Good Price / Fair / Overpriced**.

This is the single most impactful buyer-facing feature. It builds trust instantly.

### Phase 1 — Statistical (launch day, no ML)

```java
// For each listing, compare against similar listings in same bucket:
// Bucket = make + model + year±1 + condition

BigDecimal median = carRepository.findMedianPrice(make, model, year, condition);
double diff = (listingPrice - median) / median * 100;

PriceBadge badge;
if      (diff < -10) badge = GREAT_DEAL;
else if (diff < -5)  badge = GOOD_PRICE;
else if (diff < +5)  badge = FAIR;
else if (diff < +10) badge = HIGH_PRICE;
else                 badge = OVERPRICED;
```

- Recomputed nightly for all active listings (scheduled job)
- Stored as `price_badge` column on `cars` table — no runtime query on page load
- Shown as colored badge: green / teal / gray / orange / red

### Phase 2 — ML (when 1,000+ listings exist)

Dedicated FastAPI microservice called `ml-service`:

```
GET /price-estimate?make=Toyota&model=Corolla&year=2020&mileage=45000&fuel=GASOLINE
→ {
    "estimatedFairPrice": 18200,
    "confidence": 0.87,
    "priceRange": { "low": 16800, "high": 19600 },
    "badge": "GREAT_DEAL",
    "insight": "Priced $1,400 below market average for this model"
  }
```

- Spring Boot calls this service as a regular HTTP dependency
- Model trained on: make, model, year, mileage, fuel, transmission, condition, color, location
- Python + scikit-learn or XGBoost — standard regression
- Falls back to Phase 1 statistical method if ML service is unavailable

**Cost: $0** — model runs on your own server.

---

## 4. Natural Language Search

Replaces dropdown filters for buyers who don't know exactly what they want.
(Research shows 70% of buyers are undecided on make/model when they start searching.)

### How It Works

```
User types: "reliable family car, max 15000, not too much mileage"

→ Spring Boot sends to OpenAI:
  System: "Convert this car search query into JSON filters. Available fields: make, model,
           priceMin, priceMax, mileageMax, fuelType[], transmission[], condition, bodyType[]"
  User: "reliable family car, max 15000, not too much mileage"

→ OpenAI returns:
  {
    "priceMax": 15000,
    "mileageMax": 80000,
    "bodyType": ["SEDAN", "SUV", "MINIVAN"],
    "condition": "USED"
  }

→ Spring Boot uses these as regular filters → returns results
```

### Cost

- Model: `gpt-4o-mini` — cheapest capable model
- ~50 input tokens + ~80 output tokens per search = ~$0.00002 per search
- 10,000 searches/day → ~$0.20/day → **~$6/month**
- Budget cap: set hard monthly limit in OpenAI dashboard (e.g. $20)

### Fallback

If OpenAI is unavailable or over budget:

- Show standard filter UI instead — no user-visible error
- Log: `AI_SEARCH_FALLBACK` reason for admin monitoring

---

## 5. AI Description Generator

Dealers fill in specs → click "Generate description" → AI writes a professional paragraph.

### Input → Output

```
Input (dealer filled):
  make: Toyota, model: Corolla, year: 2022, mileage: 34000, condition: USED,
  fuelType: GASOLINE, transmission: AUTOMATIC, color: White, features: [Leather, AC, Camera]

Output (GPT writes):
  "This 2022 Toyota Corolla is in excellent used condition with just 34,000 km on the clock.
   Finished in clean White with an automatic transmission, it's powered by a reliable gasoline
   engine and comes loaded with leather seats, full climate control, and a rear camera.
   A well-maintained, practical choice — ideal for daily commuting or family use."
```

### Cost

- Model: `gpt-4o-mini`
- ~120 input tokens + ~150 output tokens per generation = ~$0.00006
- 100 generations/day → **~$0.18/month**
- Free tier: 3 generations per dealer per month

### Fallback

If OpenAI unavailable: show "AI generator temporarily unavailable, please write your description manually."

---

## 6. VIN Auto-fill

Dealer enters a 17-character VIN → form pre-fills make, model, year, engine, transmission, fuel type, body type.

### Data Source (Free → Paid fallback)

```
1. NHTSA API (free, unlimited)
   GET https://vpic.nhtsa.dot.gov/api/vehicles/decodevin/{vin}?format=json
   → Works for all vehicles sold in the US (most modern international cars)
   → Free, no API key required

2. VINaudit (fallback for vehicles not found in NHTSA)
   → Free tier: 500 lookups/month
   → Paid: $0.10/lookup
   → Only called if NHTSA returns empty results
```

**Cost: $0 in most cases.** VINaudit only needed for rare vehicles not in NHTSA database.

---

## 7. Admin AI Control Panel

The admin panel has a dedicated **AI & Services** page visible only to `settings.manage` permission.

### What It Shows

```
Service               Status    Cost/month    Usage              Health
─────────────────────────────────────────────────────────────────────────
OpenAI Moderation     🟢 Online  $0           Unlimited          23ms
NSFW.js (local)       🟢 Active  $0           On-server          —
OpenAI GPT-4o-mini    🟢 Online  ~$7.20       41,200 AI searches  31ms
                                              1,400 descriptions
Sightengine           🟡 Active  $0 (420/500) 420 of 500 free    45ms
NHTSA VIN API         🟢 Online  $0           1,840 lookups      120ms
VINaudit              ⚪ Standby  —            0 calls (fallback only)
```

### Feature Toggles

Each AI feature can be turned on/off from this panel without a deployment:

```
Feature                         Status      Limit
────────────────────────────────────────────────────────
AI Natural Language Search      [ON]        50 searches/user/day
AI Description Generator        [ON]        3 generations/user/month (free tier)
VIN Auto-fill                   [ON]        NHTSA primary / VINaudit fallback
Image Moderation                [ON]        NSFW.js primary / Sightengine fallback
Text Moderation                 [ALWAYS ON] Cannot disable (free, no reason to)
AI Price Advisor                [ON]        Nightly recompute for all listings
```

Toggles are stored in the database (`ai_settings` table), read by backend on each request via a cached config service (cache TTL: 60 seconds — no DB call on every request).

### Budget Alerts

```
Alert Rule                                  Action
────────────────────────────────────────────────────────────────────
OpenAI monthly spend > $40                  Email admin + in-panel warning
OpenAI monthly spend > $50 (hard cap)       Set in OpenAI dashboard — API blocked
Sightengine free tier > 450 calls           Email admin: "80 free calls remaining"
Sightengine free tier exhausted             Auto-switch to NSFW.js-only (no downtime)
VINaudit free tier > 450 calls              Email admin: switch to NHTSA-only
```

---

## 8. Database Tables for AI

```sql
-- AI feature toggles — admin editable
CREATE TABLE ai_settings (
  key          VARCHAR(100) PRIMARY KEY,   -- 'ai_search_enabled', 'description_gen_enabled'
  value        VARCHAR(500) NOT NULL,      -- 'true', 'false', '50'
  description  TEXT,
  updated_at   TIMESTAMP DEFAULT NOW(),
  updated_by   BIGINT REFERENCES users(id)
);

-- Usage tracking per feature per day
CREATE TABLE ai_usage_log (
  id           BIGSERIAL PRIMARY KEY,
  service      VARCHAR(50) NOT NULL,       -- 'openai_search', 'openai_description', 'sightengine'
  feature      VARCHAR(50) NOT NULL,       -- 'natural_language_search', 'description_gen'
  user_id      BIGINT REFERENCES users(id),
  tokens_used  INTEGER,
  cost_usd     DECIMAL(10,6),             -- e.g. 0.000023
  success      BOOLEAN DEFAULT TRUE,
  created_at   TIMESTAMP DEFAULT NOW()
);
CREATE INDEX idx_ai_usage_log_service_date ON ai_usage_log(service, created_at);

-- Price badge stored per listing (recomputed nightly)
ALTER TABLE cars ADD COLUMN price_badge VARCHAR(20);
-- Values: GREAT_DEAL, GOOD_PRICE, FAIR, HIGH_PRICE, OVERPRICED, INSUFFICIENT_DATA
ALTER TABLE cars ADD COLUMN price_badge_updated_at TIMESTAMP;
ALTER TABLE cars ADD COLUMN estimated_fair_price DECIMAL(12,2);
```

---

## 9. Cost Summary

| Phase                                               | Monthly AI Cost            |
| --------------------------------------------------- | -------------------------- |
| Launch (0–500 listings)                             | **$0** — all on free tiers |
| Early growth (500–5,000 listings, ~1K searches/day) | **~$2–5/month**            |
| Scaling (50,000 listings, ~10K searches/day)        | **~$35/month**             |
| Large scale (500K listings, 100K searches/day)      | **~$200/month**            |

The only meaningful cost at scale is GPT-4o-mini for AI search. Everything else (moderation, price advisor, VIN, image scanning) remains free or near-free regardless of volume.

---

## 10. Rules

- **Never block a user action waiting for an AI response** — AI is always async or has an instant fallback
- **Never expose AI costs or API keys to the frontend** — all AI calls happen server-side only
- **Log every paid AI call** to `ai_usage_log` — admin dashboard needs real data, not estimates
- **Always degrade gracefully** — AI features fail silently, core platform never breaks
- **Hard budget cap in OpenAI dashboard** — even if code has a bug, max spend is capped externally
