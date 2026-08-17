import Link from 'next/link';
import type { DealerPublic } from '@cars/types';
import { Card, CardBody, Skeleton } from '@/design-system';
import { BuildingIcon, PhoneIcon, VerifiedBadgeIcon } from '@cars/ui/icons';
import { getServerT } from '@/shared/i18n/getServerT';
import { ListingImage } from '@/shared/components/ListingImage';


interface Props {
  dealer: DealerPublic;
}

export async function DealerCard({ dealer }: Props) {
  const t = await getServerT();

  const href = dealer.slug ? `/dealers/${dealer.slug}` : `/dealers/${dealer.id}`;

  return (
    <Link href={href} className="group block">
      <Card className="h-full overflow-hidden transition-shadow hover:shadow-card-hover">
        <div className="relative h-32 bg-gradient-to-br from-slate-100 to-slate-200">
          {dealer.coverPhotoUrl ? (
            <ListingImage
              src={dealer.coverPhotoUrl}
              alt=""
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              sizes="(max-width: 640px) 100vw, 25vw"
            />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
          <div className="absolute -bottom-8 left-4">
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
        <CardBody className="flex flex-col gap-3 px-5 pb-5 pt-11">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate font-semibold text-gray-900 group-hover:text-primary-600">
                {dealer.companyName}
              </h2>
              <span
                className={`inline-flex shrink-0 ${dealer.verified ? 'text-primary-600' : 'text-gray-300'}`}
                title={dealer.verified ? t('dealer.verified') : t('dealer.notVerified')}
                aria-label={dealer.verified ? t('dealer.verified') : t('dealer.notVerified')}
              >
                <VerifiedBadgeIcon size={20} />
              </span>
            </div>
            {(dealer.address || dealer.city) && (
              <p className="mt-1 line-clamp-2 text-sm text-gray-500">
                {[dealer.address, dealer.city].filter(Boolean).join(', ')}
              </p>
            )}
          </div>

          {dealer.description && (
            <p className="line-clamp-2 text-sm text-gray-600">{dealer.description}</p>
          )}

          <div className="mt-auto flex items-center justify-between border-t border-gray-50 pt-3 text-sm">
            <span className="text-gray-500">
              {t('dealer.active.listings', { count: String(dealer.activeListingCount) })}
            </span>
            {dealer.phone && (
              <span className="inline-flex items-center gap-1 text-gray-400">
                <PhoneIcon size={14} />
                <span className="text-xs">{t('dealer.show.contact')}</span>
              </span>
            )}
          </div>
        </CardBody>
      </Card>
    </Link>
  );
}

/** Skeleton placeholder matching DealerCard proportions. */
export function DealerCardSkeleton() {
  return (
    <Card className="h-full overflow-hidden" aria-hidden>
      <div className="relative h-32">
        <Skeleton className="absolute inset-0 rounded-none" />
        <Skeleton className="absolute -bottom-8 left-4 h-16 w-16 rounded-xl border-2 border-white" />
      </div>
      <CardBody className="flex flex-col gap-3 px-5 pb-5 pt-11">
        <div className="space-y-2">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-2/3" />
        <div className="mt-auto flex items-center justify-between border-t border-gray-50 pt-3">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-3 w-20" />
        </div>
      </CardBody>
    </Card>
  );
}
