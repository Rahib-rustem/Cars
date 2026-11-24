'use client';

import { useRouter } from 'next/navigation';
import type { Notification } from '@cars/types';
import { Button, Skeleton } from '@/design-system';
import { safeInternalPath } from '@cars/shared/security';
import { useI18n } from '@/shared/contexts/I18nContext';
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
  const router = useRouter();
  const { t } = useI18n();

  const handleClick = (notification: Notification) => {
    if (!notification.read) onMarkAsRead(notification.id);
    if (notification.link) {
      onClose();
      const raw = notification.link.startsWith('/') ? notification.link : `/${notification.link}`;
      router.push(safeInternalPath(raw, '/'));
    }
  };

  return (
    <div
      className="absolute inset-x-3 top-full z-50 mt-1 flex max-h-[min(28rem,calc(100vh-6rem))] flex-col sm:inset-x-auto sm:right-0 sm:mt-2 sm:w-96 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl"
      role="dialog"
      aria-label={t('nav.notifications')}
    >
      <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
        <h3 className="font-semibold text-gray-900">{t('nav.notifications')}</h3>
        {unreadCount > 0 && (
          <Button variant="ghost" size="sm" onClick={onMarkAllAsRead}>
            {t('notifications.markAllRead')}
          </Button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        {loading ? (
          <div className="space-y-3 px-4 py-4" aria-busy="true">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="flex gap-3">
                <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <Skeleton className="h-3.5 w-[80%]" />
                  <Skeleton className="h-3 w-[55%]" />
                </div>
              </div>
            ))}
          </div>
        ) : notifications.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-gray-500">{t('notifications.empty')}</p>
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
