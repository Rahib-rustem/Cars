import Link from 'next/link';
import type { ReactNode } from 'react';
import { BuildingIcon, ChevronRightIcon, ClockIcon, LocationIcon, VerifiedBadgeIcon } from '@cars/ui/icons';
import { ListingImage } from '@/shared/components/ListingImage';
import type { getServerT } from '@/shared/i18n/getServerT';

interface SalonInfoCardDealer {
  slug: string;
  companyName: string;
  logoUrl?: string | null;
  address?: string | null;
  city?: string | null;
  description?: string | null;
  tagline?: string | null;
  workingHours?: string | null;
  activeListingCount?: number | null;
  businessType?: string | null;
}

interface Props {
  dealer: SalonInfoCardDealer;
  /** Per-listing official grant (this make), not salon-verified. */
  official: boolean;
  t: Awaited<ReturnType<typeof getServerT>>;
  actions?: ReactNode;
}

/** Dealer identity on listing detail. Official is per listing make (grant),
 *  independent of whether the dealer has a physical salon. Legacy importer
 *  rows stay compact (no hours / about) because they never filled a salon profile. */
export function SalonInfoCard({ dealer, official, t, actions }: Props) {
  const location = [dealer.address, dealer.city].filter(Boolean).join(', ');
  const showOfficial = official;
  const tagline = dealer.tagline?.trim() || '';
  const description = dealer.description?.trim() || '';
  const hours = dealer.workingHours?.trim() || '';
  const listingCount = dealer.activeListingCount ?? 0;
  // Official dealers don't need a subtitle/tagline — their activity is already clear as official representative. Description is enough.
  const showTagline = !showOfficial && Boolean(tagline);

  return (
    <section className="rounded-2xl border border-gray-200/90 bg-white p-4 shadow-sm sm:p-5">
      <Link href={`/avtosalonlar/${dealer.slug}`} className="flex min-w-0 items-start gap-3.5 sm:items-center">
        <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gray-100 bg-gray-50/80 shadow-xs sm:h-16 sm:w-16">
          {dealer.logoUrl ? (
            <ListingImage
              src={dealer.logoUrl}
              alt={dealer.companyName}
              fill
              className="object-contain p-1.5"
              sizes="64px"
            />
          ) : (
            <BuildingIcon size={26} className="text-gray-300" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="truncate text-base font-bold text-gray-900 sm:text-[17px]">
              {dealer.companyName}
            </h3>

            {showOfficial ? (
              <span
                className="inline-flex shrink-0 text-primary-600"
                title={t('car.dealer.officialDistributor')}
                aria-label={t('car.dealer.officialDistributor')}
              >
                <VerifiedBadgeIcon size={18} />
              </span>
            ) : null}
          </div>

          <div className="mt-0.5 space-y-0.5">
            {showOfficial ? (
              <p className="truncate text-xs font-semibold text-primary-700 sm:text-sm">
                {t('car.dealer.officialDistributor')}
              </p>
            ) : showTagline ? (
              <p className="truncate text-xs font-semibold text-gray-800 sm:text-sm">{tagline}</p>
            ) : null}

            {description ? (
              <p className="line-clamp-3 text-xs leading-relaxed text-gray-600">
                {description}
              </p>
            ) : null}
          </div>

          <div className="mt-2 flex min-w-0 flex-col gap-1 text-xs text-gray-500">
            {location ? (
              <span className="flex min-w-0 items-center gap-1 font-medium">
                <LocationIcon size={13} className="shrink-0 text-gray-400" />
                <span className="truncate">{location}</span>
              </span>
            ) : null}

            {hours ? (
              <span className="flex min-w-0 items-center gap-1 font-medium">
                <ClockIcon size={13} className="shrink-0 text-gray-400" />
                <span className="truncate">{hours}</span>
              </span>
            ) : null}

            {listingCount > 0 ? (
              <div className="pt-0.5">
                <span className="inline-flex items-center rounded-md bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-700">
                  {t('dealer.active.listings', { count: String(listingCount) })}
                </span>
              </div>
            ) : null}
          </div>
        </div>
      </Link>

      <div className="relative mt-3">
        <div className="min-w-0">{actions}</div>
        <Link
          href={`/avtosalonlar/${dealer.slug}`}
          className="ml-auto flex w-fit shrink-0 items-center lg:absolute lg:right-0 lg:top-0"
        >
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-primary-100 bg-primary-50 px-3.5 py-2 text-xs font-bold text-primary-700">
            <span>{t('car.dealer.viewSalon')}</span>
            <ChevronRightIcon size={14} />
          </span>
        </Link>
      </div>
    </section>
  );
}
