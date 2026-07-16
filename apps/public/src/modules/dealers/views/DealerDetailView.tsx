import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Suspense } from 'react';
import { dealerSchema, breadcrumbSchema } from '@cars/shared/seo';
import { getT } from '@cars/shared/i18n';
import { BuildingIcon } from '@cars/ui/icons';
import type { DealerPublic } from '@cars/types';
import { Badge } from '@/design-system';
import { CarsListingSkeleton } from '@/modules/cars/components/CarsListingSkeleton';
import { JsonLd } from '@/shared/components/seo/JsonLd';
import { dealersApi } from '../services/dealersApi';
import { DealerContactCard } from '../components/DealerContactCard';
import { DealerListingGrid } from '../components/DealerListingGrid';

const t = getT('az');

export async function getDealer(slug: string): Promise<DealerPublic | null> {
  try {
    const isId = /^\d+$/.test(slug);
    return isId
      ? await dealersApi.getById(Number(slug))
      : await dealersApi.getBySlug(slug);
  } catch {
    return null;
  }
}

interface Props {
  slug: string;
  searchParams: Record<string, string>;
}

export async function DealerDetailView({ slug, searchParams }: Props) {
  const dealer = await getDealer(slug);
  if (!dealer) notFound();

  const page = Number(searchParams.page ?? '0') || 0;
  const sinceYear = dealer.createdAt
    ? new Date(dealer.createdAt).getFullYear()
    : null;

  const dealerPath = dealer.slug ? `/dealers/${dealer.slug}` : `/dealers/${dealer.id}`;
  const breadcrumbs = breadcrumbSchema([
    { name: t('nav.home'), path: '/' },
    { name: t('dealers.page.title'), path: '/dealers' },
    { name: dealer.companyName, path: dealerPath },
  ]);

  return (
    <>
      <JsonLd data={[dealerSchema(dealer), breadcrumbs]} />

      <div className="relative mb-6 h-48 w-full bg-gradient-to-br from-gray-200 to-gray-300 sm:h-64">
        {dealer.coverPhotoUrl ? (
          <Image
            src={dealer.coverPhotoUrl}
            alt=""
            fill
            className="object-cover"
            sizes="100vw"
            priority
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <nav className="mb-6 text-sm text-gray-500" aria-label="Breadcrumb">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li><Link href="/" className="hover:text-gray-700">{t('nav.home')}</Link></li>
            <li aria-hidden="true">/</li>
            <li><Link href="/dealers" className="hover:text-gray-700">{t('dealers.page.title')}</Link></li>
            <li aria-hidden="true">/</li>
            <li className="font-medium text-gray-900">{dealer.companyName}</li>
          </ol>
        </nav>

        <div className="mb-8 flex flex-col gap-6 sm:-mt-16 sm:flex-row sm:items-end">
          <div className="relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-white shadow-md">
            {dealer.logoUrl ? (
              <Image
                src={dealer.logoUrl}
                alt={dealer.companyName}
                fill
                className="object-cover"
                sizes="96px"
                priority
              />
            ) : (
              <BuildingIcon size={40} className="text-gray-300" />
            )}
          </div>
          <div className="flex-1 pb-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">{dealer.companyName}</h1>
              {dealer.verified && (
                <Badge variant="green">{t('dealer.verified')}</Badge>
              )}
            </div>
            <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-gray-500">
              {(dealer.address || dealer.city) && (
                <span>{[dealer.address, dealer.city].filter(Boolean).join(', ')}</span>
              )}
              {sinceYear && (
                <span>{t('dealer.since', { year: String(sinceYear) })}</span>
              )}
              <span>{t('dealer.active.listings', { count: String(dealer.activeListingCount) })}</span>
            </div>
            {dealer.description && (
              <p className="mt-3 max-w-2xl text-gray-600">{dealer.description}</p>
            )}
          </div>
        </div>

        <div className="grid gap-8 pb-10 lg:grid-cols-3">
          <aside className="lg:col-span-1">
            <DealerContactCard dealer={dealer} />
          </aside>
          <main className="lg:col-span-2">
            <h2 className="mb-4 text-lg font-semibold text-gray-900">{t('dealer.listings')}</h2>
            <Suspense fallback={<CarsListingSkeleton count={6} />}>
              <DealerListingGrid dealerId={dealer.id} page={page} />
            </Suspense>
          </main>
        </div>
      </div>
    </>
  );
}
