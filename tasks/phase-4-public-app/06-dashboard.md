# Task: Dealer Dashboard (Public App)

> Ref: `docs/FRONTEND.md` — Dashboard Module
> Estimated time: 4–5 hours
> Prerequisite: Auth module complete

---

## Module Structure

```
src/modules/dashboard/
├── views/
│   ├── DashboardView.tsx        ← overview / stats cards
│   ├── MyListingsView.tsx       ← dealer's own listings
│   └── InquiriesView.tsx        ← received inquiries
├── components/
│   ├── StatCard.tsx             ← single KPI card
│   ├── ListingRow.tsx           ← compact listing in table/list
│   ├── InquiryCard.tsx          ← single inquiry with car ref
│   └── ListingActionsMenu.tsx   ← edit / delete / mark sold dropdown
└── hooks/
    ├── useDashboardStats.ts
    ├── useMyListings.ts
    └── useMyInquiries.ts
```

---

## Layout

- [ ] Sidebar navigation:
  - Overview
  - My Listings
  - Inquiries
  - Account (link to `/account`)
- [ ] Mobile: bottom tab bar instead of sidebar
- [ ] All pages protected via `<AuthGuard requireRole="DEALER">`

---

## Overview Page (`/dashboard`)

- [ ] Stat cards:
  - Active Listings (count)
  - Pending Review (count)
  - Total Views (sum of viewCount)
  - Inquiries This Month (count)
- [ ] "Create New Listing" CTA button
- [ ] Recent inquiries (last 3)
- [ ] Recent listings (last 5)

---

## My Listings Page (`/dashboard/listings`)

- [ ] Fetches: `GET /api/cars?dealerId={myId}` (all statuses)
- [ ] Filter tabs: All / Active / Pending / Rejected / Sold / Archived
- [ ] Each listing row: thumbnail, title, price, status badge, views, inquiry count, actions
- [ ] Actions per listing:
  - Edit (→ `/dashboard/listings/{id}/edit`)
  - Mark as Sold
  - Delete (with confirmation modal)
- [ ] Status badge uses semantic colors: Active=success, Pending=warning, Rejected=error, Sold=info, Archived=default
- [ ] Create New Listing button (top right)

### Edit Listing (`/dashboard/listings/[id]/edit`)

- [ ] Pre-fills create listing form with existing data
- [ ] Submit: `PUT /api/cars/{id}`
- [ ] If listing is ACTIVE → status reverts to PENDING_REVIEW after edit (backend enforces this)

---

## Inquiries Page (`/dashboard/inquiries`)

- [ ] Fetches: `GET /api/inquiries?dealerId={myId}`
- [ ] Each inquiry: buyer name, message preview, car reference (clickable), date, status
- [ ] Click inquiry: expands to show full message + buyer contact info
- [ ] Filter: All / Unread / Read
- [ ] Mark as read on expand

---

## Account Page (`/account`)

- [ ] View: first name, last name, email
- [ ] Dealer extras: company name, phone, logo
- [ ] Edit mode: inline form with save
- [ ] Change password: separate section (old password + new + confirm)
- [ ] Delete account: danger zone with confirmation

---

## Notifications in Public App

- [ ] Notification bell in Header (only when logged in as DEALER)
- [ ] WebSocket connection using `useNotificationWebSocket` hook
- [ ] Token from NextAuth session: `session.user.accessToken`
- [ ] Toast shown for every new notification

---

## Verify

- [ ] Buyer cannot access `/dashboard` (redirected to login)
- [ ] Dealer sees only their own listings
- [ ] Mark sold: listing status updates immediately in UI (optimistic update)
- [ ] Delete listing: confirmation modal shown, listing removed on confirm
- [ ] Notifications: approve a listing from admin → dealer receives real-time notification
