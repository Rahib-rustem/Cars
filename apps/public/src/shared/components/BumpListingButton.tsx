'use client';

import { useEffect, useState } from 'react';
import { Button, cn } from '@/design-system';
import { ArrowUpIcon } from '@cars/ui/icons';
import { useToast } from '@cars/ui/overlays';
import { getApiErrorMessage } from '@cars/shared/errors';
import { getListingBumpEligibility, formatDateTime } from '@cars/shared';
import { useI18n } from '@/shared/contexts/I18nContext';
import { apiClient } from '@/shared/libs/api';

interface BumpListingButtonProps {
  carId: number;
  createdAt: string;
  bumpedAt: string | null;
  onBumped?: (bumpedAt: string) => void;
  /** `card`: full explainer card (listing detail page's own sidebar).
   * `inline`: compact button + one-line status (dashboard listing row). */
  variant?: 'card' | 'inline';
  className?: string;
}

/** Free, owner-only "push to top" — once per rolling 24h since creation or the last bump
 * (enforced server-side; see CarService#bumpListing). Pale + explains when it'll unlock;
 * solid + clickable once eligible. */
export function BumpListingButton({
  carId,
  createdAt,
  bumpedAt,
  onBumped,
  variant = 'card',
  className,
}: BumpListingButtonProps) {
  const { t, locale } = useI18n();
  const localeTag = locale === 'en' ? 'en-GB' : locale === 'ru' ? 'ru-RU' : 'az-AZ';
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  // Re-derive every minute so a listing that becomes eligible while the page is
  // open flips from pale to active without needing a refresh.
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  const { eligible, nextEligibleAt } = getListingBumpEligibility({ createdAt, bumpedAt }, now);
  const availableAtLabel = t('car.bump.availableAt', {
    time: formatDateTime(nextEligibleAt.toISOString(), localeTag),
  });

  async function handleClick() {
    if (busy || !eligible) return;
    setBusy(true);
    try {
      const res = await apiClient.post<{ bumpedAt: string }>(`/cars/${carId}/bump`);
      toast.success(t('car.bump.success'));
      onBumped?.(res.data.bumpedAt);
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    } finally {
      setBusy(false);
    }
  }

  if (variant === 'inline') {
    return (
      <div className={cn('flex items-center gap-2', className)}>
        <Button
          type="button"
          size="sm"
          variant={eligible ? 'primary' : 'secondary'}
          disabled={!eligible || busy}
          onClick={handleClick}
          leftIcon={<ArrowUpIcon size={14} />}
        >
          {t('car.bump.action')}
        </Button>
        {!eligible && <span className="text-xs text-gray-400">{availableAtLabel}</span>}
      </div>
    );
  }

  return (
    <div className={cn('rounded-xl border border-gray-100 bg-white p-4 shadow-card', className)}>
      <div className="flex items-center gap-2">
        <ArrowUpIcon size={16} className={eligible ? 'text-primary-600' : 'text-gray-300'} />
        <p className="text-sm font-semibold text-gray-900">{t('car.bump.title')}</p>
      </div>
      <p className="mt-1 text-xs text-gray-500">{t('car.bump.hint')}</p>
      <Button
        type="button"
        size="sm"
        variant={eligible ? 'primary' : 'secondary'}
        disabled={!eligible || busy}
        onClick={handleClick}
        className="mt-3 w-full"
      >
        {eligible ? t('car.bump.action') : availableAtLabel}
      </Button>
    </div>
  );
}
