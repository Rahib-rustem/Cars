'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Notification } from '@cars/types';
import { useAuth } from '@/shared/contexts/AuthContext';
import { notificationsApi } from '@/shared/services/notificationsApi';
import { apiClient } from '@/shared/libs/api';
import { useWebSocket, type WebSocketMessage } from '@/shared/hooks/useWebSocket';

const LAST_SEEN_KEY = 'public_notifications_last_seen';

/** A notification landing the instant its underlying event happens reads as "it was already
 * there", not as something that just arrived — delaying the live push a few seconds makes it
 * register as a real-time event instead. Only applies to WS pushes, never the initial list load. */
const LIVE_PUSH_DELAY_MS = 7_000;
/** An unread count fetched this recently is fresh enough for the socket-connect re-sync. */
const UNREAD_FRESH_MS = 5_000;

/** Dev: hit Spring directly (Next does not proxy WS); cookie auth works as-is (host-bound, not
 * port-bound). Prod: NEXT_PUBLIC_WS_HOST points at a CloudFront domain fronting the backend
 * (Amplify itself can't proxy a WebSocket upgrade) — that's a different origin than the page, so
 * the same-site cookie won't be sent; fetch a short-lived single-use ticket over the existing
 * (cookie-authenticated) /api proxy first and carry it in the query string instead. */
async function buildWsUrl(): Promise<string> {
  if (typeof window === 'undefined') return '';
  const isDev = process.env.NODE_ENV === 'development';
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  if (isDev) {
    // NEXT_PUBLIC_DEV_WS_HOST: a dev server whose backend isn't on :8080 (the e2e stand, 18080).
    // Before 2026-11-16 this was fixed to :8080, so the stand's pages connected to the real dev
    // backend instead (403) and never received a live notification.
    const devHost = process.env.NEXT_PUBLIC_DEV_WS_HOST?.trim() || 'localhost:8080';
    return `${protocol}//${devHost}/ws/notifications`;
  }
  const wsHost = process.env.NEXT_PUBLIC_WS_HOST;
  if (!wsHost) {
    return `${protocol}//${window.location.host}/ws/notifications`;
  }
  try {
    const { data } = await apiClient.post<{ ticket: string }>('/auth/ws-ticket');
    return `${protocol}//${wsHost}/ws/notifications?ticket=${encodeURIComponent(data.ticket)}`;
  } catch (err) {
    console.error('[notifications] Failed to obtain WS ticket:', err);
    return '';
  }
}

function normalizeNotification(raw: Record<string, unknown>): Notification {
  return {
    id: String(raw.id),
    type: raw.type as Notification['type'],
    category: raw.category as Notification['category'],
    title: String(raw.title),
    message: String(raw.message ?? ''),
    link: raw.link != null ? String(raw.link) : null,
    metadata: (raw.metadata as Record<string, unknown> | null) ?? null,
    read: Boolean(raw.read),
    createdAt: String(raw.createdAt ?? new Date().toISOString()),
  };
}

function isNotificationPayload(value: unknown): value is Notification {
  if (typeof value !== 'object' || value === null) return false;
  const obj = value as Record<string, unknown>;
  return typeof obj.id === 'string' && typeof obj.title === 'string' && typeof obj.type === 'string';
}

interface NotificationsContextValue {
  items: Notification[];
  unreadCount: number;
  loading: boolean;
  isConnected: boolean;
  isConnecting: boolean;
  refresh: () => Promise<void>;
  loadList: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  removeLocal: (id: string) => void;
}

const NotificationsContext = createContext<NotificationsContextValue | null>(null);

export function NotificationsProvider({ children }: { children: ReactNode }) {
  // background fetches + the socket wait for the confirmed session (see isSessionReady)
  const { isSessionReady: isAuthenticated } = useAuth();
  const [items, setItems] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const sendRef = useRef<(msg: WebSocketMessage) => void>(() => {});

  const pushNotification = useCallback((notification: Notification) => {
    setItems((prev) => {
      if (prev.some((n) => n.id === notification.id)) return prev;
      return [notification, ...prev];
    });
    if (!notification.read) {
      setUnreadCount((c) => c + 1);
    }
  }, []);

  const handleMessage = useCallback((message: WebSocketMessage | string) => {
    if (typeof message === 'string') return;
    const raw = message as unknown as Record<string, unknown>;

    if (typeof raw.id === 'string' && typeof raw.title === 'string' && raw.category) {
      const notification = normalizeNotification(raw);
      window.setTimeout(() => pushNotification(notification), LIVE_PUSH_DELAY_MS);
      return;
    }

    if (message.type && message.data) {
      switch (message.type) {
        case 'notification': {
          const payload = message.data.notification;
          const unreadCount = message.data.unreadCount;
          window.setTimeout(() => {
            if (isNotificationPayload(payload)) pushNotification(payload);
            if (typeof unreadCount === 'number') {
              setUnreadCount(unreadCount);
            }
          }, LIVE_PUSH_DELAY_MS);
          break;
        }
        case 'notification_read': {
          const id = message.data.notificationId;
          if (typeof id === 'string') {
            setItems((prev) =>
              prev.map((n) => (n.id === id ? { ...n, read: true } : n)),
            );
          }
          if (typeof message.data.unreadCount === 'number') {
            setUnreadCount(message.data.unreadCount);
          }
          break;
        }
        case 'sync_response': {
          const list = message.data.notifications;
          if (Array.isArray(list)) {
            setItems(list.filter(isNotificationPayload));
          }
          if (typeof message.data.unreadCount === 'number') {
            setUnreadCount(message.data.unreadCount);
          }
          break;
        }
        default:
          break;
      }
    }
  }, [pushNotification]);

  const handleOpen = useCallback(() => {
    try {
      const since = localStorage.getItem(LAST_SEEN_KEY);
      if (since) {
        sendRef.current({ type: 'sync_request', data: { since } });
      }
      localStorage.setItem(LAST_SEEN_KEY, new Date().toISOString());
    } catch { /* noop */ }
  }, []);

  const ws = useWebSocket({
    url: buildWsUrl,
    enabled: isAuthenticated,
    onMessage: handleMessage,
    onOpen: handleOpen,
  });

  sendRef.current = ws.send;

  // The count is asked for on login and again when the socket connects — a few hundred ms apart
  // on every page load, so each page fired it twice (2026-10-21). Join an in-flight request and
  // skip one answered moments ago; a reconnect after a real drop still re-syncs.
  const refreshInFlight = useRef<Promise<void> | null>(null);
  const refreshedAt = useRef(0);
  const refresh = useCallback(async () => {
    if (!isAuthenticated) return;
    if (refreshInFlight.current) return refreshInFlight.current;
    if (Date.now() - refreshedAt.current < UNREAD_FRESH_MS) return;
    refreshInFlight.current = (async () => {
      try {
        const count = await notificationsApi.unreadCount();
        setUnreadCount(count);
        refreshedAt.current = Date.now();
      } catch { /* offline */ }
      finally {
        refreshInFlight.current = null;
      }
    })();
    return refreshInFlight.current;
  }, [isAuthenticated]);

  const loadList = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const page = await notificationsApi.list(0, 20);
      setItems(page.content);
      setUnreadCount(page.content.filter((n) => !n.read).length);
    } catch { /* keep WS state */ }
    finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      void refresh();
    } else {
      setItems([]);
      setUnreadCount(0);
      refreshedAt.current = 0; // the next account must not inherit "fresh"
    }
  }, [isAuthenticated, refresh]);

  useEffect(() => {
    if (ws.isConnected) void refresh();
  }, [ws.isConnected, refresh]);

  const markAsRead = useCallback(async (id: string) => {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
    ws.send({ type: 'notification_read', data: { notificationId: id } });
    try {
      await notificationsApi.markRead(id);
    } catch { /* optimistic */ }
  }, [ws]);

  const markAllAsRead = useCallback(async () => {
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
    ws.send({ type: 'notification_read_all', data: {} });
    try {
      await notificationsApi.markAllRead();
    } catch { /* optimistic */ }
  }, [ws]);

  const removeLocal = useCallback((id: string) => {
    setItems((prev) => {
      const removed = prev.find((n) => n.id === id);
      if (removed && !removed.read) {
        setUnreadCount((c) => Math.max(0, c - 1));
      }
      return prev.filter((n) => n.id !== id);
    });
    ws.send({ type: 'notification_delete', data: { notificationId: id } });
  }, [ws]);

  const value = useMemo<NotificationsContextValue>(
    () => ({
      items,
      unreadCount,
      loading,
      isConnected: ws.isConnected,
      isConnecting: ws.isConnecting,
      refresh,
      loadList,
      markAsRead,
      markAllAsRead,
      removeLocal,
    }),
    [
      items,
      unreadCount,
      loading,
      ws.isConnected,
      ws.isConnecting,
      refresh,
      loadList,
      markAsRead,
      markAllAsRead,
      removeLocal,
    ],
  );

  return (
    <NotificationsContext.Provider value={value}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications(): NotificationsContextValue {
  const ctx = useContext(NotificationsContext);
  if (!ctx) {
    throw new Error('useNotifications must be used within NotificationsProvider');
  }
  return ctx;
}
