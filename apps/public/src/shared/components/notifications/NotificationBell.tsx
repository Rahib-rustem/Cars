'use client';

import { useRef, useState } from 'react';
import { Button, cn } from '@/design-system';
import { BellIcon } from '@cars/ui/icons';
import { useDismissOnOutside } from '@cars/ui/hooks/useDismissOnOutside';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useNotifications } from '@/shared/contexts/NotificationsContext';
import { NotificationDropdown } from './NotificationDropdown';

export function NotificationBell() {
  const { t } = useI18n();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  useDismissOnOutside(open, rootRef, () => setOpen(false));
  const {
    items,
    unreadCount,
    loading,
    isConnected,
    isConnecting,
    loadList,
    markAsRead,
    markAllAsRead,
    removeLocal,
  } = useNotifications();

  const handleToggle = () => {
    const next = !open;
    setOpen(next);
    if (next) void loadList();
  };

  const badgeLabel = unreadCount > 99 ? '99+' : String(unreadCount);

  return (
    // sm+ anchors the panel under the bell; below sm the bell sits left of the avatar, so a
    // bell-anchored panel ran off the screen's left edge (mobile audit 2026-11-23) — there it
    // anchors to the header row (Navbar's `relative` row) and spans the screen instead.
    <div ref={rootRef} className="sm:relative">
      <Button
        variant="ghost"
        size="icon"
        onClick={handleToggle}
        aria-label={t('nav.notifications')}
        aria-expanded={open}
        className="relative h-9 w-9 rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200"
      >
        <BellIcon size={18} />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
            {badgeLabel}
          </span>
        )}
        <span
          className={cn(
            'absolute bottom-0.5 right-0.5 h-2 w-2 rounded-full ring-2 ring-white',
            isConnected
              ? 'bg-green-500'
              : isConnecting
                ? 'animate-pulse bg-blue-400'
                : 'bg-gray-300',
          )}
          title={isConnected ? t('notifications.ws.connected') : t('notifications.ws.offline')}
        />
      </Button>

      {open && (
        <NotificationDropdown
          notifications={items}
          unreadCount={unreadCount}
          loading={loading}
          onMarkAsRead={(id) => {
            void markAsRead(id);
          }}
          onMarkAllAsRead={() => {
            void markAllAsRead();
          }}
          onDelete={removeLocal}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}
