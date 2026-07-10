'use client';

import { Button } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';

interface Props {
  canConfirm?: boolean;
  onConfirm?: () => void;
  onSkip?: () => void;
  skipLabel?: string;
}

/** Optional continue + skip. Omit onConfirm to hide the Davam et button (auto-advance flows). */
export function ConfirmFieldActions({
  canConfirm = true,
  onConfirm,
  onSkip,
  skipLabel,
}: Props) {
  const { t } = useI18n();

  if (!onConfirm && !onSkip) return null;

  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      {onConfirm && (
        <Button type="button" size="sm" disabled={!canConfirm} onClick={onConfirm}>
          {t('action.continue')}
        </Button>
      )}
      {onSkip && (
        <button
          type="button"
          onClick={onSkip}
          className="text-sm font-medium text-gray-500 underline-offset-2 hover:text-primary-600 hover:underline"
        >
          {skipLabel ?? t('listing.body.skip')}
        </button>
      )}
    </div>
  );
}
