# Task: Real-Time Notifications (Admin Panel)

> Ref: `docs/REALTIME.md`
> Estimated time: 3–4 hours
> Prerequisite: Backend WebSocket gateway complete (`phase-3-backend/02-websocket-notifications.md`)

---

## 1. `useWebSocket` Base Hook (`src/shared/hooks/useWebSocket.ts`)

- [ ] Generic WebSocket hook — NOT notification-specific
- [ ] Options: `url`, `enabled`, `reconnectInterval` (3000ms default), `maxReconnectAttempts` (10), `pingInterval` (30000ms)
- [ ] State: `isConnected`, `isConnecting`, `error`, `reconnectAttempt`
- [ ] Methods: `send(message: object)`, `disconnect()`, `reconnect()`
- [ ] Auto-reconnect with exponential backoff:
  - Attempt 1: 3s, Attempt 2: 4.5s, ..., capped at 30s
- [ ] Auto-ping every 30s when connected
- [ ] Cleanup on unmount (disconnect + clear timers)
- [ ] **No `console.log` calls in this hook** — debug via `onOpen`/`onClose`/`onError` callbacks only

---

## 2. `useNotificationWebSocket` (`src/shared/hooks/useNotificationWebSocket.ts`)

- [ ] Built ON TOP of `useWebSocket` — one thing only (notification logic)
- [ ] Reads auth token from `getAuthToken()` (localStorage)
- [ ] WS URL: `${VITE_WS_URL}/api/notifications/ws?token=${token}`
- [ ] On message dispatch → Redux actions:
  - `notification` → `addNotification()` + `setUnreadCount()`
  - `notification_read` → `markRead()` + `setUnreadCount()`
  - `sync_response` → `setNotifications()` + `setUnreadCount()`
- [ ] On open → send `sync_request` with last-seen timestamp
- [ ] Methods: `markAsRead(id)`, `markAllAsRead()`, `deleteNotification(id)`
- [ ] NO `console.log` — debug only through callbacks

---

## 3. `useSidebarPendingCounts` (`src/shared/hooks/useSidebarPendingCounts.ts`)

- [ ] Fetches initial moderation count: `GET /api/admin/moderation/count`
- [ ] Listens to notifications via `useNotificationWebSocket`
- [ ] When `category === 'moderation'` and new listing submitted: `incrementPendingModeration()`
- [ ] When admin approves/rejects: `decrementPendingModeration()`
- [ ] Returns: `{ pendingModeration, isConnected }`

---

## 4. `NotificationBell` (`src/shared/components/NotificationBell.tsx`)

- [ ] Bell icon (custom SVG from `@cars/design-system`)
- [ ] Unread count badge (red circle, top-right of bell)
- [ ] Count > 99 shows "99+"
- [ ] Small green/gray dot: connection status
- [ ] Click → opens `NotificationDropdown`
- [ ] Close on outside click (use `useRef` + `useEffect` event listener)

---

## 5. `NotificationDropdown` (`src/shared/components/NotificationDropdown.tsx`)

- [ ] Header: "Notifications" + "Mark all as read" button
- [ ] Scrollable list (max-height: 24rem)
- [ ] Each item: `NotificationItem` component
- [ ] Empty state: "No notifications"
- [ ] Footer: "View all" link → `/notifications` page

---

## 6. `NotificationItem` component

- [ ] Unread: slightly highlighted background
- [ ] Type icon: success/error/warning/info (semantic color, custom SVG)
- [ ] Title (bold if unread)
- [ ] Message (2-line clamp)
- [ ] Time ago ("3 hours ago" — use `formatTimeAgo` from `@cars/shared`)
- [ ] Click: mark as read + navigate to `notification.link`
- [ ] Delete button (X): appears on hover, calls `deleteNotification(id)`

---

## 7. Redux Notifications Slice

- [ ] State:
  ```typescript
  { items: Notification[], unreadCount: number }
  ```
- [ ] Actions:
  - `setNotifications(items)` — replaces list
  - `addNotification(item)` — prepends to list, caps at 50
  - `markRead(id)` — sets `read: true` on matching item
  - `markAllRead()` — sets `read: true` on all
  - `removeNotification(id)` — removes from list
  - `setUnreadCount(count)` — sets unread count
  - `incrementUnreadCount()` — +1
  - `decrementUnreadCount()` — -1, min 0

---

## 8. Sidebar Badge

```tsx
// In Sidebar.tsx
const { pendingModeration } = useSidebarPendingCounts()

// On the Moderation menu item:
{pendingModeration > 0 && (
  <span className="ml-auto bg-error-500 text-white text-xs font-bold rounded-full px-2 py-0.5 min-w-[20px] text-center">
    {pendingModeration > 99 ? '99+' : pendingModeration}
  </span>
)}
```

---

## 9. Toast on New Notification

```typescript
// In useNotificationWebSocket — on new notification:
toast.info(notification.title, { duration: 5000 })
```

---

## 10. Verify

- [ ] Submit a listing from public app → admin notification bell badge increments in real time
- [ ] Approve a listing → dealer's public app shows notification
- [ ] Click notification → navigates to correct page (e.g. `/moderation` or `/cars/{id}`)
- [ ] Mark all as read → count resets to 0
- [ ] Disconnect WiFi 10s → reconnect → missed notifications synced
- [ ] Browser console: NO debug logs (clean)
- [ ] WebSocket URL: verified in DevTools Network → WS tab
