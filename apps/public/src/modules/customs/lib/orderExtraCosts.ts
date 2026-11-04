import type { Car, PriceCurrency } from '@cars/types';
import { toAzn } from './customsFormat';

/**
 * "Qiymət nədən ibarətdir" for a by-order listing (2026-11-04, as on the source): the price is always
 * the delivered-to-Baku price ("Bakı təhvili") and the system computes customs — no dealer choice.
 * Buyers see the delivered price, customs, and ≈ price + customs as the headline.
 */
export type OrderPriceBreakdown =
  | { kind: 'none' }
  | {
      kind: 'order';
      delivery: { amount: number; currency: PriceCurrency; azn: number };
      /** Null while the government calculator has not answered yet. */
      customsAzn: number | null;
      totalAzn: number | null;
    };

type BreakdownFields = Pick<Car, 'availableByOrder' | 'price' | 'priceCurrency' | 'customsDutyEstimate'>;

export function orderPriceBreakdown(car: BreakdownFields): OrderPriceBreakdown {
  if (!car.availableByOrder) return { kind: 'none' };
  const priceCurrency = car.priceCurrency ?? 'AZN';
  const priceAzn = toAzn(car.price, priceCurrency);
  if (priceAzn == null) return { kind: 'none' };
  const customsAzn = car.customsDutyEstimate ?? null;
  return {
    kind: 'order',
    delivery: { amount: car.price, currency: priceCurrency, azn: priceAzn },
    customsAzn,
    totalAzn: customsAzn == null ? null : priceAzn + customsAzn,
  };
}

/**
 * The by-order headline: ≈ price + customs in AZN (as on the source, the big price is the total).
 * Null for in-stock listings and while customs is still being calculated — the headline then stays
 * the price itself.
 */
export function orderTotalAzn(car: BreakdownFields): number | null {
  const b = orderPriceBreakdown(car);
  return b.kind === 'order' ? b.totalAzn : null;
}
