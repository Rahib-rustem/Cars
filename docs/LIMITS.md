# Platform Limits Guide

> **2026-11-05 — rewritten against the code.** The previous version described a Tier 1 / Tier 2
> dealer limit system (5 / 50 active listings, 3 / 10 new per day, 30 / 90-day duration, per-tier
> media sizes, `dealer_overrides`, a future "Pro" tier). **None of that was ever enforced** —
> `DealerTier` is an enum with no checks behind it, and `dealer_overrides` has no code. This file
> now lists only what the backend actually enforces, with the class and property that does it.
>
> | Before (this file said) | Now (code does) |
> |---|---|
> | Tier 1: 5 active, 3/day; Tier 2: 50 active, 10/day | Same for every seller: 5 creates/hour, 10/day, at most 5 pending review (§2) |
> | 30 / 90-day listing duration by tier | Every ACTIVE listing expires 30 days after creation or last bump (§3) |
> | Media limits differ per tier | One set for everyone — `ListingMediaLimits` (§4) |
> | Admin overrides via `dealer_overrides` | No overrides exist (§6) |
> | Future paid "Pro" tier | Not planned — the platform is free (§7) |

All services are free. Limits exist to prevent spam and protect infrastructure.
**The backend always validates; the frontend only shows friendly messages.**

---

## 1. Buyer Limits

| Feature | Limit | Enforced by |
|---|---|---|
| Browse & search | Unlimited | — |
| Saved favorites | 50 listings | `FavoriteService.MAX_FAVORITES` → 409 `favorite.limit_reached` |
| Reveal a seller's phone | 30 per IP per 10 min | `ContactRevealRateLimiter` (`app.contact-reveal.ip-max`, `ip-window-minutes`) |
| Send inquiries | No limit today | — |

---

## 2. Listing Creation (every seller — buyer or dealer)

| Rule | Default | Property | Enforced by |
|---|---|---|---|
| New listings per hour | 5 · **active salon 50** | `app.listing.create.max-per-hour` · `…salon.max-per-hour` | `ListingAbuseGuard.assertCanCreate` / `assertCanPublishDraft` → 429 `LISTING_CREATE_RATE_LIMIT` |
| New listings per day | 10 · **active salon 200** | `app.listing.create.max-per-day` · `…salon.max-per-day` | same |
| Listings waiting for review at once | 5 · **active salon 50** | `app.listing.create.max-pending` · `…salon.max-pending` | same → 429 `LISTING_PENDING_LIMIT` |
| Duplicate (same VIN, or same make/model/year/mileage by the same seller) | refused | — | same → 409 `LISTING_DUPLICATE` |
| Abuse strikes before the account is disabled | 3 within 48 h | `app.listing.abuse.max-strikes`, `strike-window-hours` | `ListingAbuseGuard.onModerationReject` (only junk/abuse reject codes count, never form mistakes) |

There is **no cap on the number of active listings**, for buyers or dealers.

**2026-11-05:** an active salon (`salonStatus = ACTIVE`) got its own volume quota (50 / 200 / 50)
so bulk import is usable — before, every seller had 5 / 10 / 5. Publishing a bulk-import draft
counts like creating a listing. Bulk import itself: one file ≤ 2 MB and ≤ 200 rows, ≤ 20 file
checks per hour per dealer (`ListingImportService`); bulk actions ≤ 100 listings per request
(`BulkListingService`).

---

## 3. Listing Lifetime

| Rule | Value | Enforced by |
|---|---|---|
| Auto-expiry | ACTIVE listing not created/bumped in the last 30 days → `EXPIRED` (hourly job) | `CarService.expireStaleListings` |
| Bump ("irəli çək") | once per rolling 24 h since creation or last bump; also the way to bring an EXPIRED listing back | `CarService.bumpListing`, `BUMP_COOLDOWN` |
| View counting | one view per (IP, listing) per 15 min | `ViewCountRateLimiter` (`app.car-view.dedupe-window-minutes`) |

---

## 4. Media Limits

One set for everyone — see `docs/MEDIA.md` for the full rules (these values are not to be changed
without the owner's explicit decision).

| Item | Limit | Constant |
|---|---|---|
| Photos per listing | max 25 | `ListingMediaLimits.MAX_IMAGES` |
| Videos per listing | max 1 | `ListingMediaLimits.MAX_VIDEOS` |
| Photo file size | 10 MB | `ListingMediaLimits.MAX_IMAGE_BYTES` |
| Video file size | 200 MB | `ListingMediaLimits.MAX_VIDEO_BYTES` |
| Video duration (after trim) | 90 s | `ListingMediaLimits.MAX_VIDEO_SECONDS` |
| Stored photo | 1024×768 box, JPEG q87 | `ListingPhotoStandard` |

---

## 5. Auth & API Rate Limits

| Endpoint | Limit | Property |
|---|---|---|
| `POST /api/auth/otp/send` | 3 per number per 10 min; 10 per IP per 10 min | `app.otp.ip-max-sends`, `ip-window-minutes` |
| `POST /api/auth/otp/verify` | 3 attempts per code, code lives 5 min | `app.otp.max-attempts`, `expiry-minutes` |
| `POST /api/auth/login` (admin panel only) | 10 failures per email or IP per 15 min → 429 | `app.login.max-failures`, `window-minutes` |
| `POST /api/auth/forgot-password` (admin only) | 3 per hour per account | `app.password-reset.max-requests-per-hour` |
| Public customs calculator | 20 per IP per 10 min | `app.customs.public-rate.ip-max`, `ip-window-minutes` |

Full auth details: `docs/flows/auth/FLOW.md` §5.

---

## 6. Admin Overrides

None. The `dealer_overrides` table exists in the schema but nothing reads or writes it.

---

## 7. Paid Tiers

Not planned. The platform is free; VIP / featured placement / paid packages are explicitly out of
scope (owner decision, 2026-11-05 — see `docs/planning/dealer-growth-tasks.md`).
