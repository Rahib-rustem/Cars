# Dealers Guide

Dealers are the supply side of the platform. There are two tiers: Regular and Verified Salon.
Verification is self-service from the dealer dashboard — admin reviews and approves.

---

## 1. Dealer Tiers

### Tier 1 — Regular Dealer
- Self-registered via the public registration form
- Can list cars immediately — no waiting
- No trust badges
- Limited to 5 active listings

### Tier 2 — Verified Salon
- Applies for verification from their dashboard
- Admin reviews submitted documents
- On approval: receives **Salon** and/or **Rəsmi** badges
- Higher limits, branded dealer profile page, analytics

---

## 2. Registration Flow

```
1. Click "List Your Car" or "Register as Dealer" on homepage
2. Fill form:
   - Company name
   - Email
   - Password
   - Phone number
3. Verify email (click link sent to email)
4. Optionally verify phone (SMS OTP → "Phone Verified" badge)
5. Dashboard unlocked → can create listings immediately as Tier 1
```

---

## 3. Verification Request Flow (Tier 1 → Tier 2)

Dealer initiates from their dashboard:

```
Dashboard → Settings → "Apply for Salon Verification"
```

**Form fields:**
- Business registration number
- Tax ID (VÖEN)
- Showroom address (full address + city)
- Showroom photos (1–5 photos, min 800px wide)
- Business license (PDF or image upload)
- Optional: Brand authorization letter (required for **Rəsmi** badge)

**After submission:**
- Status shown in dashboard: `Verification Pending`
- Admin receives notification in admin panel
- Admin reviews documents and approves or rejects with a reason
- Dealer notified by email + in-app notification

**On approval:**
- `dealerVerified = true` in DB
- Salon badge shown on dealer profile and all their listings
- If brand authorization submitted and accepted: Rəsmi badge also added
- Listing limits upgraded to Tier 2

**On rejection:**
- Rejection reason sent to dealer
- Dealer can fix and resubmit

---

## 4. Listing-Level Badges (Self-Set by Dealer)

These are set per listing, not per dealer:

| Badge | Field | Set when |
|---|---|---|
| **Kreditdədir** | `creditAvailable + creditRate` | Dealer offers financing — they enter interest rate % |
| **Barter mümkündür** | `barterPossible` | Dealer accepts trade-in as partial payment |
| **Sifarişlə** | `availableByOrder` | Car not in stock, can be ordered |
| **VİN** | `vinVerified` | VIN has been verified via VIN auto-fill or manual entry |

---

## 5. Dealer Profile Page (Public)

URL: `/dealers/{slug}`

Generated from company name: `premium-motors-baku`

### Page Sections

**Header:**
- Cover photo (uploaded by dealer, 1200×400px recommended)
- Logo (circular, 120×120px)
- Company name
- Badges: Salon / Rəsmi (if verified)
- City + "Since {year}" + response rate
- CTA buttons: Phone / WhatsApp / Send Message

**Stats bar:**
```
[ 143 Active Listings ]   [ 4.8★ Rating ]   [ 98% Response ]   [ ✓ Verified ]
```

**Tabs:**
1. **Listings** — paginated grid of active cars, filterable by make/price/fuel
2. **About** — description, services offered, working hours
3. **Location** — embedded map + full address

**Contact card (sticky on scroll, desktop right column):**
- Phone number (tap to call on mobile)
- WhatsApp button → `https://wa.me/994XXXXXXXXX?text=...`
- Working hours
- "Request a callback" button

### Services Dealer Can Mark

Shown as icons on the About tab:

```
[ ✓ Financing Available ]   [ ✓ Trade-in ]   [ ✓ Warranty ]   [ ✓ Test Drive ]
```

---

## 6. Dealer Dashboard

URL: `/dashboard` (requires DEALER role)

### Sidebar Navigation
- Overview
- My Listings
- Inquiries
- Dealer Profile (edit)
- Verification (apply / status)
- Settings (account, password)

### Overview Page
- Active / Pending / Rejected listing counts
- Total views this month
- Inquiries this month
- "Create New Listing" CTA
- Recent inquiries (last 3)

### My Listings Page
- All listings with status filter tabs: All / Active / Pending / Rejected / Sold / Archived / Expired
- Each row: thumbnail, title, price, status badge, views, inquiries, actions
- Actions: Edit / Mark Sold / Delete / Renew (when expired)
- Create New Listing button

### Create / Edit Listing
Step-by-step form:
1. Vehicle info (make, model, year, condition, body type)
2. Specs (price, mileage, fuel, transmission, color, engine, doors, VIN, location)
   - **VIN auto-fill button** → pre-fills specs from NHTSA/VINaudit
   - Listing badges: Kreditdədir (enter %), Barter, Sifarişlə, VİN verified
3. Media (up to 10 photos + 1 video for Tier 1, up to 20 photos + 2 videos for Tier 2)
4. Review + Submit

After submit, **AI auto-moderation** checks text + images (trusted sellers may go live automatically on APPROVE). See [`docs/AI.md`](./AI.md).

### Inquiries Page
- List of inquiries received per listing
- Each: buyer name, message, car reference, date, read/unread status
- Expand → full message + buyer contact info

---

## 7. Admin — Dealer Management

### Dealer List (`/dealers` in admin)
- All dealers with tier, status, listing count, join date
- Filter by: tier, verified status, city
- Actions: View, Verify, Disable

### Verification Queue (`/dealers/verification` in admin)
- Only shows pending verification requests
- Each card: dealer name, submitted date, document links
- Admin opens: sees all uploaded documents inline (images) or download links (PDFs)
- Actions: **Approve** / **Reject** (requires rejection reason text)
- On approve: `dealerVerified = true`, badges applied, notification sent
- On reject: reason saved, dealer notified

### Admin Override Panel
Super admin can manually set custom limits per dealer:
```
Dealer: Premium Motors Baku
Override max active listings: [100]     (blank = use tier default)
Override max daily listings:  [20]
Reason: [Special partner]
```
Stored in `dealer_overrides` table.

---

## 8. Database

```sql
-- Dealers table additions
ALTER TABLE dealers ADD COLUMN cover_photo_url    VARCHAR(500);
ALTER TABLE dealers ADD COLUMN description        TEXT;
ALTER TABLE dealers ADD COLUMN working_hours      JSONB;
ALTER TABLE dealers ADD COLUMN whatsapp_phone     VARCHAR(20);
ALTER TABLE dealers ADD COLUMN offers_financing   BOOLEAN DEFAULT FALSE;
ALTER TABLE dealers ADD COLUMN offers_trade_in    BOOLEAN DEFAULT FALSE;
ALTER TABLE dealers ADD COLUMN offers_warranty    BOOLEAN DEFAULT FALSE;
ALTER TABLE dealers ADD COLUMN offers_test_drive  BOOLEAN DEFAULT FALSE;
ALTER TABLE dealers ADD COLUMN verified           BOOLEAN DEFAULT FALSE;
ALTER TABLE dealers ADD COLUMN verified_at        TIMESTAMP;
ALTER TABLE dealers ADD COLUMN verified_by        BIGINT REFERENCES users(id);
ALTER TABLE dealers ADD COLUMN slug               VARCHAR(100) UNIQUE;

-- Verification requests
CREATE TABLE dealer_verification_requests (
  id              BIGSERIAL PRIMARY KEY,
  dealer_id       BIGINT NOT NULL REFERENCES dealers(id),
  status          VARCHAR(20) DEFAULT 'PENDING',  -- PENDING, APPROVED, REJECTED
  business_reg_no VARCHAR(100),
  tax_id          VARCHAR(50),
  showroom_address TEXT,
  documents       JSONB,                          -- array of {type, url, filename}
  rejection_reason TEXT,
  reviewed_by     BIGINT REFERENCES users(id),
  reviewed_at     TIMESTAMP,
  created_at      TIMESTAMP DEFAULT NOW()
);

-- Admin limit overrides
CREATE TABLE dealer_overrides (
  dealer_id           BIGINT PRIMARY KEY REFERENCES dealers(id),
  max_active_listings INTEGER,
  max_daily_listings  INTEGER,
  reason              TEXT,
  set_by              BIGINT REFERENCES users(id),
  set_at              TIMESTAMP DEFAULT NOW()
);
```

---

## 9. Notifications Sent to Dealer

| Event | Channel |
|---|---|
| Verification request received | In-app |
| Verification approved | Email + in-app |
| Verification rejected | Email + in-app (with reason) |
| Listing approved | In-app |
| Listing rejected | In-app (with reason) |
| New inquiry received | In-app + email |
| Listing about to expire (3 days before) | Email + in-app |
