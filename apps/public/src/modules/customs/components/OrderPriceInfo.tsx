'use client';

import type { ReactNode } from 'react';
import type { Car, PriceCurrency } from '@cars/types';
import { formatGroupedDigits } from '@cars/shared';
import { cn } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { orderPriceBreakdown } from '../lib/orderExtraCosts';

type InfoCar = Pick<Car, 'availableByOrder' | 'price' | 'priceCurrency' | 'customsDutyEstimate'>;

const SYMBOL: Record<PriceCurrency, string> = { AZN: '₼', USD: '$', EUR: '€' };

/** "28 200 ₼" — whole manat, as the source shows these figures. */
function azn(value: number): string {
  return `${formatGroupedDigits(Math.round(value))} ₼`;
}

function money(amount: number, currency: PriceCurrency): string {
  return `${formatGroupedDigits(Math.round(amount))} ${SYMBOL[currency]}`;
}

function Row({ label, children, testId }: { label: ReactNode; children: ReactNode; testId: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-gray-700">{label}</dt>
      <dd data-testid={testId} className="shrink-0 text-right tabular-nums text-gray-900">
        {children}
      </dd>
    </div>
  );
}

/**
 * "Qiymət nədən ibarətdir" under a by-order listing's price, as on the source (2026-11-04): the
 * delivered-to-Baku price (the listing price) and the system-computed customs. The headline above is
 * ≈ price + customs, so the block repeats neither a total nor a "what's included" sentence.
 */
export function OrderPriceBreakdownBlock({ car, className }: { car: InfoCar; className?: string }) {
  const { t } = useI18n();
  if (!car.availableByOrder) return null;
  const b = orderPriceBreakdown(car);
  if (b.kind === 'none') return null;

  // One line, as on the source: "27 000 $ ≈ 45 900 ₼".
  const delivery =
    b.delivery.currency === 'AZN'
      ? azn(b.delivery.azn)
      : `${money(b.delivery.amount, b.delivery.currency)} ≈ ${azn(b.delivery.azn)}`;

  return (
    <div
      data-testid="order-price-breakdown"
      className={cn('rounded-xl border border-amber-300 bg-amber-50/70 px-3.5 py-3 text-sm', className)}
    >
      <p className="mb-2 font-semibold text-gray-900">{t('order.price.title')}</p>
      <dl className="space-y-1.5">
        <Row label={t('order.price.delivery')} testId="order-price-delivery">
          {delivery}
        </Row>
        {b.customsAzn == null ? (
          <p data-testid="order-price-customs-pending" className="text-xs text-gray-500">
            {t('order.price.customsPending')}
          </p>
        ) : (
          <Row label={t('order.price.customs')} testId="order-price-customs">
            ≈ {azn(b.customsAzn)}
          </Row>
        )}
      </dl>
    </div>
  );
}
