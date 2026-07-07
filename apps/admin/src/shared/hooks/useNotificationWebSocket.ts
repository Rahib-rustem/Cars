import { useCallback, useMemo, useRef } from 'react';
import type { Notification } from '@cars/types';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  addNotification,
  markRead,
  markAllRead,
  removeNotification,
  setNotifications,
  setUnreadCount,
} from '@/store/slices/notificationsSlice';
import { incrementPendingModeration } from '@/store/slices/sidebarSlice';
import { selectAuthToken, selectIsAuthenticated } from '@/store/slices/authSlice';
import { useWebSocket, type WebSocketMessage } from './useWebSocket';

const LAST_SEEN_KEY = 'admin_notifications_last_seen';

function buildWsUrl(token: string): string {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const host = import.meta.env.VITE_WS_HOST ?? window.location.host;
  return `${protocol}//${host}/ws/notifications?token=${encodeURIComponent(token)}`;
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
  const token = useAppSelector(selectAuthToken);
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const sendRef = useRef<(msg: WebSocketMessage) => void>(() => {});

  const wsUrl = useMemo(
    () => (token ? buildWsUrl(token) : ''),
    [token],
  );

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
    url: wsUrl,
    enabled: enabled && isAuthenticated && !!token,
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
