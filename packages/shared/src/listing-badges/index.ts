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

/** Temporary: “Sifarişlə” badge/picker off until importer program re-opens. */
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
  'availableByOrder',
  'barterPossible',
  'creditAvailable',
];

/** Salon badge — only for admin-verified dealers, and never with “Sifarişlə”.
 *  order listings show “Sifarişlə” instead of “Salon” (mutually exclusive labels).
 *  Credit/barter remain allowed with order — Avtoline order-listing rule.
 */
export function isSalonBadgeActive(car: ListingBadgeValues): boolean {
  if (!LISTING_BADGES_SALON_AND_OFFICIAL_ENABLED) return false;
  if (car.availableByOrder) return false;
  return car.dealerVerified === true;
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
    if (key === 'isOfficial' || key === 'hasShowroom') {
      if (!LISTING_BADGES_SALON_AND_OFFICIAL_ENABLED) return false;
    }
    if (key === 'availableByOrder' && !LISTING_BADGES_ORDER_ENABLED) return false;
    if (key === 'hasShowroom') return isSalonBadgeActive(car);
    return Boolean(car[key]);
  });
}
