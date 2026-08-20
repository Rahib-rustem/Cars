import Link from 'next/link';
import { BuildingIcon, LocationIcon, VerifiedBadgeIcon } from '@cars/ui/icons';
import { ListingImage } from '@/shared/components/ListingImage';
import type { getServerT } from '@/shared/i18n/getServerT';

interface SalonInfoCardDealer {
  slug: string;
  companyName: string;
  logoUrl?: string | null;
  address?: string | null;
  city?: string | null;
}

interface Props {
  dealer: SalonInfoCardDealer;
  t: Awaited<ReturnType<typeof getServerT>>;
}

/** Verified-salon identity card on the listing detail page — logo, name, address, linked to
 * the salon's own public page. Deliberately its own card (not a plain "Salon" badge word)
 * so a buyer immediately sees which real business they'd be dealing with. */
export function SalonInfoCard({ dealer, t }: Props) {
  const location = [dealer.address, dealer.city].filter(Boolean).join(', ');

  return (
    <Link
      href={`/avtosalonlar/${dealer.slug}`}
      className="flex items-center gap-3 rounded-xl border border-gray-100 bg-white p-4 shadow-card transition-colors hover:border-primary-200 hover:bg-primary-50/30"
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
          <span className="inline-flex shrink-0 text-primary-600" title={t('dealer.verified')}>
            <VerifiedBadgeIcon size={16} />
          </span>
        </div>
        {location && (
          <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-gray-500">
            <LocationIcon size={12} className="shrink-0" />
            {location}
          </p>
        )}
      </div>

      {/* text-primary-700 not -600: see docs/SEO_TODO.md's color-contrast note. */}
      <span className="shrink-0 text-xs font-medium text-primary-700">
        {t('car.dealer.viewSalon')}
      </span>
    </Link>
  );
}
