# Task: Moderation Module

> Estimated time: 2–3 hours
> Prerequisite: Cars module complete (reuses components)

---

## Module Structure

```
src/modules/moderation/
├── views/
│   └── ModerationQueuePage.tsx
├── components/
│   ├── PendingCarCard.tsx     ← detailed card for moderation
│   └── BulkActionBar.tsx
└── hooks/
    └── useModerationQueue.ts
```

---

## `ModerationQueuePage.tsx`

- [ ] Route: `/moderation`
- [ ] Protected: `requiredPermission="moderation.read"`
- [ ] PageHeader: "Moderation Queue", subtitle: "X listings awaiting review"
- [ ] Sort: oldest first (most urgent) by default
- [ ] Empty state: "No listings pending review 🎉"
- [ ] Bulk action bar (select all + bulk approve/reject)

---

## `useModerationQueue.ts`

- [ ] Fetches from `GET /api/admin/moderation` (already built in phase 3)
- [ ] `selectedIds: Set<number>` for bulk selection
- [ ] `selectAll()`, `deselectAll()`, `toggleSelect(id)`
- [ ] `bulkApprove()` — PATCH each selected car concurrently (Promise.all)
- [ ] `bulkReject(reason)` — same

---

## `PendingCarCard.tsx`

- [ ] Larger card than the table row — designed for moderation decisions
- [ ] Shows: all photos (mini gallery), full specs, dealer info, VIN, submission date
- [ ] Checkbox for bulk selection
- [ ] Individual Approve / Reject buttons
- [ ] "View Full Detail" link → `/cars/{id}`

---

## `BulkActionBar.tsx`

- [ ] Shown only when ≥ 1 item selected
- [ ] Text: "X listings selected"
- [ ] "Approve All" button (green)
- [ ] "Reject All" button (red, opens reason modal — one reason for all)
- [ ] "Deselect All" link

---

## Real-Time Pending Count Update

- [ ] When a notification arrives with `category: 'moderation'` → increment pending count badge in sidebar
- [ ] When current admin approves/rejects → decrement badge immediately
- [ ] Badge synced via WebSocket + fallback polling (see `06-realtime-notifications.md`)

---

## Verify

- [ ] Queue shows only PENDING_REVIEW listings
- [ ] Approving one listing removes it from queue immediately
- [ ] Sidebar badge decrements on approve/reject
- [ ] Bulk approve works: all selected listings approved in one action
- [ ] Bulk reject: requires reason, all selected receive same rejection reason
- [ ] User without `moderation.manage` sees read-only view (no action buttons)
