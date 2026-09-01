import Link from 'next/link';
import type { DealerPublic } from '@cars/types';
import { Card, CardBody, Skeleton } from '@/design-system';
import { BuildingIcon, ChevronRightIcon, ClockIcon, LocationIcon, VerifiedBadgeIcon } from '@cars/ui/icons';
import { getServerT } from '@/shared/i18n/getServerT';
import { ListingImage } from '@/shared/components/ListingImage';

interface Props {
  dealer: DealerPublic;
}

export async function DealerCard({ dealer }: Props) {
  const t = await getServerT();

  const href = dealer.slug ? `/dealers/${dealer.slug}` : `/dealers/${dealer.id}`;
  const location = [dealer.address, dealer.city].filter(Boolean).join(', ');

  return (
    <Link href={href} className="block h-full">
      <Card className="h-full overflow-hidden rounded-2xl border border-gray-200/80 bg-white">
        <div className="relative h-36 bg-gradient-to-br from-slate-100 via-slate-200 to-slate-100">
          {dealer.coverPhotoUrl ? (
            <ListingImage
              src={dealer.coverPhotoUrl}
              alt=""
              fill
              className="object-cover"
              sizes="(max-width: 640px) 100vw, 25vw"
            />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
          
          <div className="absolute -bottom-7 left-4">
            <div className="relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl border-2 border-white bg-white shadow-md">
              {dealer.logoUrl ? (
                <ListingImage
                  src={dealer.logoUrl}
                  alt={dealer.companyName}
                  fill
                  className="object-contain p-1.5"
                  sizes="64px"
                />
              ) : (
                <BuildingIcon size={28} className="text-gray-300" />
              )}
            </div>
          </div>
        </div>

        <CardBody className="flex flex-col gap-3 px-5 pb-5 pt-10">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2 className="truncate text-base font-bold text-gray-900 sm:text-lg">
                {dealer.companyName}
              </h2>
              {dealer.officialRepresentative ? (
                <span
                  className="inline-flex shrink-0 text-primary-600"
                  title={t('car.dealer.officialDistributor')}
                  aria-label={t('car.dealer.officialDistributor')}
                >
                  <VerifiedBadgeIcon size={18} />
                </span>
              ) : null}
            </div>
            {dealer.officialRepresentative ? (
              <p className="mt-0.5 truncate text-xs font-semibold text-primary-700 sm:text-sm">
                {t('car.dealer.officialDistributor')}
              </p>
            ) : dealer.tagline?.trim() ? (
              <p className="mt-0.5 truncate text-xs font-semibold text-gray-700">{dealer.tagline.trim()}</p>
            ) : null}
            {location && (
              <p className="mt-1 flex items-center gap-1 truncate text-xs font-medium text-gray-500">
                <LocationIcon size={13} className="shrink-0 text-gray-400" />
                <span>{location}</span>
              </p>
            )}
            {dealer.workingHours?.trim() ? (
              <p className="mt-0.5 flex items-center gap-1 truncate text-xs font-medium text-gray-500">
                <ClockIcon size={13} className="shrink-0 text-gray-400" />
                <span>{dealer.workingHours.trim()}</span>
              </p>
            ) : null}
          </div>

          {dealer.description && (
            <p className="line-clamp-3 text-xs leading-relaxed text-gray-600">{dealer.description}</p>
          )}

          <div className="mt-auto flex items-center justify-between border-t border-gray-100 pt-3.5 text-xs">
            <span className="inline-flex items-center rounded-md bg-gray-100 px-2 py-0.5 font-semibold text-gray-700">
              {t('dealer.active.listings', { count: String(dealer.activeListingCount) })}
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-primary-700">
              <span>{t('car.dealer.viewSalon')}</span>
              <ChevronRightIcon size={13} />
            </span>
          </div>
        </CardBody>
      </Card>
    </Link>
  );
}

/** Skeleton placeholder matching DealerCard proportions. */
export function DealerCardSkeleton() {
  return (
    <Card className="h-full overflow-hidden rounded-2xl" aria-hidden>
      <div className="relative h-36">
        <Skeleton className="absolute inset-0 rounded-none" />
        <Skeleton className="absolute -bottom-7 left-4 h-16 w-16 rounded-xl border-2 border-white" />
      </div>
      <CardBody className="flex flex-col gap-3 px-5 pb-5 pt-10">
        <div className="space-y-2">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-2/3" />
        <div className="mt-auto flex items-center justify-between border-t border-gray-50 pt-3.5">
          <Skeleton className="h-4 w-24 rounded-md" />
          <Skeleton className="h-3.5 w-16" />
        </div>
      </CardBody>
    </Card>
  );
}
