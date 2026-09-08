import Link from 'next/link';
import type { DealerPublic } from '@cars/types';
import { Card, CardBody, Skeleton } from '@/design-system';
import { ChevronRightIcon, ClockIcon, LocationIcon, VerifiedBadgeIcon } from '@cars/ui/icons';
import { getServerT } from '@/shared/i18n/getServerT';
import { ListingImage } from '@/shared/components/ListingImage';
import { DealerLogo } from './DealerLogo';

interface Props {
  dealer: DealerPublic;
}

export async function DealerCard({ dealer }: Props) {
  const t = await getServerT();

  const href = dealer.slug ? `/dealers/${dealer.slug}` : `/dealers/${dealer.id}`;
  const location = [dealer.address, dealer.city].filter(Boolean).join(', ');

  return (
    <Link href={href} className="block h-full min-w-0">
      <Card className="flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200/80 bg-gray-50 sm:bg-white">
        <div className="relative h-[108px] sm:h-36">
          {dealer.coverPhotoUrl ? (
            <>
              <ListingImage
                src={dealer.coverPhotoUrl}
                alt=""
                fill
                className="object-cover"
                sizes="(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 25vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
            </>
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-100 via-slate-200 to-slate-100 px-6 text-center">
              <span className="line-clamp-2 text-sm font-semibold text-slate-500">{dealer.companyName}</span>
            </div>
          )}

          <div className="absolute -bottom-[26px] left-2 sm:-bottom-7 sm:left-4">
            <DealerLogo
              url={dealer.logoUrl}
              name={dealer.companyName}
              className="h-[52px] w-[52px] rounded-xl sm:h-16 sm:w-16 border-2 border-white text-xl shadow-md"
            />
          </div>
        </div>

        <CardBody className="flex flex-1 flex-col gap-1.5 px-2 pb-2 pt-[30px] sm:gap-3 sm:px-5 sm:pb-5 sm:pt-10">
          <div className="min-w-0 shrink-0">
            <div className="flex h-10 items-start gap-1.5 sm:h-14">
              <h2 className="min-w-0 line-clamp-2 text-sm font-bold leading-5 text-gray-900 sm:text-lg sm:leading-7">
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
            <div className="mt-0.5 h-5 min-w-0">
            {dealer.officialRepresentative ? (
              <p className="truncate text-xs font-semibold text-primary-700 sm:text-sm">
                {t('car.dealer.officialDistributor')}
              </p>
            ) : dealer.tagline?.trim() ? (
              <p className="truncate text-xs font-semibold text-gray-700">{dealer.tagline.trim()}</p>
            ) : null}
            </div>
          </div>

          <div className="h-12 min-w-0 shrink-0">
            {dealer.description && (
              <p className="line-clamp-3 text-[10.5px] italic leading-4 text-gray-600 sm:text-xs sm:leading-4">{dealer.description}</p>
            )}
          </div>
          <div className="h-8 min-w-0 shrink-0">
            {location && (
              <p className="flex items-start gap-1 text-[11px] font-medium leading-4 text-gray-500 sm:text-xs sm:leading-4">
                <LocationIcon size={13} className="mt-0.5 shrink-0 text-gray-400" />
                <span className="min-w-0 line-clamp-2">{location}</span>
              </p>
            )}
          </div>
          {dealer.workingHours?.trim() ? (
            <p className="hidden items-start gap-1 text-xs font-medium text-gray-500 sm:flex">
              <ClockIcon size={13} className="shrink-0 text-gray-400" />
              <span>{dealer.workingHours.trim()}</span>
            </p>
          ) : null}

          <div className="mt-auto flex items-center justify-between gap-1 border-t border-gray-100 pt-2 text-[10px] sm:pt-3.5 sm:text-xs">
            <span className="inline-flex items-center rounded-md bg-gray-100 px-2 py-0.5 font-semibold text-gray-700">
              <span className="sm:hidden">{dealer.activeListingCount}</span>
              <span className="hidden sm:inline">{t('dealer.active.listings', { count: String(dealer.activeListingCount) })}</span>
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
    <Card className="flex h-full flex-col overflow-hidden rounded-2xl" aria-hidden>
      <div className="relative h-[108px] sm:h-36">
        <Skeleton className="absolute inset-0 rounded-none" />
        <Skeleton className="absolute -bottom-[26px] left-2 sm:-bottom-7 sm:left-4 h-[52px] w-[52px] rounded-xl sm:h-16 sm:w-16 border-2 border-white" />
      </div>
      <CardBody className="flex flex-1 flex-col gap-1.5 px-2 pb-2 pt-[30px] sm:gap-3 sm:px-5 sm:pb-5 sm:pt-10">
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
