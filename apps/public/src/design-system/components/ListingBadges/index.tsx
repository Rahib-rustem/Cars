/**
 * ListingBadges — renders the overlay badges on car listing cards and detail pages.
 * App-specific: only the public app needs these.
 */
import type { Car } from '@cars/types';
import { Badge } from '@cars/ui';
import { PRICE_BADGE_CONFIG } from '@cars/shared';

interface ListingBadgesProps {
  car: Pick<Car, 'isOfficial' | 'hasShowroom' | 'vinVerified' | 'availableByOrder' | 'dealerVerified'>;
  className?: string;
}

/** Overlay badges shown on top of card images */
export function ListingImageBadges({ car, className }: ListingBadgesProps) {
  return (
    <div className={`flex flex-wrap gap-1 ${className ?? ''}`}>
      {car.dealerVerified && car.hasShowroom && (
        <span className="rounded-full bg-blue-600 px-2 py-0.5 text-xs font-medium text-white">Salon</span>
      )}
      {car.isOfficial && (
        <span className="rounded-full bg-green-600 px-2 py-0.5 text-xs font-medium text-white">Rəsmi</span>
      )}
      {car.vinVerified && (
        <span className="rounded-full bg-gray-800 px-2 py-0.5 text-xs font-medium text-white">VİN</span>
      )}
      {car.availableByOrder && (
        <span className="rounded-full bg-purple-600 px-2 py-0.5 text-xs font-medium text-white">Sifarişlə</span>
      )}
    </div>
  );
}

interface PriceBadgeProps {
  badge: Car['priceBadge'];
  estimatedFairPrice?: number | null;
  showPrice?: boolean;
}

const BADGE_VARIANT = {
  GREAT_DEAL: 'green',  GOOD_PRICE: 'green',
  FAIR: 'blue',         HIGH_PRICE: 'orange',
  OVERPRICED: 'red',    INSUFFICIENT_DATA: 'gray',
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
  car: Pick<Car, 'isOfficial' | 'hasShowroom' | 'vinVerified' | 'availableByOrder' | 'barterPossible' | 'creditAvailable' | 'creditRate' | 'dealerVerified'>;
}

/** Inline badges shown on car detail page header */
export function ListingDetailBadges({ car }: DetailBadgesProps) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {car.isOfficial && <Badge variant="green">Rəsmi</Badge>}
      {car.hasShowroom && car.dealerVerified && <Badge variant="blue">Salon</Badge>}
      {car.vinVerified && <Badge variant="gray">VİN</Badge>}
      {car.availableByOrder && <Badge variant="primary">Sifarişlə</Badge>}
      {car.barterPossible && <Badge variant="blue">Barter mümkündür</Badge>}
      {car.creditAvailable && car.creditRate && (
        <Badge variant="orange">Kreditdədir · {car.creditRate}%</Badge>
      )}
    </div>
  );
}
