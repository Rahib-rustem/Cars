import type { Car, PriceCurrency } from '@cars/types';
import { toAzn } from './customsFormat';

/**
 * "Qiymət nədən ibarətdir" for a by-order listing (2026-11-03), as the source shows it: a by-order
 * price is always a delivered-to-Baku price, and the dealer's one checkbox says whether customs is
 * in it too.
 *
 * - customs included: the price is the total. With a delivered price ("Bakı təhvili") the block
 *   shows it and customs = price − delivered price; without one there is no block at all.
 * - customs not included: the price IS the delivered price; the block adds the server's customs
 *   estimate and the estimated total (or says the estimate is still being calculated).
 */
export type OrderPriceBreakdown =
  | { kind: 'none' }
  | {
      kind: 'included';
      delivery: { amount: number; currency: PriceCurrency; azn: number };
      customsAzn: number;
    }
  | {
      kind: 'notIncluded';
      delivery: { amount: number; currency: PriceCurrency; azn: number };
      /** Null while the government calculator has not answered yet. */
      customsAzn: number | null;
      totalAzn: number | null;
    };

type BreakdownFields = Pick<
  Car,
  | 'availableByOrder'
  | 'price'
  | 'priceCurrency'
  | 'customsIncluded'
  | 'bakuDeliveryPrice'
  | 'bakuDeliveryPriceCurrency'
  | 'customsDutyEstimate'
>;

export function orderPriceBreakdown(car: BreakdownFields): OrderPriceBreakdown {
  if (!car.availableByOrder) return { kind: 'none' };
  const priceCurrency = car.priceCurrency ?? 'AZN';
  const priceAzn = toAzn(car.price, priceCurrency);
  if (priceAzn == null) return { kind: 'none' };

  if (car.customsIncluded === true) {
    const currency = car.bakuDeliveryPriceCurrency ?? 'USD';
    const deliveryAzn = toAzn(car.bakuDeliveryPrice, currency);
    if (deliveryAzn == null || car.bakuDeliveryPrice == null) return { kind: 'none' };
    return {
      kind: 'included',
      delivery: { amount: car.bakuDeliveryPrice, currency, azn: deliveryAzn },
      // Never negative — the server refuses a delivered price above the price.
      customsAzn: Math.max(0, priceAzn - deliveryAzn),
    };
  }

  const customsAzn = car.customsDutyEstimate ?? null;
  return {
    kind: 'notIncluded',
    delivery: { amount: car.price, currency: priceCurrency, azn: priceAzn },
    customsAzn,
    totalAzn: customsAzn == null ? null : priceAzn + customsAzn,
  };
}

/**
 * The by-order headline when customs is NOT in the price: ≈ price + customs estimate in AZN (as on
 * the source, the big price is the total). Null otherwise — and while the estimate is pending, so
 * the headline stays the delivered price until the total is known.
 */
export function orderTotalAzn(car: BreakdownFields): number | null {
  const b = orderPriceBreakdown(car);
  return b.kind === 'notIncluded' ? b.totalAzn : null;
}
