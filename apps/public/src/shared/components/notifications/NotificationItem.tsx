'use client';

import { Button, cn } from '@/design-system';
import type { Notification, NotificationType } from '@cars/types';
import { CheckIcon, XIcon, InfoIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { formatRelativeTime } from '@/shared/utils/formatRelativeTime';
import { localizeModerationReason } from '@cars/shared/i18n/moderationReason';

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
  const rejectionReason =
    notification.category === 'CAR_REJECTED' && typeof notification.metadata?.reason === 'string'
      ? localizeModerationReason(notification.metadata.reason, t)
      : null;
  const title = rejectionReason ? t('notifications.carRejected.title') : notification.title;
  const message = rejectionReason
    ? t('notifications.carRejected.message', { reason: rejectionReason })
    : notification.message;

  return (
    <div
      className={cn(
        'group flex items-start border-b border-gray-50 transition-colors hover:bg-gray-50',
        !notification.read && 'bg-primary-50/40',
      )}
    >
      <Button
        type="button"
        variant="ghost"
        size="auto"
        onClick={() => onClick(notification)}
        className="min-w-0 flex-1 justify-start gap-3 rounded-none px-4 py-3 text-left hover:bg-transparent"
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
            {title}
          </p>
          <p className="mt-0.5 line-clamp-3 text-xs font-normal text-gray-500">{message}</p>
          <p className="mt-1 text-xs font-normal text-gray-400">
            {formatRelativeTime(notification.createdAt, t)}
          </p>
        </div>
      </Button>

      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={() => onDelete(notification.id)}
        className="mr-2 mt-2 h-7 w-7 shrink-0 text-gray-300 opacity-0 hover:bg-transparent hover:text-gray-500 group-hover:opacity-100"
        aria-label={t('common.close')}
      >
        <XIcon size={14} />
      </Button>
    </div>
  );
}
