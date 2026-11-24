# Real-Time Notifications Guide

> WebSocket-based real-time notification system for the Cars Sale Platform.
> Covers architecture, connection management, message protocol, Spring Boot gateway, frontend hooks, and UI.

---

## Table of Contents

1. [What We Need Real-Time For](#1-what-we-need-real-time-for)
2. [Architecture Overview](#2-architecture-overview)
3. [WebSocket vs Polling vs SSE](#3-websocket-vs-polling-vs-sse)
4. [Message Protocol](#4-message-protocol)
5. [Spring Boot WebSocket Gateway](#5-spring-boot-websocket-gateway)
6. [Frontend — Base WebSocket Hook](#6-frontend--base-websocket-hook)
7. [Frontend — Notification Hook](#7-frontend--notification-hook)
8. [Frontend — Sidebar Pending Counts](#8-frontend--sidebar-pending-counts)
9. [Frontend — Notification UI](#9-frontend--notification-ui)
10. [Connection States & Reconnection](#10-connection-states--reconnection)
11. [Authentication](#11-authentication)
12. [Notification Types](#12-notification-types)
13. [Public App Notifications](#13-public-app-notifications)
14. [Testing](#14-testing)
15. [TODO Tasks](#15-todo-tasks)

---

## 1. What We Need Real-Time For

### Admin Panel

| Event | Who Gets Notified | Use Case |
|---|---|---|
| New listing submitted | Admin | Pending count badge in sidebar goes up |
| Listing status changed | Admin | Notification: "Toyota Corolla listing approved" |
| New user registered | Admin | Stats counter update |
| New inquiry received | Admin | Badge update |
| System error | Admin | Critical alert |

### Public App (Buyers & Dealers)

| Event | Who Gets Notified | Use Case |
|---|---|---|
| Listing approved/rejected | Dealer | "Your listing is now live" notification |
| New inquiry on your listing | Dealer | "New message from a buyer" |
| Reply to inquiry | Buyer | "The dealer replied to your inquiry" |
| Listing expiring soon | Dealer | Renewal reminder |
| Account status change | User | "Your account has been verified" |

---

## 2. Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        Browser                              │
│                                                             │
│  Admin App ──────────────────────────────────────────────┐  │
│  Public App ─────────────────────────────────────────────┤  │
│                                                           │  │
│   useWebSocket()                                          │  │
│       ↕  (ws:// or wss://)                                │  │
│   useNotificationWebSocket()                              │  │
│       ↕                                                   │  │
│   NotificationBell ← unreadCount                         │  │
│   NotificationDropdown ← notifications[]                 │  │
└───────────────────────────────────────────────────────────┘
                         │
               WebSocket connection
               (JWT in headers/query)
                         │
┌────────────────────────▼────────────────────────────────────┐
│                  Spring Boot Backend                         │
│                                                             │
│  NotificationGateway (/api/notifications/ws)                │
│      ├── handleConnection()    → authenticate + subscribe   │
│      ├── handleDisconnect()    → unsubscribe                │
│      ├── handlePing()          → respond with pong          │
│      ├── handleRead()          → mark notification as read  │
│      └── sendToUser(userId, notification)  → push to client │
│                                                             │
│  NotificationService                                        │
│      ├── createNotification(userId, type, data)             │
│      └── broadcastToUser(userId, notification)              │
│                                                             │
│  PostgreSQL (notifications table)                           │
└─────────────────────────────────────────────────────────────┘
```

### Key Points

- The backend stores all notifications in the database. WebSocket is the **push** channel — it delivers new notifications in real-time.
- If the WebSocket connection drops, the client falls back to polling (`GET /api/notifications?unread=true`) to not miss anything.
- On reconnect, the client fetches missed notifications since the last seen timestamp.
- JWT token is validated on connection. Invalid token = connection refused.

---

## 3. WebSocket vs Polling vs SSE

| Approach | Latency | Server Load | Complexity | Use Case |
|---|---|---|---|---|
| **Polling** (GET every 30s) | 0–30s | High (many requests) | Low | Fallback only |
| **SSE** (Server-Sent Events) | ~100ms | Low | Low | One-way push (server → client only) |
| **WebSocket** | ~50ms | Low | Medium | Two-way: marks read, deletes, pings |

**We use WebSocket because:**
- The client needs to send back "mark as read" and "delete notification" actions
- We want bi-directional communication in one persistent connection
- SSE would require separate endpoints for read/delete actions

---

## 4. Message Protocol

All messages are JSON. Every message has:
```json
{
  "type": "string",     // Message type identifier
  "data": {},           // Payload (type-specific)
  "timestamp": "string" // ISO 8601
}
```

### Client → Server Messages

```typescript
// Keepalive ping (sent every 30 seconds)
{ "type": "ping", "data": {}, "timestamp": "..." }

// Mark a single notification as read
{ "type": "notification_read", "data": { "notificationId": "abc-123" }, "timestamp": "..." }

// Mark all notifications as read
{ "type": "notification_read_all", "data": {}, "timestamp": "..." }

// Delete a notification
{ "type": "notification_delete", "data": { "notificationId": "abc-123" }, "timestamp": "..." }

// Request current unread count (on reconnect)
{ "type": "sync_request", "data": { "since": "2026-07-04T10:00:00Z" }, "timestamp": "..." }
```

### Server → Client Messages

```typescript
// Keepalive pong (response to ping)
{ "type": "pong", "data": {}, "timestamp": "..." }

// New notification pushed to client
{
  "type": "notification",
  "data": {
    "notification": {
      "id": "abc-123",
      "type": "info" | "success" | "warning" | "error",
      "category": "listing" | "inquiry" | "user" | "system" | "moderation",
      "title": "Listing Approved",
      "message": "Your 2022 Toyota Corolla listing is now live.",
      "read": false,
      "createdAt": "2026-07-04T12:00:00Z",
      "link": "/listings/123",
      "metadata": { "carId": 123, "make": "Toyota", "model": "Corolla" }
    },
    "unreadCount": 5
  },
  "timestamp": "..."
}

// Notification marked as read (confirmation + updated count)
{
  "type": "notification_read",
  "data": {
    "notificationId": "abc-123",
    "unreadCount": 4
  },
  "timestamp": "..."
}

// Sync response (all unread + missed notifications since timestamp)
{
  "type": "sync_response",
  "data": {
    "notifications": [...],
    "unreadCount": 3
  },
  "timestamp": "..."
}

// Error message
{
  "type": "error",
  "data": {
    "code": "NOTIFICATION_NOT_FOUND",
    "message": "Notification abc-123 not found"
  },
  "timestamp": "..."
}
```

---

## 5. Spring Boot WebSocket Gateway

### Dependencies

Add to `pom.xml`:

```xml
<dependency>
  <groupId>org.springframework.boot</groupId>
  <artifactId>spring-boot-starter-websocket</artifactId>
</dependency>
```

### `WebSocketConfig.java`

```java
@Configuration
@EnableWebSocket
public class WebSocketConfig implements WebSocketConfigurer {

    @Autowired
    private NotificationWebSocketHandler notificationHandler;

    @Autowired
    private JwtWebSocketHandshakeInterceptor handshakeInterceptor;

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        registry.addHandler(notificationHandler, "/api/notifications/ws")
                .addInterceptors(handshakeInterceptor)
                .setAllowedOrigins("${app.cors.allowed-origins}");
    }
}
```

### `JwtWebSocketHandshakeInterceptor.java`

```java
@Component
public class JwtWebSocketHandshakeInterceptor implements HandshakeInterceptor {

    @Autowired
    private JwtUtil jwtUtil;

    @Override
    public boolean beforeHandshake(
            ServerHttpRequest request,
            ServerHttpResponse response,
            WebSocketHandler wsHandler,
            Map<String, Object> attributes
    ) {
        // Try to get token from query parameter: ws://host/ws?token=xxx
        String token = null;
        URI uri = ((ServletServerHttpRequest) request).getURI();
        String query = uri.getQuery();
        if (query != null) {
            token = Arrays.stream(query.split("&"))
                .filter(p -> p.startsWith("token="))
                .map(p -> p.substring(6))
                .findFirst()
                .orElse(null);
        }

        // Also try Authorization header
        if (token == null) {
            String auth = request.getHeaders().getFirst("Authorization");
            if (auth != null && auth.startsWith("Bearer ")) {
                token = auth.substring(7);
            }
        }

        if (token == null || !jwtUtil.validateToken(token)) {
            log.warn("WebSocket connection refused — invalid or missing JWT");
            return false;
        }

        String userEmail = jwtUtil.extractUsername(token);
        attributes.put("userEmail", userEmail);
        return true;
    }

    @Override
    public void afterHandshake(...) {}
}
```

### `NotificationWebSocketHandler.java`

```java
@Component
@Slf4j
public class NotificationWebSocketHandler extends TextWebSocketHandler {

    // Map of userId → list of WebSocket sessions (user can have multiple tabs open)
    private final ConcurrentHashMap<Long, Set<WebSocketSession>> userSessions
        = new ConcurrentHashMap<>();

    @Autowired private UserRepository userRepository;
    @Autowired private NotificationService notificationService;
    @Autowired private ObjectMapper objectMapper;

    @Override
    public void afterConnectionEstablished(WebSocketSession session) throws Exception {
        String email = (String) session.getAttributes().get("userEmail");
        User user = userRepository.findByEmail(email)
            .orElseThrow(() -> new RuntimeException("User not found: " + email));

        // Store session
        userSessions.computeIfAbsent(user.getId(), k -> ConcurrentHashMap.newKeySet())
                    .add(session);
        session.getAttributes().put("userId", user.getId());

        log.info("WebSocket connected userId={} sessionId={}", user.getId(), session.getId());

        // Send current unread count immediately on connect
        long unreadCount = notificationService.getUnreadCount(user.getId());
        sendMessage(session, Map.of("type", "sync_response", "data", Map.of(
            "notifications", notificationService.getRecent(user.getId(), 20),
            "unreadCount", unreadCount
        )));
    }

    @Override
    protected void handleTextMessage(WebSocketSession session, TextMessage message) throws Exception {
        Long userId = (Long) session.getAttributes().get("userId");
        Map<String, Object> payload = objectMapper.readValue(message.getPayload(), Map.class);
        String type = (String) payload.get("type");

        switch (type) {
            case "ping" -> sendMessage(session, Map.of("type", "pong", "data", Map.of()));
            case "notification_read" -> handleMarkRead(session, userId, payload);
            case "notification_read_all" -> handleMarkAllRead(session, userId);
            case "notification_delete" -> handleDelete(session, userId, payload);
            case "sync_request" -> handleSyncRequest(session, userId, payload);
            default -> log.warn("Unknown WebSocket message type: {}", type);
        }
    }

    @Override
    public void afterConnectionClosed(WebSocketSession session, CloseStatus status) {
        Long userId = (Long) session.getAttributes().get("userId");
        if (userId != null) {
            Set<WebSocketSession> sessions = userSessions.get(userId);
            if (sessions != null) {
                sessions.remove(session);
                if (sessions.isEmpty()) {
                    userSessions.remove(userId);
                }
            }
        }
        log.info("WebSocket disconnected sessionId={} status={}", session.getId(), status);
    }

    /**
     * Called by NotificationService to push a notification to a specific user.
     * All tabs the user has open will receive the notification.
     */
    public void sendNotificationToUser(Long userId, NotificationDto notification) {
        Set<WebSocketSession> sessions = userSessions.get(userId);
        if (sessions == null || sessions.isEmpty()) return;

        Map<String, Object> message = Map.of(
            "type", "notification",
            "data", Map.of(
                "notification", notification,
                "unreadCount", notificationService.getUnreadCount(userId)
            ),
            "timestamp", Instant.now().toString()
        );

        sessions.forEach(session -> {
            if (session.isOpen()) {
                sendMessage(session, message);
            }
        });
    }

    private void sendMessage(WebSocketSession session, Object data) {
        try {
            String json = objectMapper.writeValueAsString(data);
            session.sendMessage(new TextMessage(json));
        } catch (Exception e) {
            log.error("Failed to send WebSocket message sessionId={}: {}",
                      session.getId(), e.getMessage());
        }
    }
}
```

### `NotificationService.java` — Triggering Notifications

```java
@Service
@Slf4j
public class NotificationService {

    @Autowired private NotificationRepository notificationRepository;
    @Autowired private NotificationWebSocketHandler wsHandler;

    /**
     * Create a notification for a user and push it in real-time.
     */
    @Transactional
    public void notify(Long userId, NotificationType type, String title, String message,
                       String link, Map<String, Object> metadata) {
        // 1. Persist to database
        Notification notification = Notification.builder()
            .userId(userId)
            .type(type)
            .title(title)
            .message(message)
            .link(link)
            .metadata(metadata)
            .read(false)
            .build();
        notification = notificationRepository.save(notification);

        // 2. Push to user via WebSocket (if they're online)
        NotificationDto dto = NotificationDto.from(notification);
        wsHandler.sendNotificationToUser(userId, dto);

        log.info("Notification sent userId={} type={} title={}", userId, type, title);
    }

    // Called from CarService when listing is approved
    public void notifyListingApproved(Car car) {
        notify(
            car.getDealer().getUser().getId(),
            NotificationType.SUCCESS,
            "Listing Approved",
            String.format("Your %d %s %s listing is now live!", car.getYear(), car.getMake(), car.getModel()),
            "/elanlar/" + car.getId(),
            Map.of("carId", car.getId(), "make", car.getMake(), "model", car.getModel())
        );
    }

    // Called from InquiryService when a new inquiry is received
    public void notifyNewInquiry(Inquiry inquiry) {
        notify(
            inquiry.getCar().getDealer().getUser().getId(),
            NotificationType.INFO,
            "New Inquiry",
            String.format("%s asked about your %s %s", inquiry.getContactName(),
                          inquiry.getCar().getMake(), inquiry.getCar().getModel()),
            "/dashboard/dealer/inquiries",
            Map.of("inquiryId", inquiry.getId(), "carId", inquiry.getCar().getId())
        );
    }
}
```

---

## 6. Frontend — Base WebSocket Hook

```typescript
// shared/hooks/useWebSocket.ts

export interface WebSocketOptions {
  url: string
  enabled: boolean
  reconnectInterval?: number       // ms between reconnect attempts (default: 3000)
  maxReconnectAttempts?: number    // max attempts before giving up (default: 10)
  pingInterval?: number            // ms between keepalive pings (default: 30000)
  onMessage?: (message: WsMessage) => void
  onOpen?: () => void
  onClose?: () => void
  onError?: (error: Event) => void
}

export interface WebSocketState {
  isConnected: boolean
  isConnecting: boolean
  error: string | null
  reconnectAttempt: number
}

export function useWebSocket(options: WebSocketOptions) {
  const {
    url,
    enabled,
    reconnectInterval = 3000,
    maxReconnectAttempts = 10,
    pingInterval = 30000,
  } = options

  const [state, setState] = useState<WebSocketState>({
    isConnected: false,
    isConnecting: false,
    error: null,
    reconnectAttempt: 0,
  })

  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout>>()
  const pingTimerRef = useRef<ReturnType<typeof setInterval>>()
  const reconnectCountRef = useRef(0)
  const isMountedRef = useRef(true)

  const send = useCallback((message: object) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        ...message,
        timestamp: new Date().toISOString(),
      }))
    }
  }, [])

  const connect = useCallback(() => {
    if (!enabled || !isMountedRef.current) return

    setState(s => ({ ...s, isConnecting: true, error: null }))

    const ws = new WebSocket(url)
    wsRef.current = ws

    ws.onopen = () => {
      if (!isMountedRef.current) return
      reconnectCountRef.current = 0
      setState({ isConnected: true, isConnecting: false, error: null, reconnectAttempt: 0 })
      options.onOpen?.()

      // Start keepalive pings
      pingTimerRef.current = setInterval(() => {
        send({ type: 'ping', data: {} })
      }, pingInterval)
    }

    ws.onmessage = (event) => {
      if (!isMountedRef.current) return
      try {
        const message = JSON.parse(event.data) as WsMessage
        if (message.type !== 'pong') {
          options.onMessage?.(message)
        }
      } catch {
        // Ignore malformed messages
      }
    }

    ws.onerror = (error) => {
      if (!isMountedRef.current) return
      options.onError?.(error)
    }

    ws.onclose = () => {
      if (!isMountedRef.current) return
      clearInterval(pingTimerRef.current)
      setState(s => ({ ...s, isConnected: false, isConnecting: false }))
      options.onClose?.()

      // Reconnect with exponential backoff
      if (reconnectCountRef.current < maxReconnectAttempts) {
        const delay = Math.min(reconnectInterval * Math.pow(1.5, reconnectCountRef.current), 30000)
        reconnectCountRef.current += 1
        setState(s => ({ ...s, reconnectAttempt: reconnectCountRef.current }))
        reconnectTimerRef.current = setTimeout(connect, delay)
      } else {
        setState(s => ({ ...s, error: 'Max reconnect attempts reached' }))
      }
    }
  }, [url, enabled, pingInterval])

  useEffect(() => {
    isMountedRef.current = true
    if (enabled) connect()

    return () => {
      isMountedRef.current = false
      clearTimeout(reconnectTimerRef.current)
      clearInterval(pingTimerRef.current)
      wsRef.current?.close()
    }
  }, [enabled, connect])

  const disconnect = useCallback(() => {
    wsRef.current?.close()
  }, [])

  const reconnect = useCallback(() => {
    reconnectCountRef.current = 0
    wsRef.current?.close()
    connect()
  }, [connect])

  return { ...state, send, disconnect, reconnect }
}
```

---

## 7. Frontend — Notification Hook

```typescript
// shared/hooks/useNotificationWebSocket.ts

export interface Notification {
  id: string
  type: 'info' | 'success' | 'warning' | 'error'
  category: 'listing' | 'inquiry' | 'user' | 'system' | 'moderation'
  title: string
  message: string
  read: boolean
  createdAt: string
  link?: string
  metadata?: Record<string, unknown>
}

interface UseNotificationOptions {
  enabled?: boolean
  onNewNotification?: (n: Notification) => void
}

export function useNotificationWebSocket(options: UseNotificationOptions = {}) {
  const { enabled = true, onNewNotification } = options
  const { user } = useAuth()
  const dispatch = useAppDispatch()

  const token = getAuthToken()
  const wsUrl = `${import.meta.env.VITE_WS_URL}/api/notifications/ws?token=${token}`

  const { isConnected, isConnecting, error, send, reconnect } = useWebSocket({
    url: wsUrl,
    enabled: enabled && !!user,
    onMessage: (message) => {
      switch (message.type) {
        case 'notification': {
          const { notification, unreadCount } = message.data
          dispatch(addNotification(notification))
          dispatch(setUnreadCount(unreadCount))
          onNewNotification?.(notification)
          break
        }
        case 'notification_read': {
          const { notificationId, unreadCount } = message.data
          dispatch(markNotificationRead(notificationId))
          dispatch(setUnreadCount(unreadCount))
          break
        }
        case 'sync_response': {
          const { notifications, unreadCount } = message.data
          dispatch(setNotifications(notifications))
          dispatch(setUnreadCount(unreadCount))
          break
        }
      }
    },
    onOpen: () => {
      // Request any missed notifications since last disconnect
      const lastSeen = getLastSeenTimestamp()
      if (lastSeen) {
        send({ type: 'sync_request', data: { since: lastSeen } })
      }
    },
  })

  const markAsRead = useCallback((notificationId: string) => {
    send({ type: 'notification_read', data: { notificationId } })
  }, [send])

  const markAllAsRead = useCallback(() => {
    send({ type: 'notification_read_all', data: {} })
  }, [send])

  const deleteNotification = useCallback((notificationId: string) => {
    send({ type: 'notification_delete', data: { notificationId } })
    dispatch(removeNotification(notificationId))
  }, [send, dispatch])

  return {
    isConnected,
    isConnecting,
    error,
    reconnect,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  }
}
```

---

## 8. Frontend — Sidebar Pending Counts

The sidebar shows live badge counts for items needing attention (e.g., listings awaiting moderation approval).

```typescript
// shared/hooks/useSidebarPendingCounts.ts

export function useSidebarPendingCounts() {
  const dispatch = useAppDispatch()
  const { isConnected } = useNotificationWebSocket({
    onNewNotification: (notification) => {
      // When a new listing is submitted, increment the moderation count
      if (notification.category === 'moderation') {
        dispatch(incrementPendingModeration())
      }
    }
  })

  // Also fetch initial counts on mount
  useEffect(() => {
    moderationApi.getPendingCount().then(count => {
      dispatch(setPendingModeration(count))
    })
  }, [])

  const pendingModeration = useAppSelector(s => s.sidebar.pendingModeration)
  const pendingInquiries = useAppSelector(s => s.sidebar.pendingInquiries)

  return { pendingModeration, pendingInquiries, isConnected }
}
```

In the sidebar:

```tsx
function Sidebar() {
  const { pendingModeration } = useSidebarPendingCounts()

  return (
    <nav>
      <SidebarItem path="/moderation" label="Moderation">
        {pendingModeration > 0 && (
          <span className="ml-auto bg-error-500 text-white text-xs font-bold rounded-full px-2 py-0.5 min-w-[20px] text-center">
            {pendingModeration > 99 ? '99+' : pendingModeration}
          </span>
        )}
      </SidebarItem>
    </nav>
  )
}
```

---

## 9. Frontend — Notification UI

### `NotificationBell` Component

```tsx
// shared/components/NotificationBell.tsx

export function NotificationBell() {
  const [open, setOpen] = useState(false)
  const unreadCount = useAppSelector(s => s.notifications.unreadCount)
  const { isConnected } = useNotificationWebSocket()

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(o => !o)}
        className="relative p-2 rounded-lg hover:bg-gray-100 transition-colors"
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
      >
        <BellIcon className="w-6 h-6 text-gray-600" />

        {/* Unread count badge */}
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-error-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}

        {/* Connection status dot */}
        <span
          className={cn(
            'absolute bottom-1 right-1 w-2 h-2 rounded-full',
            isConnected ? 'bg-success-500' : 'bg-gray-300'
          )}
          title={isConnected ? 'Live' : 'Offline'}
        />
      </button>

      {open && <NotificationDropdown onClose={() => setOpen(false)} />}
    </div>
  )
}
```

### `NotificationDropdown` Component

```tsx
export function NotificationDropdown({ onClose }: { onClose: () => void }) {
  const notifications = useAppSelector(s => s.notifications.items)
  const { markAsRead, markAllAsRead, deleteNotification } = useNotificationWebSocket()
  const navigate = useNavigate()

  const handleClick = (notification: Notification) => {
    if (!notification.read) {
      markAsRead(notification.id)
    }
    if (notification.link) {
      navigate(notification.link)
      onClose()
    }
  }

  return (
    // Real component: apps/public/src/shared/components/notifications/NotificationDropdown.tsx.
    // Below sm it spans the header row (inset-x-3) instead of hanging off the bell — anchored to
    // the bell it ran off a phone's left edge (2026-11-23).
    <div className="absolute inset-x-3 top-full mt-1 sm:inset-x-auto sm:right-0 sm:mt-2 sm:w-96 bg-white rounded-xl shadow-xl border border-gray-200 z-dropdown">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
        <h3 className="font-semibold text-gray-900">Notifications</h3>
        <button
          onClick={markAllAsRead}
          className="text-sm text-primary-600 hover:text-primary-700"
        >
          Mark all as read
        </button>
      </div>

      {/* Notification list */}
      <div className="max-h-96 overflow-y-auto">
        {notifications.length === 0 ? (
          <div className="py-8 text-center text-gray-500">No notifications</div>
        ) : (
          notifications.map(n => (
            <NotificationItem
              key={n.id}
              notification={n}
              onClick={handleClick}
              onDelete={deleteNotification}
            />
          ))
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-gray-100 text-center">
        <button
          onClick={() => { navigate('/notifications'); onClose() }}
          className="text-sm text-primary-600 hover:text-primary-700"
        >
          View all notifications
        </button>
      </div>
    </div>
  )
}
```

### `NotificationItem` Component

```tsx
function NotificationItem({
  notification,
  onClick,
  onDelete,
}: {
  notification: Notification
  onClick: (n: Notification) => void
  onDelete: (id: string) => void
}) {
  const timeAgo = formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })

  return (
    <div
      className={cn(
        'flex items-start gap-3 px-4 py-3 hover:bg-gray-50 cursor-pointer border-b border-gray-50',
        !notification.read && 'bg-primary-50/50'
      )}
      onClick={() => onClick(notification)}
    >
      {/* Type icon */}
      <div className={cn(
        'flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center mt-0.5',
        notification.type === 'success' && 'bg-success-100',
        notification.type === 'error' && 'bg-error-100',
        notification.type === 'warning' && 'bg-warning-100',
        notification.type === 'info' && 'bg-primary-100',
      )}>
        <NotificationTypeIcon type={notification.type} className="w-4 h-4" />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <p className={cn('text-sm', notification.read ? 'text-gray-700' : 'font-semibold text-gray-900')}>
          {notification.title}
        </p>
        <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{notification.message}</p>
        <p className="text-xs text-gray-400 mt-1">{timeAgo}</p>
      </div>

      {/* Unread dot + delete */}
      <div className="flex flex-col items-end gap-2 flex-shrink-0">
        {!notification.read && (
          <div className="w-2 h-2 rounded-full bg-primary-500" />
        )}
        <button
          onClick={(e) => { e.stopPropagation(); onDelete(notification.id) }}
          className="text-gray-300 hover:text-gray-500 opacity-0 group-hover:opacity-100"
          aria-label="Delete notification"
        >
          <XIcon className="w-3 h-3" />
        </button>
      </div>
    </div>
  )
}
```

---

## 10. Connection States & Reconnection

### State Machine

```
IDLE
  → connect() called
CONNECTING
  → WebSocket.onopen fires
CONNECTED
  → WebSocket.onclose fires (network drop)
RECONNECTING (attempt 1 of 10, delay 3s)
  → WebSocket.onopen fires
CONNECTED
  → ... or ...
  → max attempts reached
FAILED (show "Reconnect" button)
```

### Reconnection Strategy — Exponential Backoff

```
Attempt 1:  3 seconds
Attempt 2:  4.5 seconds
Attempt 3:  6.75 seconds
Attempt 4:  10 seconds
Attempt 5:  15 seconds
Attempt 6:  22.5 seconds (capped at 30s)
Attempt 7+: 30 seconds
Max:        10 attempts, then stop
```

This prevents overwhelming the server when many clients reconnect simultaneously after a server restart.

### Showing Connection State in UI

```tsx
// In the notification bell or header
function ConnectionIndicator() {
  const { isConnected, isConnecting, reconnectAttempt } = useNotificationWebSocket()

  if (isConnecting) {
    return <span className="text-xs text-gray-500">Connecting...</span>
  }

  if (!isConnected) {
    return (
      <span className="text-xs text-warning-600">
        {reconnectAttempt > 0 ? `Reconnecting... (${reconnectAttempt}/10)` : 'Offline'}
      </span>
    )
  }

  return null  // Connected — no indicator needed
}
```

---

## 11. Authentication

### Connection Authentication

The JWT token is passed as a query parameter on the WebSocket URL:

```
wss://api.carsplatform.com/api/notifications/ws?token=eyJhbGciOiJIUzI1NiJ9...
```

**Why query parameter instead of header?** The WebSocket API in browsers does not support custom headers on the initial handshake. The token in the URL is safe because:
- HTTPS/WSS encrypts the entire request including URL
- The token is short-lived (24 hours)
- The Spring Boot interceptor validates and removes it from logs

### Token Refresh

If the user's JWT expires while they're connected:
- The backend will reject new connections with the expired token
- But existing WebSocket connections stay alive (they're established before expiry)
- When the user's token is refreshed (after they perform an API call), the next WebSocket reconnect will use the new token

---

## 12. Notification Types

### Database Schema

```sql
CREATE TABLE notifications (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type        VARCHAR(20) NOT NULL,           -- info, success, warning, error
    category    VARCHAR(30) NOT NULL,           -- listing, inquiry, user, system, moderation
    title       VARCHAR(255) NOT NULL,
    message     TEXT NOT NULL,
    link        VARCHAR(500),
    metadata    JSONB,
    read        BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_notifications_user_read ON notifications(user_id, read);
CREATE INDEX idx_notifications_created ON notifications(created_at DESC);
```

### All Notification Events in the Cars Platform

```
LISTING_SUBMITTED      → Admin notified: new listing awaiting review
LISTING_APPROVED       → Dealer notified: their listing is live
LISTING_REJECTED       → Dealer notified: listing rejected (with reason)
LISTING_SOLD           → Dealer notified: they marked a listing as sold
LISTING_EXPIRING       → Dealer notified: listing expires in N days

INQUIRY_RECEIVED       → Dealer notified: buyer sent an inquiry
INQUIRY_REPLIED        → Buyer notified: dealer replied to their inquiry

ACCOUNT_VERIFIED       → Dealer notified: account/dealer profile verified
ACCOUNT_DISABLED       → User notified: account disabled (with reason)

SYSTEM_MAINTENANCE     → All users: planned downtime notice
```

---

## 13. Public App Notifications

The public app (Next.js) also needs notifications — dealers want to know about inquiries and listing status. The same WebSocket hook works in both apps.

```tsx
// apps/public/src/shared/hooks/useNotifications.ts
// Same useWebSocket + useNotificationWebSocket pattern
// But:
// - Token comes from NextAuth session (not localStorage)
// - Connection is made with user's JWT from session.user.accessToken
// - Notifications shown as toast + in a dropdown in the header

export function usePublicNotifications() {
  const { data: session } = useSession()
  const token = session?.user?.accessToken

  return useNotificationWebSocket({
    token,
    enabled: !!token,
    onNewNotification: (notification) => {
      // Show a toast for every new notification
      showNotificationToast(notification)
    }
  })
}
```

---

## 14. Testing

### Backend — Unit Test Gateway Handler

```java
@SpringBootTest
@AutoConfigureMockMvc
class NotificationWebSocketHandlerTest {

    @Test
    void whenListingApproved_notificationSentToDealer() {
        // 1. Create dealer user
        // 2. Connect WebSocket with dealer's token
        // 3. Approve a listing via CarService
        // 4. Assert notification received on WebSocket
    }
}
```

### Frontend — Test Hook

```typescript
// Test that the notification hook processes messages correctly
describe('useNotificationWebSocket', () => {
  it('dispatches notification on incoming message', async () => {
    const { result } = renderHook(() => useNotificationWebSocket(), {
      wrapper: Providers,
    })

    // Simulate incoming WebSocket message
    act(() => {
      mockWebSocket.onmessage({
        data: JSON.stringify({
          type: 'notification',
          data: { notification: mockNotification, unreadCount: 1 }
        })
      })
    })

    expect(result.current.unreadCount).toBe(1)
  })
})
```

### Manual Testing — Browser DevTools

1. Open browser → DevTools → Network → WS
2. Click on the WebSocket connection
3. In "Messages" tab you can see all sent/received messages in real-time
4. Trigger events (create listing, send inquiry) and watch messages appear

---

## 15. TODO Tasks

### Backend
- [ ] Add `spring-boot-starter-websocket` dependency
- [ ] Implement `WebSocketConfig.java`
- [ ] Implement `JwtWebSocketHandshakeInterceptor.java`
- [ ] Implement `NotificationWebSocketHandler.java`
- [ ] Implement `NotificationService.java` with create + push
- [ ] Create `notifications` table migration (V2)
- [ ] Wire `NotificationService.notifyListingApproved()` into `CarService`
- [ ] Wire `NotificationService.notifyNewInquiry()` into `InquiryService`
- [ ] Add notification REST endpoints: `GET /api/notifications`, `PATCH /api/notifications/{id}/read`

### Frontend — Admin
- [ ] Implement `useWebSocket` base hook
- [ ] Implement `useNotificationWebSocket` hook
- [ ] Add notifications Redux slice
- [ ] Implement `NotificationBell` component
- [ ] Implement `NotificationDropdown` component
- [ ] Implement `NotificationItem` component
- [ ] Implement `useSidebarPendingCounts` hook
- [ ] Wire pending count badges into Sidebar

### Frontend — Public
- [ ] Reuse `useNotificationWebSocket` with NextAuth token
- [ ] Add notification bell to public Header
- [ ] Show toast for new notifications
- [ ] Add `/cabinet/notifications` page for dealer notification history
