'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { Car } from '@cars/types';
import { CarIcon, CustomsIcon, TruckIcon, VideoIcon } from '@cars/ui/icons';
import { InfoTooltip } from '@cars/ui/components';
import {
  buildListingCardPriceRow,
  formatMileage,
  formatListingCardTime,
  formatListingTitle,
  formatShortDate,
  fuelTypeKey,
  transmissionTypeKey,
  carListingSlug,
} from '@cars/shared';
import { PUBLIC_ORDER_LISTINGS_ENABLED } from '@cars/shared/product';
import { ListingImageBadges } from '@/design-system';
import { formatAzn } from '@/modules/customs/lib/customsFormat';
import { orderExtraCosts } from '@/modules/customs/lib/orderExtraCosts';
import { ListingImage } from '@/shared/components/ListingImage';
import { FavoriteButton } from '@/modules/favorites/components/FavoriteButton';
import { useI18n } from '@/shared/contexts/I18nContext';
import { localizeHref } from '@/shared/i18n/localizeHref';
import { CarCardHoverVideo } from './CarCardHoverVideo';
import { ListingCardPriceRow } from './ListingCardPriceRow';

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
        localeTag
      )
    : null;
  const place = car.availableByOrder ? t('badge.order') : location;
  // By-order prices aren't comparable at a glance unless buyers know what comes on top of them —
  // an icon per extra cost the dealer shows, explained (with the amount) on hover/tap.
  const extraCosts = orderExtraCosts(car);
  const priceRow = buildListingCardPriceRow({
    price: car.price,
    priceCurrency: car.priceCurrency,
    availableByOrder: car.availableByOrder,
    orderListingsEnabled: PUBLIC_ORDER_LISTINGS_ENABLED,
    approxAzn: (formatted) => t('car.price.approxAzn', { price: formatted }),
    onRequestLabel: t('car.price.onRequest'),
  });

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
      {/* Stretched link: an invisible full-card overlay is the actual click target, instead
          of wrapping the photo+content in one <a> — that would put FavoriteButton's <button>
          inside an anchor (invalid nested interactive elements). The photo and content divs
          below are themselves position:relative (for their own absolutely-positioned badges
          / the favorite button), so they're positioned elements too — a z-index:auto (or
          explicit 0) here ties with them and loses to whichever is later in the DOM, which
          silently blocked every click on the card. z-[1], an explicit level above the
          z-index:auto default, is what actually makes this the click target across the
          whole card (title, specs, photo — an anchor's native cursor:pointer comes with
          it) while staying below FavoriteButton's z-10, which is what lets it escape. */}
      <Link
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={title}
        className="absolute inset-0 z-[1]"
      />

      <div className="relative aspect-[4/3] shrink-0 bg-gray-100">
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-t-lg">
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

        <div className="pointer-events-none absolute left-2 top-2 z-[1]">
          <ListingImageBadges car={car} display="icons" />
        </div>

        <div className="pointer-events-none absolute bottom-2 right-2 z-[1]">
          <ListingImageBadges car={car} display="text" className="flex-col items-end gap-1" />
        </div>

        {videoUrl ? (
          <div className="pointer-events-none absolute bottom-2 left-2 z-[1]">
            <span className="inline-flex items-center gap-1 rounded-md bg-black/55 px-1.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-[2px]">
              <VideoIcon size={11} />
              {t('listing.card.video')}
            </span>
          </div>
        ) : null}
      </div>

      <div className="relative flex flex-1 flex-col px-2.5 py-2">
        {/* Below the photo, in the card's white area — not overlaid on the image (see the
            stretched-link comment above for why this can sit here without being nested
            inside the anchor). FavoriteButton's default-variant box now hugs its icon
            tightly (2px padding), so right-2/top-1.5 (box position) lands the icon itself
            flush with the price row's own px-2.5/py-2 edges. z-10 keeps it above the
            stretched link (z-0) and independently clickable. */}
        <FavoriteButton
          carId={car.id}
          size="sm"
          biggerOnDesktop
          onChanged={onFavoriteChange}
          className="absolute right-2 top-1.5 z-10"
        />

        <div className="flex w-fit max-w-full items-center gap-1 self-start pr-8">
          <ListingCardPriceRow
            foreignAmount={priceRow?.foreignAmount}
            foreignCurrency={priceRow?.foreignCurrency}
            foreignIsApprox={priceRow?.foreignIsApprox}
            primaryLabel={priceRow?.primaryLabel ?? t('car.price.onRequest')}
          />
          {/* z-10: above the stretched card link so hover/tap reaches the icon. Portal: the
              card's overflow-hidden would clip an in-place bubble. */}
          {extraCosts.customsAzn != null ? (
            <InfoTooltip
              text={t('customs.card.customsHint', { amount: formatAzn(extraCosts.customsAzn) })}
              icon={<CustomsIcon size={14} />}
              triggerClassName="text-amber-700 hover:text-amber-800"
              side="top"
              portal
              bubbleClassName="w-44"
              className="relative z-10 shrink-0"
            />
          ) : null}
          {extraCosts.transportIncluded ? (
            <InfoTooltip
              text={t('customs.card.transportHint')}
              icon={<TruckIcon size={14} />}
              triggerClassName="text-emerald-700 hover:text-emerald-800"
              side="top"
              portal
              bubbleClassName="w-44"
              className="relative z-10 shrink-0"
            />
          ) : null}
        </div>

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
    </article>
  );
}
