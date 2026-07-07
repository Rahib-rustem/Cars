# Task: WebSocket Notifications

> Ref: `docs/REALTIME.md`
> Estimated time: 3–4 hours

---

## 1. Dependencies

- [ ] Add `spring-boot-starter-websocket` to `pom.xml`
- [ ] Verify Jackson is configured for JSON serialization (already in starter)

---

## 2. Database Migration

- [ ] Create `V5__create_notifications.sql`:
  ```sql
  CREATE TABLE notifications (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type       VARCHAR(20) NOT NULL,
    category   VARCHAR(30) NOT NULL,
    title      VARCHAR(255) NOT NULL,
    message    TEXT NOT NULL,
    link       VARCHAR(500),
    metadata   JSONB,
    read       BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  );
  CREATE INDEX idx_notifications_user_id ON notifications(user_id);
  CREATE INDEX idx_notifications_user_read ON notifications(user_id, read);
  CREATE INDEX idx_notifications_created ON notifications(created_at DESC);
  ```
- [ ] Create `Notification.java` entity mapped to this table
- [ ] Create `NotificationRepository` with:
  - `findByUserIdOrderByCreatedAtDesc(userId, pageable)`
  - `countByUserIdAndReadFalse(userId)`
  - `findByUserIdAndReadFalse(userId)`

---

## 3. `WebSocketConfig.java`

- [ ] `@EnableWebSocket`
- [ ] Register handler at `/api/notifications/ws`
- [ ] Add `JwtWebSocketHandshakeInterceptor`
- [ ] Set allowed origins from `${app.cors.allowed-origins}`

---

## 4. `JwtWebSocketHandshakeInterceptor.java`

- [ ] Extract JWT from query param `?token=...` (browsers can't set custom WS headers)
- [ ] Fall back to `Authorization: Bearer ...` header
- [ ] Validate token via `JwtUtil.validateToken()`
- [ ] Store `userEmail` in session attributes
- [ ] Return `false` (reject) if token missing or invalid — log warning

---

## 5. `NotificationWebSocketHandler.java`

- [ ] Extends `TextWebSocketHandler`
- [ ] Session registry: `ConcurrentHashMap<Long, Set<WebSocketSession>>`
- [ ] `afterConnectionEstablished`:
  - [ ] Look up user by email from session attributes
  - [ ] Register session
  - [ ] Send `sync_response` with recent 20 notifications + unread count
- [ ] `afterConnectionClosed`:
  - [ ] Remove session from registry
  - [ ] Remove user entry if no sessions left
- [ ] `handleTextMessage` — dispatch by `type`:
  - [ ] `ping` → respond with `pong`
  - [ ] `notification_read` → mark one as read, send updated count
  - [ ] `notification_read_all` → mark all as read, send count=0
  - [ ] `notification_delete` → delete from DB
  - [ ] `sync_request` → send notifications since `data.since`
- [ ] `sendNotificationToUser(userId, notification)` — public method called by `NotificationService`

---

## 6. `NotificationService.java`

- [ ] `notify(userId, type, category, title, message, link, metadata)`:
  - [ ] Save to `notifications` table
  - [ ] Call `wsHandler.sendNotificationToUser()` if user is online
- [ ] Pre-built notification methods:
  - [ ] `notifyListingSubmitted(Car car)` → notifies all ADMIN users
  - [ ] `notifyListingApproved(Car car)` → notifies dealer
  - [ ] `notifyListingRejected(Car car, String reason)` → notifies dealer
  - [ ] `notifyNewInquiry(Inquiry inquiry)` → notifies dealer
  - [ ] `notifyInquiryReplied(Inquiry inquiry)` → notifies buyer

---

## 7. Notification REST Endpoints

```
GET    /api/notifications           — recent 20, paginated
GET    /api/notifications/unread-count  — { count: number }
PATCH  /api/notifications/{id}/read    — mark one as read
PATCH  /api/notifications/read-all     — mark all as read
DELETE /api/notifications/{id}         — delete
```

- [ ] `NotificationController.java` — all endpoints require authenticated user
- [ ] `NotificationDto` — id, type, category, title, message, link, metadata, read, createdAt

---

## 8. Wire Into Existing Services

- [ ] `CarService.createCar()` → call `notifyListingSubmitted()`
- [ ] `CarService.approveCar()` → call `notifyListingApproved()`
- [ ] `CarService.rejectCar()` → call `notifyListingRejected()`
- [ ] `InquiryService.createInquiry()` → call `notifyNewInquiry()`

---

## 9. Verify

- [ ] Connect via browser DevTools → Network → WS
- [ ] Submit a listing → admin receives `notification` message in real time
- [ ] Approve a listing → dealer receives `notification` message
- [ ] Ping every 30s → server responds with pong
- [ ] Disconnect WiFi for 5 seconds → reconnection works
- [ ] Invalid token → connection refused with 401
