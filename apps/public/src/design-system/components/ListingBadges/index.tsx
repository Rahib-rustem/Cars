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
  >;
  className?: string;
}

/** Badges on listing card photos — Salon/Sifarişlə as text, others as icons + tooltip. */
export function ListingImageBadges({ car, className }: ListingBadgesProps) {
  const { t } = useI18n();
  return (
    <ListingCardFeatureIcons
      car={car}
      getLabel={listingBadgeLabelResolver(t)}
      requireVerifiedDealerForShowroom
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
  >;
}

/** Inline badges shown on car detail page header */
export function ListingDetailBadges({ car }: DetailBadgesProps) {
  const { t } = useI18n();
  return (
    <ListingFeatureBadges
      car={car}
      getLabel={listingBadgeLabelResolver(t)}
      requireVerifiedDealerForShowroom
    />
  );
}
