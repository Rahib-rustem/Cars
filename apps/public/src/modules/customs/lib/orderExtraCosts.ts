import type { Car } from '@cars/types';
import { toAzn } from './customsFormat';

export interface OrderExtraCosts {
  /** The dealer answered "add customs and shipping costs to the price?" with yes (by-order only). */
  shown: boolean;
  /** Server-computed customs estimate (AZN); null if not shown or not computed yet. */
  customsAzn: number | null;
  /** Shown, but the government calculator hasn't answered yet. */
  customsPending: boolean;
  /** Shipping (cargo) cost is already in the price — the dealer's switch. */
  transportIncluded: boolean;
  /** Price + customs, AZN; null when either is unknown (no misleading partial sum). */
  totalAzn: number | null;
}

type CostFields = Pick<
  Car,
  'availableByOrder' | 'price' | 'priceCurrency' | 'customsShown' | 'customsDutyEstimate' | 'transportIncluded'
>;

/** What a by-order listing adds on top of its price, for the detail page and the card. */
export function orderExtraCosts(car: CostFields): OrderExtraCosts {
  const shown = Boolean(car.availableByOrder) && car.customsShown === true;
  const customsAzn = shown ? (car.customsDutyEstimate ?? null) : null;
  const priceAzn = toAzn(car.price, car.priceCurrency ?? 'AZN');
  return {
    shown,
    customsAzn,
    customsPending: shown && customsAzn == null,
    transportIncluded: shown && car.transportIncluded === true,
    totalAzn: shown && priceAzn != null && customsAzn != null ? priceAzn + customsAzn : null,
  };
}
