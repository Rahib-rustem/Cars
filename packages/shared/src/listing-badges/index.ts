export type ListingBadgeVariant = 'blue' | 'green' | 'orange' | 'red' | 'gray' | 'primary';

/** Boolean flags stored on car listings (CreateCarRequest + Car entity). */
export type ListingBadgeKey =
  | 'isOfficial'
  | 'hasShowroom'
  | 'vinVerified'
  | 'availableByOrder'
  | 'barterPossible'
  | 'creditAvailable';

export const LISTING_BADGE_KEYS: ListingBadgeKey[] = [
  'isOfficial',
  'hasShowroom',
  'vinVerified',
  'availableByOrder',
  'barterPossible',
  'creditAvailable',
];

export interface ListingBadgeValues {
  isOfficial?: boolean;
  hasShowroom?: boolean;
  vinVerified?: boolean;
  availableByOrder?: boolean;
  barterPossible?: boolean;
  creditAvailable?: boolean;
  creditRate?: number | null;
  dealerVerified?: boolean | null;
}

/** i18n keys for badge labels (badge.official, etc.) */
export const LISTING_BADGE_LABEL_KEYS: Record<ListingBadgeKey, string> = {
  isOfficial: 'badge.official',
  hasShowroom: 'badge.showroom',
  vinVerified: 'badge.vin',
  availableByOrder: 'badge.order',
  barterPossible: 'badge.barter',
  creditAvailable: 'badge.credit',
};

export const LISTING_BADGE_VARIANTS: Record<ListingBadgeKey, ListingBadgeVariant> = {
  isOfficial: 'green',
  hasShowroom: 'blue',
  vinVerified: 'gray',
  availableByOrder: 'primary',
  barterPossible: 'blue',
  creditAvailable: 'orange',
};

export function activeListingBadgeKeys(car: ListingBadgeValues): ListingBadgeKey[] {
  return LISTING_BADGE_KEYS.filter((key) => {
    if (key === 'hasShowroom' && car.hasShowroom && car.dealerVerified === false) {
      return false;
    }
    return Boolean(car[key]);
  });
}
