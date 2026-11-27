'use client';

import type { CustomsDutyLineItem } from '@cars/types';
import type { TranslationKey } from '@cars/shared/i18n';
import { customsLineLabel, formatAzn } from '@cars/shared/customs';
import { cn } from '../../cn';

export interface CustomsDutyBreakdownListProps {
  /** The app's translate function — this package has no i18n context of its own. */
  t: (key: TranslationKey) => string;
  lineItems: CustomsDutyLineItem[];
  total: number;
  /** Shown above the lines when known (calculator responses carry it; stored listing snapshots don't). */
  customsValue?: number | null;
  /** `dark` for the hover bubble on the listing page, `light` inside cards. */
  tone?: 'dark' | 'light';
  /** Lines worth 0 AZN (e.g. import duty for most private cars) add noise in a small bubble. */
  hideZeroLines?: boolean;
  className?: string;
}

/**
 * The government calculator's line-by-line breakdown, in its own order, plus the total. Moved from
 * apps/public/src/modules/customs/components (2026-11-25) so the listing form package can show it;
 * markup unchanged, `t` is now a prop.
 *
 * @param props - Line items and total from `/customs/preview` or `/customs/calculate`, plus `t`.
 * @returns A `<dl>` with one row per line, then the total.
 *
 * @example
 * <CustomsDutyBreakdownList t={t} lineItems={estimate.lineItems} total={estimate.total} hideZeroLines />
 */
export function CustomsDutyBreakdownList({
  t,
  lineItems,
  total,
  customsValue,
  tone = 'light',
  hideZeroLines = false,
  className,
}: CustomsDutyBreakdownListProps) {
  const lines = hideZeroLines ? lineItems.filter((l) => l.value !== 0) : lineItems;
  const dark = tone === 'dark';

  return (
    <dl className={cn('space-y-1 text-xs tabular-nums', className)}>
      {customsValue != null ? (
        <div
          className={cn(
            'mb-1.5 flex justify-between gap-3 border-b pb-1.5',
            dark ? 'border-white/15 text-white/70' : 'border-gray-100 text-gray-500',
          )}
        >
          <dt>{t('customs.breakdown.customsValue')}</dt>
          <dd className="shrink-0">{formatAzn(customsValue)}</dd>
        </div>
      ) : null}
      {lines.map((line) => (
        <div key={line.code} className="flex justify-between gap-3">
          <dt className={dark ? 'text-white/80' : 'text-gray-600'}>{customsLineLabel(line, t)}</dt>
          <dd className={cn('shrink-0', dark ? 'text-white' : 'text-gray-900')}>{formatAzn(line.value)}</dd>
        </div>
      ))}
      <div
        className={cn(
          'mt-1.5 flex justify-between gap-3 border-t pt-1.5 font-semibold',
          dark ? 'border-white/15 text-white' : 'border-gray-200 text-gray-900',
        )}
      >
        <dt>{t('customs.breakdown.total')}</dt>
        <dd className="shrink-0">{formatAzn(total)}</dd>
      </div>
    </dl>
  );
}
