export type ListingBadgeVariant = 'blue' | 'green' | 'orange' | 'red' | 'gray' | 'primary';

import {
  PUBLIC_ORDER_LISTINGS_ENABLED,
  PUBLIC_SHOWROOM_PROGRAM_ENABLED,
} from '../product/flags';

/**
 * Temporary product flag: Salon + Official listing badges are off until the
 * showroom / business program is re-enabled.
 */
export const LISTING_BADGES_SALON_AND_OFFICIAL_ENABLED = PUBLIC_SHOWROOM_PROGRAM_ENABLED;

/** Temporary: “Sifarişlə” badge/picker off until the by-order program re-opens. */
export const LISTING_BADGES_ORDER_ENABLED = PUBLIC_ORDER_LISTINGS_ENABLED;

/** Boolean flags stored on car listings (CreateCarRequest + Car entity). */
export type ListingBadgeKey =
  | 'isOfficial'
  | 'hasShowroom'
  | 'vinVerified'
  | 'availableByOrder'
  | 'barterPossible'
  | 'creditAvailable'
  | 'forParts';

export const LISTING_BADGE_KEYS: ListingBadgeKey[] = [
  'isOfficial',
  'hasShowroom',
  'vinVerified',
  'availableByOrder',
  'barterPossible',
  'creditAvailable',
  'forParts',
];

/** Keys dealers can toggle on a listing — Salon comes from verification, not a checkbox. */
export const LISTING_BADGE_PICKER_KEYS: ListingBadgeKey[] = [
  'vinVerified',
  // Kreditlə first, Sifarişlə last (istifadəçi, 2026-10-18): Sifarişlə opens the costs block
  // right under the grid, so it sits next to it.
  'creditAvailable',
  'barterPossible',
  'availableByOrder',
];

/** Listing-card “Rəsmi” chip — official dealer + in stock.
 *  Official identity on a by-order listing lives on the dealer card, not here.
 */
export function isOfficialBadgeActive(car: ListingBadgeValues): boolean {
  if (!LISTING_BADGES_SALON_AND_OFFICIAL_ENABLED) return false;
  if (car.availableByOrder) return false;
  return Boolean(car.isOfficial);
}

/** Official dealer listed this car by order — estimated price + dealer-card identity. */
export function isOfficialByOrderListing(car: ListingBadgeValues): boolean {
  if (!LISTING_BADGES_SALON_AND_OFFICIAL_ENABLED) return false;
  return Boolean(car.isOfficial) && Boolean(car.availableByOrder);
}

/** “Sifarişlə” chip — this listing is not in stock, including official dealers. */
export function isOrderBadgeActive(car: ListingBadgeValues): boolean {
  if (!LISTING_BADGES_ORDER_ENABLED) return false;
  return Boolean(car.availableByOrder);
}

/** Salon badge — live dealer in-stock listing that is neither official nor by-order. */
export function isSalonBadgeActive(car: ListingBadgeValues): boolean {
  if (!LISTING_BADGES_SALON_AND_OFFICIAL_ENABLED) return false;
  if (car.isOfficial) return false;
  if (car.availableByOrder) return false;
  return car.hasShowroom === true;
}

export interface ListingBadgeValues {
  isOfficial?: boolean;
  hasShowroom?: boolean;
  vinVerified?: boolean;
  availableByOrder?: boolean;
  barterPossible?: boolean;
  creditAvailable?: boolean;
  creditRate?: number | null;
  dealerVerified?: boolean | null;
  forParts?: boolean;
}

/** i18n keys for badge labels (badge.official, etc.) */
export const LISTING_BADGE_LABEL_KEYS: Record<ListingBadgeKey, string> = {
  isOfficial: 'badge.official',
  hasShowroom: 'badge.showroom',
  vinVerified: 'badge.vin',
  availableByOrder: 'badge.order',
  barterPossible: 'badge.barter',
  creditAvailable: 'badge.credit',
  forParts: 'badge.accidentDamaged',
};

/** i18n keys for the hover/focus explainer panel on the two sticker badges (StarburstBadge/
 * RibbonBadge) — istifadəçi: "Sifarişlə üzərinə hover etdikdə paneldə ... yazılsın ...
 * eləcə də Salon". Only these two keys have one; every other badge key is left out on
 * purpose (they don't get the sticker/panel treatment). */
export const LISTING_BADGE_HINT_KEYS: Partial<Record<ListingBadgeKey, string>> = {
  hasShowroom: 'badge.showroom.hint',
  availableByOrder: 'badge.order.hint',
};

export const LISTING_BADGE_VARIANTS: Record<ListingBadgeKey, ListingBadgeVariant> = {
  isOfficial: 'green',
  hasShowroom: 'green',
  vinVerified: 'gray',
  availableByOrder: 'primary',
  barterPossible: 'blue',
  creditAvailable: 'orange',
  forParts: 'red',
};

export function activeListingBadgeKeys(car: ListingBadgeValues): ListingBadgeKey[] {
  return LISTING_BADGE_KEYS.filter((key) => {
    if (key === 'isOfficial') return isOfficialBadgeActive(car);
    if (key === 'hasShowroom') return isSalonBadgeActive(car);
    if (key === 'availableByOrder') return isOrderBadgeActive(car);
    return Boolean(car[key]);
  });
}
