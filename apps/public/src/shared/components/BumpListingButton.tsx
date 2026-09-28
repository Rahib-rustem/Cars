'use client';

import { useEffect, useState } from 'react';
import { Button, cn } from '@/design-system';
import { ArrowUpIcon, RefreshIcon } from '@cars/ui/icons';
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
  /** `bump`: push an ACTIVE listing to the top (default). `reactivate`: bring an EXPIRED
   * listing back — same API call server-side (CarService#bumpListing handles both), only the
   * copy/icon differ so an owner never sees "İrəli çək" on a listing that isn't live. */
  mode?: 'bump' | 'reactivate';
  className?: string;
}

/** Free, owner-only "push to top" (or, in `reactivate` mode, "bring an expired listing back") —
 * once per rolling 24h since creation or the last bump (enforced server-side; see
 * CarService#bumpListing). Pale + explains when it'll unlock; solid + clickable once eligible.
 * An expired listing's anchor date is always well past 24h, so reactivation is effectively
 * always immediately eligible. */
export function BumpListingButton({
  carId,
  createdAt,
  bumpedAt,
  onBumped,
  variant = 'card',
  mode = 'bump',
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
  const Icon = mode === 'reactivate' ? RefreshIcon : ArrowUpIcon;
  const titleKey = mode === 'reactivate' ? 'car.reactivate.action' : 'car.bump.title';
  const hintKey = mode === 'reactivate' ? 'car.reactivate.hint' : 'car.bump.hint';
  const actionKey = mode === 'reactivate' ? 'car.reactivate.action' : 'car.bump.action';
  const successKey = mode === 'reactivate' ? 'car.reactivate.success' : 'car.bump.success';

  async function handleClick() {
    if (busy || !eligible) return;
    setBusy(true);
    try {
      const res = await apiClient.post<{ bumpedAt: string }>(`/cars/${carId}/bump`);
      toast.success(t(successKey));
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
          leftIcon={<Icon size={14} />}
        >
          {t(actionKey)}
        </Button>
        {!eligible && <span className="text-xs text-gray-400">{availableAtLabel}</span>}
      </div>
    );
  }

  return (
    <div className={cn('rounded-xl border border-gray-100 bg-white p-4 shadow-card', className)}>
      <div className="flex items-center gap-2">
        <Icon size={16} className={eligible ? 'text-primary-600' : 'text-gray-300'} />
        <p className="text-sm font-semibold text-gray-900">{t(titleKey)}</p>
      </div>
      <p className="mt-1 text-xs text-gray-500">{t(hintKey)}</p>
      <Button
        type="button"
        size="sm"
        variant={eligible ? 'primary' : 'secondary'}
        disabled={!eligible || busy}
        onClick={handleClick}
        className="mt-3 w-full"
      >
        {eligible ? t(actionKey) : availableAtLabel}
      </Button>
    </div>
  );
}
