'use client';

import type { ReactNode } from 'react';
import type { Car, PriceCurrency } from '@cars/types';
import { formatGroupedDigits, formatShortDate } from '@cars/shared';
import { InfoTooltip } from '@cars/ui/components';
import { cn } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { orderPriceBreakdown } from '../lib/orderExtraCosts';
import { CustomsDutyBreakdownList } from './CustomsDutyBreakdownList';

type InfoCar = Pick<
  Car,
  | 'availableByOrder'
  | 'price'
  | 'priceCurrency'
  | 'customsIncluded'
  | 'bakuDeliveryPrice'
  | 'bakuDeliveryPriceCurrency'
  | 'customsOrigin'
  | 'customsDutyEstimate'
  | 'customsDutyBreakdown'
  | 'customsDutyCalculatedAt'
>;

const SYMBOL: Record<PriceCurrency, string> = { AZN: '₼', USD: '$', EUR: '€' };

/** "28 200 ₼" — whole manat, as the source shows these figures. */
function azn(value: number): string {
  return `${formatGroupedDigits(Math.round(value))} ₼`;
}

function money(amount: number, currency: PriceCurrency): string {
  return `${formatGroupedDigits(Math.round(amount))} ${SYMBOL[currency]}`;
}

function Row({ label, children, testId, strong }: { label: ReactNode; children: ReactNode; testId: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className={cn('text-gray-700', strong && 'font-semibold text-gray-900')}>{label}</dt>
      <dd data-testid={testId} className={cn('shrink-0 text-right tabular-nums text-gray-900', strong && 'font-bold')}>
        {children}
      </dd>
    </div>
  );
}

/**
 * "Qiymət nədən ibarətdir" under a by-order listing's price (2026-11-03, as the source shows it):
 * delivered-to-Baku price and customs, plus — when customs is not in the price — the estimated
 * total. Nothing for a customs-included listing without a delivered price; the one-line note
 * under it says what the price includes either way.
 */
export function OrderPriceBreakdownBlock({ car, className }: { car: InfoCar; className?: string }) {
  const { t } = useI18n();
  if (!car.availableByOrder) return null;
  const b = orderPriceBreakdown(car);
  const note = car.customsIncluded === true ? t('order.price.noteIncluded') : t('order.price.noteNotIncluded');

  if (b.kind === 'none') {
    return (
      <p data-testid="order-price-note" className={cn('text-xs leading-snug text-gray-600', className)}>
        {note}
      </p>
    );
  }

  const delivery =
    b.delivery.currency === 'AZN' ? (
      azn(b.delivery.azn)
    ) : (
      <>
        <span className="block">{money(b.delivery.amount, b.delivery.currency)}</span>
        <span className="block text-xs text-gray-500">≈ {azn(b.delivery.azn)}</span>
      </>
    );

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
        {b.kind === 'included' ? (
          <Row label={t('order.price.customs')} testId="order-price-customs">
            ≈ {azn(b.customsAzn)}
          </Row>
        ) : b.customsAzn == null ? (
          <p data-testid="order-price-customs-pending" className="text-xs text-gray-500">
            {t('order.price.customsPending')}
          </p>
        ) : (
          <>
            <Row
              testId="order-price-customs"
              label={
                <span className="inline-flex items-center gap-1">
                  {t('order.price.customsEstimated')}
                  <InfoTooltip
                    label={t('customs.price.howCalculated')}
                    portal
                    bubbleClassName="w-80 max-w-[calc(100vw-2rem)]"
                    text={
                      <span className="block space-y-2">
                        <span className="block font-semibold text-white">{t('customs.breakdown.title')}</span>
                        {car.customsDutyBreakdown?.length ? (
                          <CustomsDutyBreakdownList
                            lineItems={car.customsDutyBreakdown}
                            total={b.customsAzn}
                            tone="dark"
                            hideZeroLines
                          />
                        ) : null}
                        <span className="block text-[11px] leading-snug text-white/80">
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
                </span>
              }
            >
              ≈ {azn(b.customsAzn)}
            </Row>
            <div className="border-t border-amber-200 pt-1.5">
              <Row label={t('order.price.total')} testId="order-price-total" strong>
                ≈ {azn(b.totalAzn!)}
              </Row>
            </div>
          </>
        )}
      </dl>
      <p data-testid="order-price-note" className="mt-2 text-xs leading-snug text-gray-600">
        {note}
      </p>
    </div>
  );
}
