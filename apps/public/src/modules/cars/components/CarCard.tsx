'use client';

import Link from 'next/link';
import type { Car } from '@cars/types';
import { CarIcon } from '@cars/ui/icons';
import {
  formatPrice,
  formatMileage,
  FUEL_TYPE_LABELS,
  TRANSMISSION_LABELS,
} from '@cars/shared';
import { ListingImageBadges, PriceBadge } from '@/design-system';
import { ListingImage } from '@/shared/components/ListingImage';
import { FavoriteButton } from '@/modules/favorites/components/FavoriteButton';
import { useI18n } from '@/shared/contexts/I18nContext';

interface CarCardProps {
  car: Car;
  onFavoriteChange?: (favorited: boolean) => void;
}

export function CarCard({ car, onFavoriteChange }: CarCardProps) {
  const { t } = useI18n();
  const href = car.slug ? `/cars/${car.slug}` : `/cars/${car.id}`;
  const title = `${car.make} ${car.model}`;
  const dealerName = car.dealerName?.trim() || null;
  const location = car.location?.trim() || null;

  // turbo.az style: one compact specs line
  const specs = [
    String(car.year),
    formatMileage(car.mileage),
    FUEL_TYPE_LABELS[car.fuelType],
    TRANSMISSION_LABELS[car.transmission],
  ]
    .filter(Boolean)
    .join(', ');

  const footer = [location, dealerName].filter(Boolean).join(' · ');

  return (
    <Link
      href={href}
      className="flex h-full flex-col overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm"
    >
      <div className="relative aspect-[3/2] shrink-0 overflow-hidden bg-gray-100">
        {car.primaryImageUrl ? (
          <ListingImage
            src={car.primaryImageUrl}
            alt={`${title} ${car.year}`}
            fill
            loading="lazy"
            className="object-cover"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-gray-300">
            <CarIcon size={40} strokeWidth={1} />
          </div>
        )}

        <div className="absolute left-2 top-2 z-[1]">
          <ListingImageBadges car={car} />
        </div>

        <div className="absolute right-2 top-2 z-10">
          <FavoriteButton carId={car.id} size="sm" onChanged={onFavoriteChange} />
        </div>

        {car.vinVerified && (
          <span
            title={t('badge.vin')}
            aria-label={t('badge.vin')}
            className="absolute bottom-2 left-2 z-[1] rounded bg-black/55 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white"
          >
            VIN
          </span>
        )}

        {car.priceBadge && car.priceBadge !== 'INSUFFICIENT_DATA' && (
          <div className="absolute bottom-2 right-2 z-[1] origin-bottom-right scale-90">
            <PriceBadge badge={car.priceBadge} />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col px-2.5 py-2">
        <p className="truncate text-base font-bold tabular-nums leading-tight text-gray-900">
          {formatPrice(car.price)}
        </p>

        <h3
          className="mt-0.5 truncate text-sm font-semibold leading-snug text-gray-900"
          title={title}
        >
          {title}
        </h3>

        <p className="mt-1 truncate text-xs leading-snug text-gray-500" title={specs}>
          {specs}
        </p>

        <p
          className="mt-1.5 truncate text-[11px] leading-snug text-gray-400"
          title={footer || undefined}
        >
          {footer || '\u00a0'}
        </p>
      </div>
    </Link>
  );
}
