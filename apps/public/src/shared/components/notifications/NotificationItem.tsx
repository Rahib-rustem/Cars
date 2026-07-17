'use client';

import { cn } from '@/design-system';
import type { Notification, NotificationType } from '@cars/types';
import { CheckIcon, XIcon, InfoIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { formatRelativeTime } from '@/shared/utils/formatRelativeTime';

interface Props {
  notification: Notification;
  onClick: (notification: Notification) => void;
  onDelete: (id: string) => void;
}

const TYPE_STYLES: Record<NotificationType, string> = {
  SUCCESS: 'bg-green-100 text-green-700',
  ERROR: 'bg-red-100 text-red-700',
  WARNING: 'bg-amber-100 text-amber-700',
  INFO: 'bg-primary-100 text-primary-700',
};

function TypeIcon({ type }: { type: NotificationType }) {
  switch (type) {
    case 'SUCCESS':
      return <CheckIcon size={14} />;
    case 'ERROR':
      return <XIcon size={14} />;
    default:
      return <InfoIcon size={14} />;
  }
}

export function NotificationItem({ notification, onClick, onDelete }: Props) {
  const { t } = useI18n();

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onClick(notification)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onClick(notification);
      }}
      className={cn(
        'group flex cursor-pointer items-start gap-3 border-b border-gray-50 px-4 py-3 transition-colors hover:bg-gray-50',
        !notification.read && 'bg-primary-50/40',
      )}
    >
      <div
        className={cn(
          'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
          TYPE_STYLES[notification.type],
        )}
      >
        <TypeIcon type={notification.type} />
      </div>

      <div className="min-w-0 flex-1">
        <p
          className={cn(
            'text-sm',
            notification.read ? 'text-gray-700' : 'font-semibold text-gray-900',
          )}
        >
          {notification.title}
        </p>
        <p className="mt-0.5 line-clamp-2 text-xs text-gray-500">{notification.message}</p>
        <p className="mt-1 text-xs text-gray-400">
          {formatRelativeTime(notification.createdAt, t)}
        </p>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onDelete(notification.id);
        }}
        className="shrink-0 rounded p-1 text-gray-300 opacity-0 transition-opacity hover:text-gray-500 group-hover:opacity-100"
        aria-label={t('common.close')}
      >
        <XIcon size={14} />
      </button>
    </div>
  );
}
