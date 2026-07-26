import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Notification } from '@cars/types';
import { safeInternalPath } from '@cars/shared/security';
import { Button } from '@cars/ui/components';
import { EmptyState } from '@cars/ui/components';
import { t } from '@/shared/utils/t';
import { NotificationItem } from './NotificationItem';

interface Props {
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export function NotificationDropdown({
  notifications,
  unreadCount,
  loading,
  onMarkAsRead,
  onMarkAllAsRead,
  onDelete,
  onClose,
}: Props) {
  const navigate = useNavigate();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [onClose]);

  const handleClick = (notification: Notification) => {
    if (!notification.read) onMarkAsRead(notification.id);
    if (notification.link) {
      onClose();
      const raw = notification.link.startsWith('/') ? notification.link : `/${notification.link}`;
      navigate(safeInternalPath(raw, '/'));
    }
  };

  return (
    <div
      ref={panelRef}
      className="absolute right-0 top-full z-50 mt-2 flex w-96 max-h-[28rem] flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl"
      role="dialog"
      aria-label={t('admin.topbar.notifications')}
    >
      <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
        <h3 className="font-semibold text-gray-900">{t('admin.topbar.notifications')}</h3>
        {unreadCount > 0 && (
          <Button variant="ghost" size="sm" onClick={onMarkAllAsRead}>
            {t('admin.notifications.markAllRead')}
          </Button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <p className="px-4 py-8 text-center text-sm text-gray-500">{t('common.loading')}</p>
        ) : notifications.length === 0 ? (
          <EmptyState
            icon="🔔"
            title={t('admin.notifications.empty')}
          />
        ) : (
          notifications.map((n) => (
            <NotificationItem
              key={n.id}
              notification={n}
              onClick={handleClick}
              onDelete={onDelete}
            />
          ))
        )}
      </div>
    </div>
  );
}
