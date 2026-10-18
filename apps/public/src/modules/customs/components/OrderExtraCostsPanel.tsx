'use client';

import type { Car } from '@cars/types';
import { formatShortDate } from '@cars/shared';
import { TruckIcon } from '@cars/ui/icons';
import { InfoTooltip } from '@cars/ui/components';
import { cn } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { formatAzn } from '../lib/customsFormat';
import { orderExtraCosts } from '../lib/orderExtraCosts';
import { CustomsDutyBreakdownList } from './CustomsDutyBreakdownList';

type PanelCar = Pick<
  Car,
  | 'availableByOrder'
  | 'price'
  | 'priceCurrency'
  | 'customsShown'
  | 'customsOrigin'
  | 'customsDutyEstimate'
  | 'customsDutyBreakdown'
  | 'customsDutyCalculatedAt'
  | 'transportIncluded'
>;

interface Props {
  car: PanelCar;
  className?: string;
}

/**
 * By-order listing whose dealer turned on "add customs and shipping costs to the price?": the
 * customs estimate ON TOP of the price, the total, and whether shipping (cargo) is in the price.
 * Buyers usually don't know what an imported car's price leaves out. The (i) icon opens the
 * government calculator's full breakdown.
 */
export function OrderExtraCostsPanel({ car, className }: Props) {
  const { t } = useI18n();
  const costs = orderExtraCosts(car);

  const breakdownTooltip = (amount: number) => (
    <InfoTooltip
      label={t('customs.breakdown.show')}
      portal
      bubbleClassName="w-80 max-w-[calc(100vw-2rem)]"
      text={
        <span className="block space-y-2">
          <span className="block font-semibold text-white">{t('customs.breakdown.title')}</span>
          {car.customsDutyBreakdown && car.customsDutyBreakdown.length > 0 ? (
            <CustomsDutyBreakdownList lineItems={car.customsDutyBreakdown} total={amount} tone="dark" hideZeroLines />
          ) : null}
          <span data-testid="customs-origin-note" className="block text-[11px] leading-snug text-white/80">
            {t(car.customsOrigin === 'FREE_TRADE' ? 'customs.extra.origin.FREE_TRADE' : 'customs.extra.origin.OTHER')}
          </span>
          <span className="block text-[11px] leading-snug text-white/60">
            {t('customs.estimate.disclaimer')}
            {car.customsDutyCalculatedAt
              ? ` ${t('customs.estimate.calculatedAt', { date: formatShortDate(car.customsDutyCalculatedAt) })}.`
              : null}
          </span>
        </span>
      }
    />
  );

  // In-stock, or the dealer left the costs switch off: the price stands alone.
  if (!costs.shown) return null;

  return (
    <div
      data-testid="order-costs"
      data-transport-included={costs.transportIncluded}
      className={cn('space-y-2 rounded-xl bg-amber-50/60 px-3 py-2.5 text-sm ring-1 ring-inset ring-amber-100', className)}
    >
      <p className="text-xs font-semibold uppercase tracking-wide text-amber-900">{t('customs.extra.title')}</p>

      <dl className="space-y-1.5">
        <div className="flex items-center justify-between gap-3">
          <dt className="flex items-center gap-1 text-gray-700">
            {t('customs.estimate.extraLabel')}
            {costs.customsAzn != null ? breakdownTooltip(costs.customsAzn) : null}
          </dt>
          <dd data-testid="order-costs-customs" className="shrink-0 font-semibold tabular-nums text-gray-900">
            {costs.customsAzn != null ? `≈ ${formatAzn(costs.customsAzn)}` : t('customs.extra.pending')}
          </dd>
        </div>

      </dl>

      {costs.totalAzn != null ? (
        <div className="border-t border-amber-200/70 pt-2">
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-semibold text-gray-900">{t('customs.extra.total.customs')}</span>
            <span data-testid="order-costs-total" className="shrink-0 text-base font-bold tabular-nums text-gray-900">
              ≈ {formatAzn(costs.totalAzn)}
            </span>
          </div>
        </div>
      ) : null}

      <p
        data-testid="order-costs-transport"
        className={cn(
          'flex items-center gap-1.5 text-xs font-medium',
          costs.transportIncluded ? 'text-emerald-700' : 'text-gray-600',
        )}
      >
        <TruckIcon size={14} className="shrink-0" />
        {costs.transportIncluded ? t('customs.extra.transportIncluded') : t('customs.extra.transportNotIncluded')}
      </p>
    </div>
  );
}
