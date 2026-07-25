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
import { useWebSocket, type WebSocketMessage } from '@/shared/hooks/useWebSocket';

const LAST_SEEN_KEY = 'public_notifications_last_seen';

/** Cookie auth: ACCESS_TOKEN is sent automatically on handshake (no query token). */
function buildWsUrl(): string {
  if (typeof window === 'undefined') return '';
  const isDev = process.env.NODE_ENV === 'development';
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  // Dev: hit Spring directly (Next does not proxy WS). Cookies are host-bound, not port-bound.
  const host = isDev ? 'localhost:8080' : window.location.host;
  return `${protocol}//${host}/ws/notifications`;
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
  const { isAuthenticated } = useAuth();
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
      pushNotification(normalizeNotification(raw));
      return;
    }

    if (message.type && message.data) {
      switch (message.type) {
        case 'notification': {
          const payload = message.data.notification;
          if (isNotificationPayload(payload)) pushNotification(payload);
          if (typeof message.data.unreadCount === 'number') {
            setUnreadCount(message.data.unreadCount);
          }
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

  const wsUrl = useMemo(() => (isAuthenticated ? buildWsUrl() : ''), [isAuthenticated]);

  const ws = useWebSocket({
    url: wsUrl,
    enabled: isAuthenticated && !!wsUrl,
    onMessage: handleMessage,
    onOpen: handleOpen,
  });

  sendRef.current = ws.send;

  const refresh = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const count = await notificationsApi.unreadCount();
      setUnreadCount(count);
    } catch { /* offline */ }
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
