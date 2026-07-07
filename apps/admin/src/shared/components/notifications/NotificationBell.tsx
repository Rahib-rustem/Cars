import { useState, useCallback, useEffect } from 'react';
import { cn } from '@cars/ui';
import { Button } from '@cars/ui/components';
import { BellIcon } from '@cars/ui/icons';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  setNotifications,
  setUnreadCount,
} from '@/store/slices/notificationsSlice';
import { selectIsAuthenticated } from '@/store/slices/authSlice';
import {
  useLazyGetNotificationsQuery,
  useLazyGetUnreadNotificationCountQuery,
  useMarkNotificationReadMutation,
  useMarkAllNotificationsReadMutation,
} from '@/services/endpoints/notifications/notificationsApi';
import { useNotificationWebSocket } from '@/shared/hooks/useNotificationWebSocket';
import { t } from '@/shared/utils/t';
import { NotificationDropdown } from './NotificationDropdown';

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const notifications = useAppSelector((s) => s.notifications.items);
  const unreadCount = useAppSelector((s) => s.notifications.unreadCount);

  const [fetchNotifications, { isFetching: loadingList }] = useLazyGetNotificationsQuery();
  const [fetchUnreadCount] = useLazyGetUnreadNotificationCountQuery();
  const [markReadApi] = useMarkNotificationReadMutation();
  const [markAllReadApi] = useMarkAllNotificationsReadMutation();

  const refreshCounts = useCallback(async () => {
    try {
      const count = await fetchUnreadCount().unwrap();
      dispatch(setUnreadCount(count));
    } catch { /* offline */ }
  }, [fetchUnreadCount, dispatch]);

  const { isConnected, isConnecting, markAsRead, markAllAsRead, deleteNotification } =
    useNotificationWebSocket({ enabled: isAuthenticated });

  useEffect(() => {
    if (isAuthenticated) refreshCounts();
  }, [isAuthenticated, refreshCounts]);

  useEffect(() => {
    if (isConnected) refreshCounts();
  }, [isConnected, refreshCounts]);

  const loadList = useCallback(async () => {
    try {
      const page = await fetchNotifications({ page: 0, size: 20 }).unwrap();
      dispatch(setNotifications(page.content));
    } catch { /* keep WS state */ }
  }, [fetchNotifications, dispatch]);

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next) loadList();
  };

  const handleMarkAsRead = useCallback(async (id: string) => {
    markAsRead(id);
    try {
      await markReadApi(id).unwrap();
    } catch { /* optimistic update kept */ }
  }, [markAsRead, markReadApi]);

  const handleMarkAllAsRead = useCallback(async () => {
    markAllAsRead();
    try {
      await markAllReadApi().unwrap();
    } catch { /* optimistic */ }
    refreshCounts();
  }, [markAllAsRead, markAllReadApi, refreshCounts]);

  const badgeLabel = unreadCount > 99 ? '99+' : String(unreadCount);

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="icon"
        onClick={handleToggle}
        aria-label={t('admin.topbar.notifications')}
        aria-expanded={open}
        className="relative"
      >
        <BellIcon size={20} />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
            {badgeLabel}
          </span>
        )}
        <span
          className={cn(
            'absolute bottom-0.5 right-0.5 h-2 w-2 rounded-full ring-2 ring-white',
            isConnected ? 'bg-green-500' : isConnecting ? 'bg-blue-400 animate-pulse' : 'bg-gray-300',
          )}
          title={isConnected ? t('admin.ws.connected') : t('admin.ws.offline')}
        />
      </Button>

      {open && (
        <NotificationDropdown
          notifications={notifications}
          unreadCount={unreadCount}
          loading={loadingList}
          onMarkAsRead={handleMarkAsRead}
          onMarkAllAsRead={handleMarkAllAsRead}
          onDelete={deleteNotification}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}
