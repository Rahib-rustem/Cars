'use client';

import type { Car } from '@cars/types';
import {
  ListingFeatureBadges,
  ListingCardFeatureIcons,
  listingBadgeLabelResolver,
} from '@cars/ui/listing-badges';
import { useI18n } from '@/shared/contexts/I18nContext';

interface ListingBadgesProps {
  car: Pick<
    Car,
    | 'isOfficial'
    | 'hasShowroom'
    | 'vinVerified'
    | 'availableByOrder'
    | 'barterPossible'
    | 'creditAvailable'
    | 'creditRate'
    | 'dealerVerified'
    | 'forParts'
  >;
  display?: 'all' | 'icons' | 'text';
  className?: string;
}

/** Badges on listing card photos — status text and feature icons can be positioned independently. */
export function ListingImageBadges({ car, display, className }: ListingBadgesProps) {
  const { t } = useI18n();
  return (
    <ListingCardFeatureIcons
      car={car}
      getLabel={listingBadgeLabelResolver(t)}
      requireVerifiedDealerForShowroom
      display={display}
      className={className}
    />
  );
}

interface DetailBadgesProps {
  car: Pick<
    Car,
    | 'isOfficial'
    | 'hasShowroom'
    | 'vinVerified'
    | 'availableByOrder'
    | 'barterPossible'
    | 'creditAvailable'
    | 'creditRate'
    | 'dealerVerified'
    | 'forParts'
  >;
}

/** Inline badges shown on car detail page header — forParts renders separately, in the
 *  sidebar next to price/contact (see CarDetailView), not mixed in with feature badges. */
export function ListingDetailBadges({ car }: DetailBadgesProps) {
  const { t } = useI18n();
  return (
    <ListingFeatureBadges
      car={{ ...car, barterPossible: false, creditAvailable: false, creditRate: null, forParts: false }}
      getLabel={listingBadgeLabelResolver(t)}
      requireVerifiedDealerForShowroom
    />
  );
}
