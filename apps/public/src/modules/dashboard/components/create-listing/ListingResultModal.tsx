'use client';

import { Modal } from '@cars/ui/overlays';
import { Button, cn } from '@/design-system';
import { AlertIcon, CheckCircleIcon, ClockIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import type { Car } from '@cars/types';

interface Props {
  result: Car | null;
  onClose: () => void;
}

/**
 * Shown right after create/edit submit: moderation runs synchronously on the
 * backend, so the returned status already tells whether the listing was
 * auto-published, queued for admin review, or rejected by AI.
 */
export function ListingResultModal({ result, onClose }: Props) {
  const { t } = useI18n();
  if (!result) return null;

  const title = `${result.year} ${result.make} ${result.model}`;
  const rejected = result.status === 'REJECTED';
  const active = result.status === 'ACTIVE';

  const icon = active ? (
    <CheckCircleIcon size={28} />
  ) : rejected ? (
    <AlertIcon size={28} />
  ) : (
    <ClockIcon size={28} />
  );

  const heading = active
    ? t('listing.result.activeTitle')
    : rejected
      ? t('listing.result.rejectedTitle')
      : t('listing.result.pendingTitle');

  const body = active
    ? t('listing.result.activeBody', { title })
    : rejected
      ? t('listing.result.rejectedBody', { title })
      : t('listing.result.pendingBody', { title });

  return (
    <Modal open onClose={onClose} ariaLabel={heading} className="max-w-md">
      <div className="flex flex-col items-center px-2 pb-2 pt-4 text-center">
        <span
          className={cn(
            'flex h-14 w-14 items-center justify-center rounded-full',
            active && 'bg-green-100 text-green-600',
            rejected && 'bg-red-100 text-red-600',
            !active && !rejected && 'bg-blue-100 text-blue-600',
          )}
        >
          {icon}
        </span>
        <h2 className="mt-4 text-lg font-bold text-gray-900">{heading}</h2>
        <p className="mt-2 text-sm leading-relaxed text-gray-600">{body}</p>
        {rejected && result.rejectionReason && (
          <p className="mt-3 w-full rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">
            {t('listing.result.reason', { reason: result.rejectionReason })}
          </p>
        )}
        <Button type="button" onClick={onClose} className="mt-6 w-full">
          {t('listing.result.ok')}
        </Button>
      </div>
    </Modal>
  );
}
