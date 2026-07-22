'use client';

import { Modal } from '@cars/ui/overlays';
import { Button, cn } from '@/design-system';
import { ClockIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import type { Car } from '@cars/types';

interface Props {
  result: Car | null;
  onClose: () => void;
  /** Create vs edit — wording only; both leave the listing pending review. */
  mode?: 'create' | 'edit';
}

/**
 * Shown right after create/edit submit. Form validation already passed and the
 * listing is pending — AI approve/reject arrives later via notifications.
 */
export function ListingResultModal({ result, onClose, mode = 'create' }: Props) {
  const { t } = useI18n();
  if (!result) return null;

  const title = `${result.year} ${result.make} ${result.model}`;
  const heading =
    mode === 'edit' ? t('listing.result.updatedTitle') : t('listing.result.pendingTitle');
  const body =
    mode === 'edit'
      ? t('listing.result.updatedBody', { title })
      : t('listing.result.pendingBody', { title });

  return (
    <Modal open onClose={onClose} ariaLabel={heading} className="max-w-md">
      <div className="flex flex-col items-center px-2 pb-2 pt-4 text-center">
        <span
          className={cn(
            'flex h-14 w-14 items-center justify-center rounded-full bg-blue-100 text-blue-600',
          )}
        >
          <ClockIcon size={28} />
        </span>
        <h2 className="mt-4 text-lg font-bold text-gray-900">{heading}</h2>
        <p className="mt-2 text-sm leading-relaxed text-gray-600">{body}</p>
        <Button type="button" onClick={onClose} className="mt-6 w-full">
          {t('listing.result.ok')}
        </Button>
      </div>
    </Modal>
  );
}
