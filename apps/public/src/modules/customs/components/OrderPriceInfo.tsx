'use client';

import type { Car } from '@cars/types';
import { formatShortDate } from '@cars/shared';
import { InfoPopover, InfoTooltip } from '@cars/ui/components';
import { cn } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { formatAzn } from '../lib/customsFormat';
import { includedPhraseKey, orderPriceInfo } from '../lib/orderExtraCosts';
import { CustomsDutyBreakdownList } from './CustomsDutyBreakdownList';

type InfoCar = Pick<
  Car,
  | 'availableByOrder'
  | 'price'
  | 'priceCurrency'
  | 'customsIncluded'
  | 'transportIncluded'
  | 'customsOrigin'
  | 'customsDutyEstimate'
  | 'customsDutyBreakdown'
  | 'customsDutyCalculatedAt'
>;

/** "Qiymətə … daxildir" under the price of a by-order listing; nothing when nothing is included. */
export function OrderIncludedNote({ car, className }: { car: InfoCar; className?: string }) {
  const { t } = useI18n();
  const info = orderPriceInfo(car);
  const key = info.byOrder ? includedPhraseKey(info.customsIncluded, info.transportIncluded) : null;
  if (!key) return null;
  return (
    <p data-testid="order-included-note" className={cn('text-sm font-medium text-emerald-700', className)}>
      {t(key)}
    </p>
  );
}

/**
 * The info icon next to a by-order listing's price. Its panel says what the price includes, the
 * customs duty (included amount, or extra amount + estimated total), and — one more hover away —
 * how the State Customs Committee calculates it, line by line.
 */
export function OrderPriceInfoButton({ car, className }: { car: InfoCar; className?: string }) {
  const { t } = useI18n();
  const info = orderPriceInfo(car);
  if (!info.byOrder) return null;

  const headingKey = includedPhraseKey(info.customsIncluded, info.transportIncluded) ?? 'customs.price.notIncluded';
  const breakdown = car.customsDutyBreakdown ?? [];

  return (
    <InfoPopover label={t('customs.price.info')} className={className}>
      <div data-testid="order-price-info" className="space-y-2.5">
        <p className="font-semibold text-gray-900">{t(headingKey)}</p>
        {info.customsIncluded && !info.transportIncluded ? (
          <p className="text-xs text-gray-500">{t('customs.price.transportNotIncluded')}</p>
        ) : null}

        {info.customsPending ? (
          <p className="text-xs text-gray-500">{t('customs.price.pending')}</p>
        ) : (
          <dl className="space-y-1.5 border-t border-gray-100 pt-2.5">
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-gray-600">
                {info.customsIncluded ? t('customs.price.customsIncludedAmount') : t('customs.price.customsExtra')}
              </dt>
              <dd data-testid="order-price-info-customs" className="shrink-0 font-semibold tabular-nums text-gray-900">
                ≈ {formatAzn(info.customsAzn!)}
              </dd>
            </div>
            {info.totalWithCustomsAzn != null ? (
              <div className="flex items-baseline justify-between gap-3">
                <dt className="font-semibold text-gray-900">{t('customs.price.totalWithCustoms')}</dt>
                <dd data-testid="order-price-info-total" className="shrink-0 text-base font-bold tabular-nums text-gray-900">
                  ≈ {formatAzn(info.totalWithCustomsAzn)}
                </dd>
              </div>
            ) : null}
          </dl>
        )}

        {!info.customsPending ? (
          <p className="flex items-center gap-1 text-xs text-gray-600">
            {t('customs.price.howCalculated')}
            <InfoTooltip
              label={t('customs.price.howCalculated')}
              portal
              bubbleClassName="w-80 max-w-[calc(100vw-2rem)]"
              text={
                <span className="block space-y-2">
                  <span className="block font-semibold text-white">{t('customs.breakdown.title')}</span>
                  {breakdown.length > 0 ? (
                    <CustomsDutyBreakdownList lineItems={breakdown} total={info.customsAzn!} tone="dark" hideZeroLines />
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
          </p>
        ) : null}
      </div>
    </InfoPopover>
  );
}
