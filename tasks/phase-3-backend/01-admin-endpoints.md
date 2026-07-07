# Task: Admin Endpoints

> Ref: `docs/BACKEND.md`, `docs/ADMIN_ARCHITECTURE.md`
> Estimated time: 3–4 hours
> Note: These are NEW endpoints on top of the existing backend.

---

## 1. Role Guard

- [ ] Confirm `Role.ADMIN` exists in `Role` enum
- [ ] Create `@AdminOnly` annotation (or use `@PreAuthorize("hasRole('ADMIN')")`)
- [ ] Test: ADMIN token returns 200, DEALER/BUYER token returns 403

---

## 2. Admin Cars Endpoints

```
GET    /api/admin/cars              — paginated list, any status, with filters
GET    /api/admin/cars/{id}         — full detail (any status)
PATCH  /api/admin/cars/{id}/approve — set status=ACTIVE
PATCH  /api/admin/cars/{id}/reject  — set status=REJECTED, body: {reason}
PATCH  /api/admin/cars/{id}/archive — set status=ARCHIVED
DELETE /api/admin/cars/{id}         — hard delete
```

- [ ] `GET /api/admin/cars` — filter by `status`, `make`, `model`, `dealerId`, `page`, `size`, `sort`
- [ ] Approve endpoint: also sends `LISTING_APPROVED` notification to dealer (see `02-websocket-notifications.md`)
- [ ] Reject endpoint: records `reason`, sends `LISTING_REJECTED` notification
- [ ] Reject `RequestBody`: `{ "reason": "string" }`
- [ ] All return `CarResponse` DTO (same as existing, no new DTO needed)

---

## 3. Admin Dealers Endpoints

```
GET    /api/admin/dealers           — paginated list
GET    /api/admin/dealers/{id}      — dealer detail with listing count
PATCH  /api/admin/dealers/{id}/verify   — set verified=true
PATCH  /api/admin/dealers/{id}/disable  — soft-disable dealer
```

- [ ] `DealerAdminResponse` DTO: id, companyName, email, phone, verified, disabled, listingCount, createdAt
- [ ] Verified flag on `Dealer` entity (add `verified BOOLEAN DEFAULT FALSE` to `dealers` table if missing — Flyway migration)
- [ ] Disabled flag on `User` entity (add `disabled BOOLEAN DEFAULT FALSE` if missing — Flyway migration)

---

## 4. Admin Users Endpoints

```
GET    /api/admin/users             — paginated list (all roles)
GET    /api/admin/users/{id}        — user detail
PATCH  /api/admin/users/{id}/disable   — set disabled=true
PATCH  /api/admin/users/{id}/enable    — set disabled=false
```

- [ ] `UserAdminResponse` DTO: id, email, firstName, lastName, role, disabled, inquiryCount, createdAt
- [ ] Disabled users cannot log in — check in `AuthService.loadUserByUsername()`

---

## 5. Admin Inquiries Endpoints (read-only)

```
GET    /api/admin/inquiries         — paginated list with filters
GET    /api/admin/inquiries/{id}    — inquiry detail
```

- [ ] Filter by: `carId`, `status`, `page`, `size`

---

## 6. Admin Moderation Queue

```
GET    /api/admin/moderation        — cars with status=PENDING_REVIEW
GET    /api/admin/moderation/count  — count of pending reviews
```

- [ ] Used to populate the sidebar pending badge (via WebSocket update and REST fallback)
- [ ] Returns same `CarResponse` as admin cars list
- [ ] Default sort: `createdAt ASC` (oldest first)

---

## 7. DTOs

- [ ] `CarAdminFilters`: extends `CarFilters` + adds `status: CarStatus`, `dealerId: Long`
- [ ] `RejectRequest`: `reason: String` (required, max 500 chars)
- [ ] `DealerAdminResponse`: see above
- [ ] `UserAdminResponse`: see above
- [ ] Validation annotations on all request DTOs

---

## 8. Database Migrations

- [ ] `V3__add_dealer_verified.sql` — `ALTER TABLE dealers ADD COLUMN verified BOOLEAN DEFAULT FALSE`
- [ ] `V4__add_user_disabled.sql` — `ALTER TABLE users ADD COLUMN disabled BOOLEAN DEFAULT FALSE`
- [ ] Test migrations run cleanly on existing schema

---

## 9. Verify

- [ ] All admin endpoints return 403 for non-ADMIN tokens
- [ ] Approve/reject correctly updates `status` in DB
- [ ] Disabled users get 401 on login attempt
- [ ] All new endpoints documented (Swagger annotations)
