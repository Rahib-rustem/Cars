'use client';

import type { ListingMarketPrice } from '@cars/types';
import { formatPrice } from '@cars/shared';
import { useI18n } from '@/shared/contexts/I18nContext';

const TONE: Record<NonNullable<ListingMarketPrice['position']>, string> = {
  BELOW: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  MARKET: 'bg-sky-50 text-sky-700 ring-sky-200',
  ABOVE: 'bg-amber-50 text-amber-800 ring-amber-200',
};

/**
 * Dealer-only market position of a live listing: a chip plus the median it was measured against,
 * written out (not a hover-only tooltip, so it reads on touch too). Nothing at all when there are
 * too few similar listings — the backend never guesses.
 */
export function MarketPriceBadge({ carId, marketPrice }: { carId: number; marketPrice?: ListingMarketPrice }) {
  const { t } = useI18n();
  const T = t as (key: string, params?: Record<string, string>) => string;
  if (!marketPrice?.available || !marketPrice.position || marketPrice.median == null) return null;
  const median = formatPrice(marketPrice.median, marketPrice.currency ?? 'AZN');
  return (
    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500" data-testid={`market-price-${carId}`}>
      <span className={`rounded-full px-2 py-0.5 font-medium ring-1 ring-inset ${TONE[marketPrice.position]}`}>
        {T(`dash.marketPrice.${marketPrice.position}`)}
      </span>
      <span>
        {T('dash.marketPrice.median', { count: String(marketPrice.comparableCount ?? 0), price: median })}
      </span>
    </p>
  );
}
