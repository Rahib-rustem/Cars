import Link from 'next/link';
import Image from 'next/image';
import type { DealerPublic } from '@cars/types';
import { Badge, Card, CardBody } from '@/design-system';
import { BuildingIcon } from '@cars/ui/icons';
import { getT } from '@cars/shared/i18n';

const t = getT('az');

interface Props {
  dealer: DealerPublic;
}

export function DealerCard({ dealer }: Props) {
  const href = dealer.slug ? `/dealers/${dealer.slug}` : `/dealers/${dealer.id}`;

  return (
    <Link href={href} className="group block">
      <Card className="h-full transition-shadow hover:shadow-card-hover">
        <CardBody className="flex flex-col gap-4 p-5">
          <div className="flex items-start gap-4">
            <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-gray-100">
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
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate font-semibold text-gray-900 group-hover:text-primary-600">
                  {dealer.companyName}
                </h2>
                {dealer.verified && (
                  <Badge variant="green">{t('dealer.verified')}</Badge>
                )}
              </div>
              {dealer.city && (
                <p className="mt-0.5 text-sm text-gray-500">{dealer.city}</p>
              )}
            </div>
          </div>

          {dealer.description && (
            <p className="line-clamp-2 text-sm text-gray-600">{dealer.description}</p>
          )}

          <div className="mt-auto flex items-center justify-between border-t border-gray-50 pt-3 text-sm">
            <span className="text-gray-500">
              {t('dealer.active.listings', { count: String(dealer.activeListingCount) })}
            </span>
            <span className="font-medium text-primary-600">{t('dealer.view.listings')} →</span>
          </div>
        </CardBody>
      </Card>
    </Link>
  );
}

/** Skeleton placeholder for SSR loading state */
export function DealerCardSkeleton() {
  return (
    <Card className="h-full animate-pulse">
      <CardBody className="flex flex-col gap-4 p-5">
        <div className="flex items-start gap-4">
          <div className="h-14 w-14 rounded-xl bg-gray-200" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-3/4 rounded bg-gray-200" />
            <div className="h-3 w-1/2 rounded bg-gray-100" />
          </div>
        </div>
        <div className="h-3 w-full rounded bg-gray-100" />
        <div className="h-3 w-2/3 rounded bg-gray-100" />
      </CardBody>
    </Card>
  );
}
