'use client';

import type { Car } from '@cars/types';
import { Badge } from '@cars/ui';
import {
  ListingFeatureBadges,
  ListingCardFeatureIcons,
  listingBadgeLabelResolver,
} from '@cars/ui/listing-badges';
import { PRICE_BADGE_CONFIG } from '@cars/shared';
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

/** Turbo-style badges on listing card photos — Salon/Sifarişlə as text, others as icons + tooltip. */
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

interface PriceBadgeProps {
  badge: Car['priceBadge'];
  estimatedFairPrice?: number | null;
  showPrice?: boolean;
}

const BADGE_VARIANT = {
  GREAT_DEAL: 'green',
  GOOD_PRICE: 'green',
  FAIR: 'blue',
  HIGH_PRICE: 'orange',
  OVERPRICED: 'red',
  INSUFFICIENT_DATA: 'gray',
} as const;

/** AI price intelligence badge */
export function PriceBadge({ badge, estimatedFairPrice, showPrice }: PriceBadgeProps) {
  if (!badge || badge === 'INSUFFICIENT_DATA') return null;
  const config = PRICE_BADGE_CONFIG[badge];
  return (
    <div className="flex flex-col gap-0.5">
      <Badge variant={BADGE_VARIANT[badge]}>{config.label}</Badge>
      {showPrice && estimatedFairPrice && (
        <p className="text-xs text-gray-500">
          Bazar: {new Intl.NumberFormat('az-AZ', { style: 'currency', currency: 'AZN', maximumFractionDigits: 0 }).format(estimatedFairPrice)}
        </p>
      )}
    </div>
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
