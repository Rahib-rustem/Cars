import type { TranslationKey } from '@cars/shared/i18n';
import type { Car } from '@cars/types';
import { toAzn } from './customsFormat';

export interface OrderPriceInfo {
  /** By-order listing — the only kind that carries any of this. */
  byOrder: boolean;
  /** Dealer ticked "customs duty is included in the price". */
  customsIncluded: boolean;
  /** Dealer ticked "shipping (cargo) cost is included in the price". */
  transportIncluded: boolean;
  /** Server-computed customs estimate (AZN) — computed for every by-order listing. */
  customsAzn: number | null;
  /** By-order, but the government calculator hasn't answered yet. */
  customsPending: boolean;
  /**
   * Customs NOT included: price + customs, AZN — what the buyer really pays (before shipping).
   * Null when customs is included (then the price already is the total) or a part is unknown.
   */
  totalWithCustomsAzn: number | null;
}

type InfoFields = Pick<
  Car,
  'availableByOrder' | 'price' | 'priceCurrency' | 'customsIncluded' | 'transportIncluded' | 'customsDutyEstimate'
>;

/** What a by-order listing's price includes, and the customs figures behind the info icon. */
export function orderPriceInfo(car: InfoFields): OrderPriceInfo {
  const byOrder = Boolean(car.availableByOrder);
  const customsIncluded = byOrder && car.customsIncluded === true;
  const customsAzn = byOrder ? (car.customsDutyEstimate ?? null) : null;
  const priceAzn = toAzn(car.price, car.priceCurrency ?? 'AZN');
  return {
    byOrder,
    customsIncluded,
    transportIncluded: byOrder && car.transportIncluded === true,
    customsAzn,
    customsPending: byOrder && customsAzn == null,
    totalWithCustomsAzn: byOrder && !customsIncluded && priceAzn != null && customsAzn != null ? priceAzn + customsAzn : null,
  };
}

/** "Qiymətə … daxildir" for the line under the price; null when nothing is included. */
export function includedPhraseKey(customs: boolean, transport: boolean): TranslationKey | null {
  if (customs && transport) return 'customs.price.included.both';
  if (customs) return 'customs.price.included.customs';
  if (transport) return 'customs.price.included.transport';
  return null;
}

/** Short card variant ("Gömrük daxildir"); null when nothing is included — the card shows nothing. */
export function includedCardKey(customs: boolean, transport: boolean): TranslationKey | null {
  if (customs && transport) return 'customs.card.included.both';
  if (customs) return 'customs.card.included.customs';
  if (transport) return 'customs.card.included.transport';
  return null;
}
