import Link from 'next/link';
import { BuildingIcon, ClockIcon, LocationIcon, VerifiedBadgeIcon } from '@cars/ui/icons';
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
}

/** Dealer identity on listing detail. Official is per listing make (grant),
 *  independent of whether the dealer has a physical salon. Legacy importer
 *  rows stay compact (no hours / about) because they never filled a salon profile. */
export function SalonInfoCard({ dealer, official, t }: Props) {
  const location = [dealer.address, dealer.city].filter(Boolean).join(', ');
  const isImporter = dealer.businessType === 'IMPORTER';
  const showOfficial = official;
  const tagline = dealer.tagline?.trim() || '';
  const description = dealer.description?.trim() || '';
  const hours = dealer.workingHours?.trim() || '';
  const listingCount = dealer.activeListingCount ?? 0;
  const showProfileExtras = !isImporter;
  const showAbout = showProfileExtras && (tagline || description);

  return (
    <Link
      href={`/avtosalonlar/${dealer.slug}`}
      className="flex items-start gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-card transition-colors hover:border-primary-200 hover:bg-primary-50/30"
    >
      <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gray-100 bg-gray-50">
        {dealer.logoUrl ? (
          <ListingImage
            src={dealer.logoUrl}
            alt={dealer.companyName}
            fill
            className="object-contain p-1"
            sizes="48px"
          />
        ) : (
          <BuildingIcon size={22} className="text-gray-300" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="truncate font-semibold text-gray-900">{dealer.companyName}</p>
          {showOfficial ? (
            <span
              className="inline-flex shrink-0 text-primary-600"
              title={t('car.dealer.officialDistributor')}
              aria-label={t('car.dealer.officialDistributor')}
            >
              <VerifiedBadgeIcon size={16} />
            </span>
          ) : null}
        </div>
        {showOfficial ? (
          <p className="mt-0.5 text-xs text-gray-500">{t('car.dealer.officialDistributor')}</p>
        ) : null}
        {showAbout ? (
          <div className="mt-1.5">
            {tagline ? (
              <p className="truncate text-xs font-semibold text-gray-900">{tagline}</p>
            ) : null}
            {description ? (
              <p className={`line-clamp-2 text-xs leading-snug text-gray-600 ${tagline ? 'mt-0.5' : ''}`}>
                {description}
              </p>
            ) : null}
          </div>
        ) : null}
        {showProfileExtras && hours ? (
          <p className="mt-1 flex items-center gap-1 truncate text-xs text-gray-500">
            <ClockIcon size={12} className="shrink-0" />
            {hours}
          </p>
        ) : null}
        {location ? (
          <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-gray-500">
            <LocationIcon size={12} className="shrink-0" />
            {location}
          </p>
        ) : null}
        {showProfileExtras && listingCount > 0 ? (
          <p className="mt-1 text-xs text-gray-500">
            {t('dealer.active.listings', { count: String(listingCount) })}
          </p>
        ) : null}
      </div>

      {/* text-primary-700 not -600: see docs/SEO_TODO.md's color-contrast note. */}
      <span className="shrink-0 self-center text-xs font-medium text-primary-700">
        {t('car.dealer.viewSalon')}
      </span>
    </Link>
  );
}
