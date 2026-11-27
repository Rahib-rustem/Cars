# Dealers, Salon & Importer System

> **2026-08-30:** The live product is a **single dealer path**. Official is a make grant;
> Salon chip = live dealer + in-stock listing (physical salon is optional profile info);
> PDF is gone; WhatsApp is required on apply.
> Read **[BUSINESS_FLOW.md](./BUSINESS_FLOW.md)** for the current model and
> **[flows/dealer-onboarding/FLOW.md](./flows/dealer-onboarding/FLOW.md)** (2026-11-15) for the whole
> dealer journey step by step, verified against the code. This file still
> describes the older SHOWROOM vs IMPORTER split and will drift if used as the source of truth.
>
> **2026-11-14 (audit, BUSINESS_FLOW §16) — what below no longer matches the code:**
> - `ImporterApplicationService` / `importer_applications` / `/me/importer-application` are now
>   `BusinessApplicationService` / `business_applications` / `/me/business-application`
>   (`/admin/business-applications*`). Approve/reject accept only a `PENDING` application.
> - "Rəsmi" (§12) is per make: a live official dealer's in-stock listing is official only for a
>   make with an ACTIVE `OFFICIAL_REPRESENTATIVE` grant — before, every in-stock make.
> - Revoking a legacy `ORDER_LISTING` grant no longer touches by-order listings.
> - Public `verified` (§6) is `Dealer.verified` (admin trust flag) — before, `salonStatus == ACTIVE`.
> - Salon phone (§3): the login phone is a display fallback only; it is no longer copied into
>   `Dealer.phone`, and a salon without its own number can be submitted/published.
> - A blocked owner (`disableDealer`) blocks the whole team (`dealer.disabled`); admin delete runs
>   the account-deletion purge (listings, media, cache) and turns team members back into buyers.

This document describes the **as-built system at the time it was written** — every field, endpoint, status
transition and business rule below was verified against the code and the live
database schema at that time. It replaced an earlier version of this file that was written as a pre-build
spec and had drifted completely from what actually shipped (wrong table names, a fictional
single-tier verification model, no mention of importers at all).

---

## 1. The core split: two business types, two very different paths

A `Dealer` row can be one of two `businessType` values, and the platform treats them very
differently on purpose:

| | **SHOWROOM** | **IMPORTER** |
|---|---|---|
| Has a physical location? | Yes | No — sells by order |
| Needs a public salon profile? | Yes (logo, cover photos, address, hours…) | No |
| Verification | Two steps: business application, then a separate salon-profile review | One step: the business application itself |
| `Dealer.verified` after approval | Stays `false` — only flips true once the **salon profile** is separately reviewed and approved | Set to `true` immediately on application approval |
| Ever shown on the public site? | Yes, once `salonStatus = ACTIVE` | No — importers have no public listing page at all |
| What they get on approval | `salonStatus = DRAFT`, profile pre-seeded from the application | `DealerBrandAuthorization` rows (`ORDER_LISTING`) for each requested make |

The reasoning: an importer has nothing physical to verify beyond their documents (VÖEN, a
license) — those are already reviewed at the application step, so a second review would just be
bureaucracy. A showroom's whole value proposition *is* the physical location and storefront, so
that gets its own dedicated review with photos or Sən an admin can actually look at.

**Do not conflate the two approval concepts.** `Dealer.verified` (the "Doğrulanıb" badge) and
salon profile review (`salonStatus`/`profileChangeStatus`) are separate state machines that only
coincide for showrooms, and even then not automatically — see §3.

---

## 2. Data model

### `dealers` table (verified against the live schema)

| Column | Type | Notes |
|---|---|---|
| `company_name` | varchar(255) NOT NULL | |
| `description` | varchar(1000) | Salon "about" text — SHOWROOM only, in practice |
| `logo_url` | varchar(500) | |
| `cover_photo_url` / `cover_photo_urls` | varchar(500) / jsonb | Single-value column kept for legacy clients; `cover_photo_urls` is the real list (up to 5) |
| `website` | varchar(255) | |
| `address` / `addresses` | varchar(500) / jsonb | Same single+list pattern as covers — `addresses[0]` mirrors `address` |
| `city`, `country` | varchar | |
| `phone` | varchar(50) | **Optional extra salon contact number** — see §5, never the login phone |
| `email` | varchar(255) | **Optional salon contact email** — added this cycle, see §5. Never falls back to the account's login email |
| `whatsapp` | varchar(20) | |
| `working_hours` | text | Free text, `"HH:MM - HH:MM"` by convention (written by `WorkingHoursPicker`) |
| `offers_financing` / `offers_trade_in` / `offers_warranty` / `offers_test_drive` | boolean | Self-declared service flags shown on the public profile |
| `verified` | boolean NOT NULL default false | The "Doğrulanıb" badge — see §1/§3 for when this flips |
| `tier` | varchar(20) | `TIER_1` \| `TIER_2` — currently cosmetic; no enforced limit differences live in this code path |
| `slug` | varchar(100) UNIQUE | Generated once, on first successful approval |
| `salon_status` | varchar(30) NOT NULL default `NONE` | See the state machine in §3 |
| `pending_profile` | jsonb | A full draft `SalonProfileData` snapshot — see §3 |
| `profile_change_status` | varchar(20) NOT NULL default `NONE` | `NONE` \| `PENDING` \| `REJECTED` — tracks edits *after* the dealer is already live |
| `profile_reject_reason` | text | |
| `business_type` | varchar(20) NOT NULL default `SHOWROOM` | |
| `verified_at`, `verified_by` | timestamp, FK → users | |

### Related tables

- **`importer_applications`** — the business application itself (see §4). Columns: `company_name`,
  `tax_id`, `business_reg_no`, `makes` (jsonb, required for IMPORTER), `documents` (jsonb),
  `status` (`PENDING`/`APPROVED`/`REJECTED`), `review_note`, `reviewed_by`/`reviewed_at`,
  `user_id`, `business_type`, `website`, `contact_person_name`, `notes` ("about the company").
  **`city` and `address` columns still exist here but are no longer populated** — collecting them
  at this step was removed; a dealer sets city/address once, on the salon profile (§4.1).
- **`dealer_verification_requests`** — legal-document sidecar (`tax_id`, `business_reg_no`,
  `showroom_address`, `documents`). Exists because these fields don't have their own `dealers`
  columns; the *latest* row per dealer is what admin sees. Its own `status` column is legacy and
  not used for gating anything — the real gate is `salon_status`/`profile_change_status`.
- **`dealer_brand_authorizations`** — per-make grants. `authorization_type` is either
  `ORDER_LISTING` (auto-created for every make an approved importer requested — see §4.2) or
  `OFFICIAL_REPRESENTATIVE` ("Rəsmi" badge — a separate, admin-only, per-listing action, entirely
  out of scope of the application flow described here).
- **`dealer_overrides`** — exists in the schema (`max_active_listings`, `max_daily_listings`,
  `ai_search_daily`, `reason`) but **has no backing Java code at all** (no entity, no repository,
  no admin UI). Dormant. Don't build against it without adding the missing layer first.

### Enums

```
SalonStatus:              NONE → DRAFT → PENDING_REVIEW → READY → ACTIVE
ProfileChangeStatus:       NONE | PENDING | REJECTED
ImporterApplicationStatus: PENDING | APPROVED | REJECTED
DealerBusinessType:        SHOWROOM | IMPORTER
DealerTier:                TIER_1 | TIER_2
DealerBrandAuthorizationType:   OFFICIAL_REPRESENTATIVE | ORDER_LISTING
DealerBrandAuthorizationStatus: PENDING | ACTIVE | REVOKED
```

---

## 2b. Team (2026-11-05)

**Before:** one user per salon (`dealers.user_id`). **Now:** the owner (still `dealers.user_id`) brings
in MANAGERs and STAFF (`dealer_operators`) by phone invitation; `DealerRepository.findByUserId` returns
the salon a user owns **or works in**; permissions per role are in `DealerPermission` and checked by
`DealerAccessService` on every request. Full flow and matrix: [`flows/dealer-team/FLOW.md`](./flows/dealer-team/FLOW.md).

## 3. Login identity vs. salon identity — the contact-field rules

This is the single most important rule in the whole system, and the one most likely to regress
by accident:

> **`User.phone`/`User.email`** are the account's login identity (OTP phone at signup; email set
> later, optionally). **`Dealer.phone`/`Dealer.email`** are optional, separate, public-facing
> salon contact fields. They must never be silently merged.

| Field | Editable where | Fallback when blank |
|---|---|---|
| `User.phone` (login) | Nowhere — read-only everywhere, shown as info text only | — |
| `Dealer.phone` (salon) | Salon profile form, admin dealer modal (`salonPhone`) | **Falls back to `User.phone`** on every public/admin read path — a salon is never contactless. Implemented in three places that must stay in sync: `DealerSalonResponse.publishedFrom()`, `DealerPublicService.toPublicResponse()`, `AdminDealerResponse.from()` |
| `User.email` (login) | `/dashboard/account` (dealer's own account settings) | — |
| `Dealer.email` (salon) | Salon profile form, admin dealer modal (`salonEmail`) | **Never falls back to `User.email`.** A blank salon email just shows nothing — this was a real bug (three separate leaks, fixed together): the public dealer page, the buyer-facing inquiry contact card, and the admin salon-review diff were all silently showing the dealer's *personal* inbox before this fix. |

Why the asymmetry: a phone number is needed for a customer to reach *someone*, and the login
phone is a reasonable fallback since it's already the dealer's real number. An email address
carries no such "better than nothing" argument — showing a dealer's personal inbox to the public
is a privacy leak, not a convenience, so it simply doesn't happen.

Test coverage for this exact contract: `DealerSalonResponseTest`, `DealerPublicServiceTest`,
`InquiryServiceTest#buyerViewingDealerListing_*`, `AdminDealerServiceTest#updateDealer_*`.

---

## 4. Flow 1 — Business Application (`ImporterApplicationService`)

Every dealer, showroom or importer, starts here. One form
(`BusinessApplicationView.tsx`, route `/account/business`), a `SHOWROOM`/`IMPORTER` tab picker
inside it.

### 4.1 What's collected

| Field | Required | Notes |
|---|---|---|
| First name, last name, email | Yes | **Syncs onto the `User` account** on submit — this is specifically for OTP-only signups that have never set a real name/email. Rendered in a dedicated "Əlaqədar şəxs" (contact person) section, at the bottom of the form. |
| Company name | Yes | |
| VÖEN (tax ID) | Yes | |
| Business reg. no | No | |
| Website | No | |
| **Notes ("Şirkət haqqında")** | **Yes** | Free text — the only way admin knows anything about who they're approving, since there's no separate interview step. Also seeds the salon's initial description for SHOWROOM approvals (§4.2). |
| Makes | Required for IMPORTER only | Per-make `ORDER_LISTING` authorization is granted on approval |
| Documents | Yes (`@NotEmpty`) | VÖEN certificate / license, images or PDF |
| ~~City, address~~ | — | **Removed.** Previously collected here and again on the salon profile — now collected exactly once, on the salon profile step (SHOWROOM only; importers never need it at all). |

Login phone is never asked for here — it's already known from the OTP signup and shown back as
`applicantPhone` in the response.

Resubmitting while a `PENDING` application already exists updates that same row rather than
creating a duplicate (`findFirstByUserIdOrderByCreatedAtDesc` + reuse-if-pending).

Business type is exclusive and permanent once granted. `submit()` rejects any caller who already
has a `Dealer` row (`dealerRepository.findByUserId`) with `DEALER_ALREADY_HAS_BUSINESS_TYPE`
(409) — a Showroom can't add Importer, and an Importer can't add Showroom, in place. To switch,
the account must be deleted and reapplied fresh as a new user. `POST /api/dealers/me/importer-
application` (and the mobile mirror) is BUYER-only for the same reason — but `GET` on the same
path stays open to DEALER too, since an existing dealer still needs it to read their own past
application's outcome (the approved/rejected status panel on `/account/business`).

### 4.2 What happens on approval (`ImporterApplicationService.approve()`)

A `Dealer` row is created if one doesn't exist yet, then the two paths diverge completely:

**IMPORTER:**
1. `dealer.verified = true` — immediately, no further step.
2. `dealer.salonStatus` stays `NONE` forever — no salon profile fields are seeded, on purpose.
3. A `DealerBrandAuthorization` (`ORDER_LISTING`, `ACTIVE`) is created for every requested make.
4. `User.role` promoted `BUYER → DEALER`.
5. Notification: `businessApplicationApproved(..., importer=true)` — **green/SUCCESS**, final.

**SHOWROOM:**
1. `dealer.verified` stays `false`.
2. `seedShowroomProfileFromApplication()` pre-fills the salon profile from the application:
   city, address, website, and — only if the salon description is still blank — the application's
   "notes" becomes the starting description. `dealer.salonStatus = DRAFT`.
3. The VÖEN/reg-no/documents are copied into a `DealerVerificationRequest` row (§2) for admin to
   see later during the salon review.
4. `User.role` promoted `BUYER → DEALER`.
5. Notification: `businessApplicationApproved(..., importer=false)` — **amber/WARNING**, framed as
   "still in progress" (the real "you're verified" notification only fires later, in §5.1, once
   the salon profile itself is approved).

Rejection (`reject()`): `status = REJECTED`, `reviewNote` saved,
`businessApplicationRejected(...)` sent. No dealer/user side effects.

### 4.3 Admin's view of a dealer's application after approval

Once approved, the application drops out of the admin's pending queue
(`GET /admin/importer-applications` only ever returns `PENDING`). For a SHOWROOM dealer that's
fine — everything of substance moves into the salon review (§5). For an **IMPORTER**, that
application is the *only* record of what they submitted — there's no salon profile to fall back
to. `GET /admin/dealers/{id}/application` exists specifically for this: it resolves the dealer's
`userId` and returns their latest application (any status), rendered read-only inside the admin
dealer-edit modal via the shared `ImporterApplicationSummary` component (the same component the
pending-queue detail view uses, so the two never drift apart). The dealer-edit modal shows this
*instead of* the salon sections for `businessType = IMPORTER` — showing logo/cover/address/hours
fields for a business with no salon was a real, fixed bug.

---

## 5. Flow 2 — Salon Profile (`DealerSalonService`, SHOWROOM only)

### 5.1 State machine

```
salonStatus:         NONE → DRAFT → PENDING_REVIEW → READY → ACTIVE
                                          ↑                      │
                                          └──── (rejected) ───────┘
                                                (back to DRAFT)

profileChangeStatus (only meaningful once salonStatus is READY or ACTIVE):
  NONE → PENDING (dealer edits an already-approved profile) → NONE (approved) | REJECTED (edit again)
```

- **`saveDraft()`** — free-form save, no completeness check. Always allowed except while
  `PENDING_REVIEW` or a change is `PENDING`.
- **`submit()`** — runs `requireCompleteProfile()` (§5.2). First-time submit →
  `PENDING_REVIEW`. Submitting again on an already-`READY`/`ACTIVE` profile instead sets
  `profileChangeStatus = PENDING` (the published version stays live and visible while the edit
  is under review — see `dealerProfileChangeApproved` vs `dealerVerified` below).
- **Admin approve** (`DealerSalonService.approve()`, `PATCH /admin/salon-reviews/{dealerId}/approve`) —
  first-time approval (`salonStatus: PENDING_REVIEW → READY`) sets `dealer.verified = true` and
  sends `dealerVerified` ("Hesabınız doğrulandı" — the one-time claim). A **subsequent** edit
  approval (`profileChangeStatus: PENDING → NONE`) does **not** re-send that notification — it
  sends `dealerProfileChangeApproved` ("Dəyişikliklər təsdiqləndi") instead, since the dealer is
  already verified and re-claiming that would be misleading. This was a real bug, fixed this
  cycle — check both branches stay wired to the right notification if you touch this method.
- **`activate()`** — dealer-triggered, `READY → ACTIVE`. Also runs `requireCompleteProfile()`
  defensively. This is the switch that makes them appear on the public site
  (`isSalonActive() == (salonStatus == ACTIVE)`).
- **`deactivate()`** — `ACTIVE → READY`, pulls them off the public site; also clears the
  "showroom" and "official" badges (`hasShowroom`, `isOfficial`) on all their cars via
  `carRepository.clearShowroomForDealer()` / `clearOfficialForDealer()`.
- **Admin reject** — sets `profileRejectReason`, moves `PENDING_REVIEW → DRAFT` (first-time) or
  `profileChangeStatus → REJECTED` (edit), sends `dealerVerificationRejected`.

### 5.2 `requireCompleteProfile()` — what's actually required to submit/activate

| Field | Required? |
|---|---|
| Company name | Yes |
| Address (at least one) | Yes |
| City | Yes |
| Working hours | Yes |
| Description | Yes |
| Logo | Yes |
| At least one cover photo | Yes |
| **Phone, WhatsApp, email** | **No — all three optional.** See §3 for why phone still always shows *something* publicly, while email genuinely may show nothing. |

Every branch above has a dedicated `ErrorCode` (`SALON_ADDRESS_REQUIRED`, `SALON_CITY_REQUIRED`,
etc.) and is covered field-by-field in `DealerSalonServiceTest`.

### 5.3 Media

Logo and cover photos use the shared `FileUpload` component's `avatar`/`cover` variants — these
variants are **only ever used for dealer logo/cover**, never for car listing photos/videos (which
use `default`/`compact`). This separation matters: the listing-media pixel/size/quality
validation (`ListingMediaLimits`, `MediaImageQualityProbe`, etc.) is untouchable and was
deliberately never modified when this area was worked on — a `LOGO` media type with its own,
smaller minimum-dimension floor (`MIN_LOGO_EDGE_PX`) was added *additively* alongside it, not by
changing the listing limits.

---

## 6. Public-facing behavior

- `GET /api/dealers` (list), `GET /api/dealers/{id}` / `GET /api/dealers/slug/{slug}` (detail) —
  all gated by `requireActive()`: **`salonStatus != ACTIVE` → 404, unconditionally.** An importer
  (`salonStatus` always `NONE`) can never appear here, by construction — there is no separate
  "hide importers" check because they structurally never satisfy the gate.
- **Salon SEO (2026-11-05):** `GET /api/cars/dealer/{id}/makes` (live makes with counts) and
  `GET /api/cars/dealer/{id}?make=` back the brand chips and the salon×make page
  `/avtosalonlar/{slug}/{make}` (404 for a make with no live listing). Live salons with stock are in
  the sitemap; `robots.txt` no longer blocks salon pages while the program is on — before, both were
  off. See [`flows/dealer-seo/FLOW.md`](./flows/dealer-seo/FLOW.md).
- `DealerPublicResponse.contactEmail` is only populated on the **detail** endpoints
  (`detail=true`); the list endpoint never includes it, regardless of what's set.
- The buyer-facing inquiry contact card (`InquiryResponse.contactMeta()`) resolves a dealer
  seller's contact the same way: `dealer.getPhone()` (with login fallback) / `dealer.getEmail()`
  (no fallback) — never `dealer.getUser()` directly. A private (non-dealer) seller still uses
  their own `owner.getPhone()`/`owner.getEmail()` directly, which is correct — a private seller
  has no separate "business identity" to protect.

---

## 7. Admin surfaces

| Screen | Route (frontend) | Backend |
|---|---|---|
| Business Applications queue | Admin → Biznes müraciətləri (`BusinessApplicationsView.tsx`) | `GET/PATCH /admin/importer-applications*` — **pending only** |
| Salon Reviews queue | Admin → Salon yoxlamaları (inside `DealersView.tsx`) | `GET/PATCH /admin/salon-reviews*` — diff view (published vs. pending), `FIRST_SUBMIT` vs `PROFILE_CHANGE` kind |
| Dealers table | Admin → Avtosalonlar / İdxalçılar (split by `businessType`, `DealersView.tsx`) | `GET /admin/dealers?businessType=` |
| Dealer edit modal | (inside `DealersView.tsx`) | `GET/PUT /admin/dealers/{id}`, `GET /admin/dealers/{id}/application` (importer-only), `PATCH /admin/dealers/{id}/verify` |
| Brand authorizations | `BrandAuthorizationsModal.tsx` | `GET/POST /admin/dealers/{id}/brand-authorizations`, `PATCH /admin/dealer-brand-authorizations/{id}/approve\|revoke` |

**Review-only-through-the-modal rule:** admin cannot approve/reject a salon submission or verify
a dealer directly from a table row — only from inside the review modal / dealer-edit modal. This
was enforced after row-level quick-actions were found bypassing the intended review step.

**Legacy, still wired but effectively dead:** `GET /admin/verification-requests` and
`PATCH .../approve|reject` — predates the salon-review system, has RTK Query hooks defined
(`useGetVerificationRequestsQuery` etc.) but **no admin screen calls them**. Don't build new work
against this path; use `/admin/salon-reviews`.

---

## 8. API reference

### Public / dealer-self-service (`DealerController`, `/api/dealers`)

| Method | Path | Purpose |
|---|---|---|
| GET | `/` | Public dealer list (active salons only) |
| GET | `/slug/{slug}`, `/{id}` | Public dealer detail |
| GET | `/me/salon` | Own salon profile (published + pending) |
| GET | `/me/order-eligible-makes` | Importer's active `ORDER_LISTING` makes |
| GET | `/me/importer-application` | Own latest business application (204 if none) |
| POST | `/me/importer-application` | Submit/resubmit business application |
| PUT | `/me/salon` | Save draft |
| POST | `/me/salon/submit` | Submit for review |
| POST | `/me/salon/activate` \| `/deactivate` | Go live / pull down |
| POST | `/me/verify`, GET `/me/verify/status` | **Legacy** wrapper around the salon flow — kept for old clients |

### Dealer dashboard (`DashboardController`, `/api/dashboard`, DEALER only)

| Method | Path | Purpose |
|---|---|---|
| GET | `/stats?period=7d\|30d` | KPI + activity: `current` vs `previous` window (2026-11-05; before: only 4 totals) |
| GET | `/listings` | Own listings, each with `stats30d` (2026-11-05) and, when live, `marketPrice` — below / at / above market vs the median of similar live listings (2026-11-05, dealer-only, [`flows/dealer-market-price`](./flows/dealer-market-price/FLOW.md)) |
| GET | `/listings/{id}/stats?days=1..90` (or `from`/`to`) | One listing's activity per Baku day (2026-11-05) |
| POST | `/listings/bulk` | Sold / bump / change price / delete on ≤ 100 own listings (2026-11-05) |
| PATCH | `/inquiries/{id}` | Salon stage + private note (2026-11-05) |
| GET | `/inquiries?status=`, `/inquiries/status-counts` | Stage filter and counts (2026-11-05) |
| GET/POST/PUT/DELETE | `/reply-templates[/{id}]` | Quick replies, ≤ 20 — [`flows/dealer-inquiries`](./flows/dealer-inquiries/FLOW.md) |
| GET/POST/PATCH/DELETE | `/team`, `/team/invitations[/{id}[/resend]]`, `/team/members/{userId}` | Team (2026-11-05) — invitee side under `/api/team/invitations` — [`flows/dealer-team`](./flows/dealer-team/FLOW.md) |
| GET | `/import/template?format=xlsx\|csv` | Bulk-import template (2026-11-05) |
| POST | `/import/preview` (multipart), `/import/commit` | Check a file row by row, then create DRAFT listings — [`flows/dealer-import`](./flows/dealer-import/FLOW.md) |
| GET | `/inquiries` | Own inquiries |
| GET/PUT | `/profile` | Dealer profile |
| ~~POST~~ | ~~`/change-password`~~ | **Removed 2026-11-05** — sign-in is OTP only |

Mobile mirrors these under `/api/mobile/v1/dashboard`. Details: [`flows/dealer-analytics/FLOW.md`](./flows/dealer-analytics/FLOW.md).

### Admin (`AdminController`, `/api/admin`) — dealer-related subset

| Method | Path | Purpose |
|---|---|---|
| GET | `/dealers` | List, filterable by `verified`, `businessType`, `search` |
| GET | `/dealers/{id}` | Detail |
| GET | `/dealers/{id}/application` | Importer's original application (204 if none) |
| POST | `/dealers` | Create dealer directly |
| PUT | `/dealers/{id}` | Update — `salonEmail`/`salonPhone` vs. account `email`/`phone` are fully independent, see §3 |
| DELETE | `/dealers/{id}` | |
| PATCH | `/dealers/{id}/verify` \| `/disable` | |
| GET | `/importer-applications`, `/importer-applications/count` | Pending queue |
| PATCH | `/importer-applications/{id}/approve` \| `/reject` | |
| GET | `/salon-reviews`, `/salon-reviews/count` | Pending salon reviews |
| PATCH | `/salon-reviews/{dealerId}/approve` \| `/reject` | |
| GET/POST | `/dealers/{id}/brand-authorizations` | |
| PATCH | `/dealer-brand-authorizations/{id}/approve` \| `/revoke` | |

---

## 9. Notifications

| Event | Category | Tone | Fires from |
|---|---|---|---|
| Business application approved — importer | `BUSINESS_APPROVED` | Success (final) | `ImporterApplicationService.approve()` |
| Business application approved — showroom | `BUSINESS_APPROVED` | **Warning** (in-progress — salon step still ahead) | same |
| Business application rejected | `BUSINESS_REJECTED` | Error | `ImporterApplicationService.reject()` |
| Salon profile approved — first time | `DEALER_VERIFIED` | Success ("Hesabınız doğrulandı") | `DealerSalonService.approve()`, first-submit branch |
| Salon profile edit approved — already verified | `DEALER_PROFILE_CHANGE_APPROVED` | Success ("Dəyişikliklər təsdiqləndi") — **not** the verified claim | `DealerSalonService.approve()`, edit branch |
| Salon profile / edit rejected | `DEALER_VERIFICATION_REJECTED` | Error, includes reason | `DealerSalonService.reject()` |
| Monday report: last week's views, phone reveals, inquiries (2026-11-05; switchable) | `WEEKLY_REPORT` | Info | `DealerWeeklyReportJob` |

All bodies are hardcoded Azerbaijani strings (`NotificationService.java`) — this area is
deliberately not internationalized yet; keep new notifications consistent with that pattern
rather than half-converting it.

---

## 10. Frontend map

**Public app (`apps/public`):**
- `/account/business` → `BusinessApplicationView.tsx` — the business application form, both types.
  BUYER-only: business type is exclusive and permanent once granted (`ImporterApplicationService
  #submit` rejects a caller who already has a `Dealer` row with `DEALER_ALREADY_HAS_BUSINESS_TYPE`,
  and the view itself locks the form whenever `user.role === 'DEALER'`). To switch type, delete the
  account and reapply fresh — there is no in-place upgrade/switch path.
- `/dashboard/verification` → `SalonVerificationView.tsx` — the salon profile form (Basic info →
  Media → About → Contact & location → Services, in that order)
- `/dashboard/verification/preview` → `SalonPreviewView.tsx` / `SalonPreviewCard.tsx` — live
  preview mirroring the real public dealer page's layout; renders full-width, sidebar-free
- `/dashboard` → `DashboardView.tsx` + `ActivityStats.tsx` (7/30-day activity cards, 2026-11-05)
- `/dashboard/listings` → `MyListingsView.tsx` (each row: last-30-days views / phone reveals / inquiries + "Statistika"). A list that did not load shows `ListingsLoadError` — the server's own message, or «Elanlarınız yüklənmədi…» + «Yenidən cəhd et», cause logged as `[dashboard] …` (before 2026-11-26, R6: only «Xəta baş verdi»)
- `/dashboard/listings/[id]/stats` → `ListingStatsView.tsx` + `DailyStatsChart.tsx` (2026-11-05)
- `/dashboard/team` → `TeamView.tsx`; `/devet` → `TeamInvitationsView.tsx` (2026-11-05); `useDealerRole` hides what a role cannot use
- `/dashboard/import` → `ImportListingsView.tsx` (bulk import, 2026-11-05); `MyListingsView.tsx` also has the
  "Qaralama" tab, row selection and the bulk bar (`BulkPriceModal.tsx`)
- `/dashboard/account` → dealer's own account settings (name + optional email **only** — no
  salon fields, see §3; the password section was removed 2026-11-05, sign-in is OTP only)
- `/dealers`, `/dealers/[slug]` → `DealersListView.tsx`, `DealerDetailView.tsx` — the public salon
  page, `DealerContactCard.tsx` for the sticky contact panel

**Admin app (`apps/admin`):**
- `DealersView.tsx` — Avtosalonlar / İdxalçılar tables + Salon Reviews tab + the dealer-edit modal
  (`DealerFormModal.tsx`, businessType-gated: salon sections for SHOWROOM,
  `ImporterApplicationSummary` for IMPORTER)
- `BusinessApplicationsView.tsx` — the pending business-application queue
- `ImporterApplicationSummary.tsx` — shared read-only application detail, used by both of the
  above so they can't drift apart

---

## 11. Test coverage

Zero backend tests existed for any of this before this cycle. Current coverage (see each file's
class-level Javadoc for exactly what it pins down):

- `DealerSalonResponseTest` — phone/email fallback contract, `isProfileComplete()`
- `ImporterApplicationServiceTest` — submit validation, the IMPORTER-auto-verify vs.
  SHOWROOM-seeds-profile approval branches, reject, application lookup
- `DealerSalonServiceTest` — `requireCompleteProfile()`, field by field
- `DealerControllerValidationTest` — request-body `@Valid` rules for both DTOs
- `DealerPublicServiceTest` — the same fallback contract on the public-listing path
- `AdminDealerServiceTest` — the application lookup endpoint, salon vs. account field isolation
- `InquiryServiceTest` (extended) — buyer-facing contact email leak, with and without a salon
  email set

Run everything: `mvn -f backend/pom.xml test`. A husky `pre-push` hook (`.husky/pre-push`) runs
typecheck + lint + frontend tests + this full backend suite before any push is allowed through.

---

## 12. Explicitly out of scope / deferred

- **`PUBLIC_SHOWROOM_PROGRAM_ENABLED` and `PUBLIC_ORDER_LISTINGS_ENABLED`** (`packages/shared/src/
  product/flags.ts`) are both `false`. The whole pipeline above is fully wired and testable, but
  no public Salon/Sifarişlə badges, catalog filters, or marketing copy are live — that's a
  separate product decision, not a technical blocker.
  - The dealer dashboard preview (`/dashboard/verification/preview`) is deliberately still fully
    usable even with the flag off, so a dealer can complete their profile ahead of launch.
- **"Rəsmi" (official representative / distributor) status** — `Dealer.officialRepresentative` AND an
  ACTIVE `OFFICIAL_REPRESENTATIVE` grant for the listing's make (2026-11-14). Before: when true and the
  dealer was active, all in-stock listings got `isOfficial = true` without any make check.
  Sifarişlə listings continue to show `Sifarişlə`.
- **`dealer_overrides` table** — schema exists, zero backing code. Don't reference it as a
  working feature.
- **`/admin/verification-requests`** — legacy, unused by any current screen; see §7.
- **Full i18n for dealer/salon notifications** — deliberately deferred, hardcoded Azerbaijani for
  now (see §9).
