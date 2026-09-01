'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { Car } from '@cars/types';
import { CarIcon, VideoIcon } from '@cars/ui/icons';
import {
  convertForeignToAzn,
  formatListingCardAzn,
  formatListingCardDigits,
  isForeignPrice,
  formatMileage,
  formatListingCardTime,
  formatListingTitle,
  formatShortDate,
  fuelTypeKey,
  transmissionTypeKey,
  carListingSlug,
} from '@cars/shared';
import { ListingImageBadges } from '@/design-system';
import { ListingImage } from '@/shared/components/ListingImage';
import { FavoriteButton } from '@/modules/favorites/components/FavoriteButton';
import { useI18n } from '@/shared/contexts/I18nContext';
import { localizeHref } from '@/shared/i18n/localizeHref';
import { CarCardHoverVideo } from './CarCardHoverVideo';

interface CarCardProps {
  car: Car;
  onFavoriteChange?: (favorited: boolean) => void;
  /** First-row LCP candidates — eager load + high fetch priority. */
  priority?: boolean;
}

function listingVideoUrl(car: Car): string | null {
  const fromMedia = car.media?.find((m) => m.mediaType === 'VIDEO')?.url;
  return fromMedia?.trim() || null;
}

function listingImageUrl(car: Car): string | null {
  if (car.primaryImageUrl?.trim()) return car.primaryImageUrl;
  const image = car.media?.find((m) => m.mediaType === 'IMAGE')?.url;
  return image?.trim() || null;
}

export function CarCard({ car, onFavoriteChange, priority = false }: CarCardProps) {
  const { t, locale } = useI18n();
  const href = localizeHref(locale, `/elanlar/${carListingSlug(car)}`);
  const title = formatListingTitle(car, {
    yearSuffix: t('car.yearSuffix'),
    km: t('listing.unit.km'),
  });
  const location = car.location?.trim() || null;
  const videoUrl = listingVideoUrl(car);
  const imageUrl = listingImageUrl(car);
  const [hoverPreview, setHoverPreview] = useState(false);

  const specs = [
    String(car.year),
    formatMileage(car.mileage, locale, car.mileageUnit ?? 'km'),
    t(fuelTypeKey(car.fuelType)),
    t(transmissionTypeKey(car.transmission)),
  ]
    .filter(Boolean)
    .join(', ');

  const localeTag = locale === 'en' ? 'en-GB' : locale === 'ru' ? 'ru-RU' : 'az-AZ';
  const when = car.createdAt
    ? formatListingCardTime(
        car.createdAt,
        {
          todayAt: (time) => t('time.todayAt', { time }),
          yesterdayAt: (time) => t('time.yesterdayAt', { time }),
          fallback: (iso) => formatShortDate(iso, localeTag),
        },
        localeTag,
      )
    : null;
  const place = car.availableByOrder ? t('badge.order') : location;
  const priceCurrency = car.priceCurrency ?? 'AZN';
  const foreignPosted = isForeignPrice(priceCurrency);
  const convertedAzn = foreignPosted ? convertForeignToAzn(car.price, priceCurrency) : null;
  const isApprox = foreignPosted || car.availableByOrder;
  const mainPrice = isApprox
    ? t('car.price.approxAzn', {
        price: formatListingCardAzn(convertedAzn ?? car.price),
      })
    : `${formatListingCardDigits(car.price)} ${priceCurrency}`;
  const originalPrice = foreignPosted
    ? `${formatListingCardDigits(car.price)} ${priceCurrency}`
    : null;

  return (
    <article
      className="relative flex h-full flex-col overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm"
      onMouseEnter={() => {
        if (videoUrl && window.matchMedia('(hover: hover)').matches) {
          setHoverPreview(true);
        }
      }}
      onMouseLeave={() => setHoverPreview(false)}
    >
      {/* Favorite sits outside the link — avoids nested interactive controls */}
      <div className="absolute right-2 top-2 z-10">
        <FavoriteButton carId={car.id} size="sm" variant="overlay" onChanged={onFavoriteChange} />
      </div>

      <Link href={href} target="_blank" rel="noopener noreferrer" className="flex h-full min-h-0 flex-col">
        <div className="relative aspect-[4/3] shrink-0 bg-gray-100">
          <div className="absolute inset-0 overflow-hidden rounded-t-lg">
            {imageUrl ? (
              <ListingImage
                src={imageUrl}
                alt={`${title} ${car.year}`}
                fill
                priority={priority}
                // next/image sets loading/fetchPriority when priority is true — don't override.
                loading={priority ? undefined : 'lazy'}
                className="object-cover"
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-gray-300">
                <CarIcon size={40} strokeWidth={1} />
              </div>
            )}
            {videoUrl ? <CarCardHoverVideo src={videoUrl} active={hoverPreview} /> : null}
          </div>

          <div className="absolute left-2 top-2 z-[1]">
            <ListingImageBadges car={car} display="icons" />
          </div>

          <div className="absolute bottom-2 right-2 z-[1]">
            <ListingImageBadges car={car} display="text" className="flex-col items-end gap-1" />
          </div>

          {videoUrl ? (
            <div className="absolute bottom-2 left-2 z-[1]">
              <span className="inline-flex items-center gap-1 rounded-md bg-black/55 px-1.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-[2px]">
                <VideoIcon size={11} />
                {t('listing.card.video')}
              </span>
            </div>
          ) : null}
        </div>

        <div className="flex flex-1 flex-col px-2.5 py-2">
          <p className="truncate text-base font-bold tabular-nums leading-tight text-gray-900">
            {mainPrice}
          </p>
          {originalPrice ? (
            <p className="truncate text-xs font-medium tabular-nums leading-tight text-gray-500">
              {originalPrice}
            </p>
          ) : null}

          <h2
            className="mt-0.5 truncate text-sm font-semibold leading-snug text-gray-900"
            title={title}
          >
            {title}
          </h2>

          <p className="mt-1 truncate text-xs leading-snug text-gray-900" title={specs}>
            {specs}
          </p>

          <p className="mt-1.5 truncate text-xs leading-snug text-gray-500">
            {place ? <span>{place}</span> : null}
            {place && when ? <span aria-hidden>, </span> : null}
            {car.createdAt && when ? (
              <time dateTime={car.createdAt}>{when}</time>
            ) : !place ? (
              '\u00a0'
            ) : null}
          </p>
        </div>
      </Link>
    </article>
  );
}
