import { useCallback, useRef } from 'react';
import type { Notification } from '@cars/types';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { store } from '@/store';
import { authApi } from '@/services/endpoints/auth/authApi';
import {
  addNotification,
  markRead,
  markAllRead,
  removeNotification,
  setNotifications,
  setUnreadCount,
} from '@/store/slices/notificationsSlice';
import { incrementPendingModeration } from '@/store/slices/sidebarSlice';
import { selectIsAuthenticated } from '@/store/slices/authSlice';
import { useWebSocket, type WebSocketMessage } from './useWebSocket';

const LAST_SEEN_KEY = 'admin_notifications_last_seen';

/** VITE_WS_HOST unset (default): same-origin dev proxy — cookie auth works as-is.
 * VITE_WS_HOST set (prod, e.g. a CloudFront domain fronting the backend): the browser won't
 * send our same-site cookie cross-origin, so we fetch a short-lived single-use ticket over the
 * existing (cookie-authenticated) /api proxy first and carry it in the query string instead. */
async function buildWsUrl(): Promise<string> {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const wsHost = import.meta.env.VITE_WS_HOST as string | undefined;
  if (!wsHost) {
    return `${protocol}//${window.location.host}/ws/notifications`;
  }
  try {
    const result = await store.dispatch(authApi.endpoints.wsTicket.initiate()).unwrap();
    return `${protocol}//${wsHost}/ws/notifications?ticket=${encodeURIComponent(result.ticket)}`;
  } catch {
    return '';
  }
}

function isNotificationPayload(value: unknown): value is Notification {
  if (typeof value !== 'object' || value === null) return false;
  const obj = value as Record<string, unknown>;
  return typeof obj.id === 'string' && typeof obj.title === 'string' && typeof obj.type === 'string';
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

function getLastSeenTimestamp(): string | null {
  try {
    return localStorage.getItem(LAST_SEEN_KEY);
  } catch {
    return null;
  }
}

function setLastSeenTimestamp(): void {
  try {
    localStorage.setItem(LAST_SEEN_KEY, new Date().toISOString());
  } catch { /* noop */ }
}

interface Options {
  enabled?: boolean;
  onNewNotification?: (notification: Notification) => void;
}

export function useNotificationWebSocket(options: Options = {}) {
  const { enabled = true, onNewNotification } = options;
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const sendRef = useRef<(msg: WebSocketMessage) => void>(() => {});

  const pushNotification = useCallback((notification: Notification) => {
    dispatch(addNotification(notification));
    onNewNotification?.(notification);
    if (notification.category === 'MODERATION') {
      dispatch(incrementPendingModeration());
    }
  }, [dispatch, onNewNotification]);

  const handleMessage = useCallback((message: WebSocketMessage | string) => {
    if (typeof message === 'string') return;

    const raw = message as unknown as Record<string, unknown>;

    // Raw NotificationDto push from backend (has category, not envelope.data)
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
            dispatch(setUnreadCount(message.data.unreadCount));
          }
          return;
        }
        case 'notification_read': {
          const id = message.data.notificationId;
          if (typeof id === 'string') dispatch(markRead(id));
          if (typeof message.data.unreadCount === 'number') {
            dispatch(setUnreadCount(message.data.unreadCount));
          }
          return;
        }
        case 'sync_response': {
          const list = message.data.notifications;
          if (Array.isArray(list)) {
            dispatch(setNotifications(list.filter(isNotificationPayload)));
          }
          if (typeof message.data.unreadCount === 'number') {
            dispatch(setUnreadCount(message.data.unreadCount));
          }
          return;
        }
        default:
          break;
      }
    }
  }, [dispatch, pushNotification]);

  const handleOpen = useCallback(() => {
    const since = getLastSeenTimestamp();
    if (since) {
      sendRef.current({ type: 'sync_request', data: { since } });
    }
    setLastSeenTimestamp();
  }, []);

  const ws = useWebSocket({
    url: buildWsUrl,
    enabled: enabled && isAuthenticated,
    onMessage: handleMessage,
    onOpen: handleOpen,
  });

  sendRef.current = ws.send;

  const markAsReadWs = useCallback((notificationId: string) => {
    ws.send({ type: 'notification_read', data: { notificationId } });
    dispatch(markRead(notificationId));
  }, [ws, dispatch]);

  const markAllAsReadWs = useCallback(() => {
    ws.send({ type: 'notification_read_all', data: {} });
    dispatch(markAllRead());
  }, [ws, dispatch]);

  const deleteNotificationWs = useCallback((notificationId: string) => {
    ws.send({ type: 'notification_delete', data: { notificationId } });
    dispatch(removeNotification(notificationId));
  }, [ws, dispatch]);

  return {
    isConnected: ws.isConnected,
    isConnecting: ws.isConnecting,
    error: ws.error,
    reconnectAttempt: ws.reconnectAttempt,
    reconnect: ws.reconnect,
    disconnect: ws.disconnect,
    markAsRead: markAsReadWs,
    markAllAsRead: markAllAsReadWs,
    deleteNotification: deleteNotificationWs,
  };
}
