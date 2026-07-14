'use client';

import Link from 'next/link';
import type { Car } from '@cars/types';
import { Badge } from '@/design-system';
import { CarIcon } from '@cars/ui/icons';
import { formatPrice, formatMileage, FUEL_TYPE_LABELS } from '@cars/shared';
import { ListingImageBadges, PriceBadge } from '@/design-system';
import { ListingImage } from '@/shared/components/ListingImage';
import { FavoriteButton } from '@/modules/favorites/components/FavoriteButton';

interface CarCardProps {
  car: Car;
  onFavoriteChange?: (favorited: boolean) => void;
}

export function CarCard({ car, onFavoriteChange }: CarCardProps) {
  const href = car.slug ? `/cars/${car.slug}` : `/cars/${car.id}`;

  return (
    <Link
      href={href}
      className="group block rounded-xl border border-gray-100 bg-white shadow-card hover:shadow-card-hover transition-shadow duration-200"
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-t-xl bg-gray-100">
        {car.primaryImageUrl ? (
          <ListingImage
            src={car.primaryImageUrl}
            alt={`${car.make} ${car.model} ${car.year}`}
            fill
            loading="lazy"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-gray-300">
            <CarIcon size={64} strokeWidth={1} />
          </div>
        )}

        <div className="absolute left-2 top-2">
          <ListingImageBadges car={car} />
        </div>

        <div className="absolute right-2 top-2 z-10">
          <FavoriteButton carId={car.id} size="sm" onChanged={onFavoriteChange} />
        </div>

        {car.priceBadge && car.priceBadge !== 'INSUFFICIENT_DATA' && (
          <div className="absolute bottom-2 right-2">
            <PriceBadge badge={car.priceBadge} />
          </div>
        )}
      </div>

      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-semibold text-gray-900 group-hover:text-primary-600 transition-colors">
              {car.make} {car.model}
            </h3>
            <p className="text-sm text-gray-500">{car.year}</p>
          </div>
          <div className="text-right">
            <p className="text-lg font-bold text-gray-900">{formatPrice(car.price)}</p>
            {car.creditAvailable && car.creditRate && (
              <p className="text-xs text-gray-500">Kredit: {car.creditRate}%</p>
            )}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-2 text-xs text-gray-500">
          <span>{formatMileage(car.mileage)}</span>
          <span>·</span>
          <span>{FUEL_TYPE_LABELS[car.fuelType]}</span>
          {car.location && <><span>·</span><span>{car.location}</span></>}
        </div>

        {car.barterPossible && (
          <div className="mt-3">
            <Badge variant="blue" className="text-xs">Barter</Badge>
          </div>
        )}

        <div className="mt-3 flex items-center justify-between border-t border-gray-50 pt-3">
          <span className="truncate text-xs text-gray-500">{car.dealerName}</span>
          <span className="shrink-0 text-xs text-gray-400">{car.viewCount} baxış</span>
        </div>
      </div>
    </Link>
  );
}
