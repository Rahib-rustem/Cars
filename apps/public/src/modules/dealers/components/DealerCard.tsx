import Link from 'next/link';
import Image from 'next/image';
import type { DealerPublic } from '@cars/types';
import { Badge, Card, CardBody } from '@/design-system';
import { BuildingIcon, PhoneIcon } from '@cars/ui/icons';
import { getT } from '@cars/shared/i18n';

const t = getT('az');

interface Props {
  dealer: DealerPublic;
}

export function DealerCard({ dealer }: Props) {
  const href = dealer.slug ? `/dealers/${dealer.slug}` : `/dealers/${dealer.id}`;

  return (
    <Link href={href} className="group block">
      <Card className="h-full overflow-hidden transition-shadow hover:shadow-card-hover">
        <div className="relative h-28 bg-gradient-to-br from-gray-100 to-gray-200">
          {dealer.coverPhotoUrl ? (
            <Image
              src={dealer.coverPhotoUrl}
              alt=""
              fill
              className="object-cover"
              sizes="(max-width: 640px) 100vw, 25vw"
            />
          ) : null}
          <div className="absolute -bottom-7 left-4">
            <div className="relative flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl border-2 border-white bg-white shadow-sm">
              {dealer.logoUrl ? (
                <Image
                  src={dealer.logoUrl}
                  alt={dealer.companyName}
                  fill
                  className="object-cover"
                  sizes="56px"
                />
              ) : (
                <BuildingIcon size={28} className="text-gray-300" />
              )}
            </div>
          </div>
        </div>
        <CardBody className="flex flex-col gap-3 px-5 pb-5 pt-10">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="truncate font-semibold text-gray-900 group-hover:text-primary-600">
                {dealer.companyName}
              </h2>
              {dealer.verified && (
                <Badge variant="green">{t('dealer.verified')}</Badge>
              )}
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

/** Skeleton placeholder for SSR loading state */
export function DealerCardSkeleton() {
  return (
    <Card className="h-full animate-pulse overflow-hidden">
      <div className="h-28 bg-gray-200" />
      <CardBody className="flex flex-col gap-3 px-5 pb-5 pt-10">
        <div className="space-y-2">
          <div className="h-4 w-3/4 rounded bg-gray-200" />
          <div className="h-3 w-1/2 rounded bg-gray-100" />
        </div>
        <div className="h-3 w-full rounded bg-gray-100" />
        <div className="h-3 w-2/3 rounded bg-gray-100" />
      </CardBody>
    </Card>
  );
}
