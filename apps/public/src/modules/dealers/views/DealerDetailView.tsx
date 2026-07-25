import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Suspense } from 'react';
import { dealerSchema, breadcrumbSchema } from '@cars/shared/seo';
import { getServerT } from '@/shared/i18n/getServerT';
import { BadgeCheckIcon, BuildingIcon, ClockIcon, LocationIcon } from '@cars/ui/icons';
import type { DealerPublic } from '@cars/types';
import { CarsListingSkeleton } from '@/modules/cars/components/CarsListingSkeleton';
import { JsonLd } from '@/shared/components/seo/JsonLd';
import { ListingImage } from '@/shared/components/ListingImage';
import { dealersApi } from '../services/dealersApi';
import { DealerContactCard } from '../components/DealerContactCard';
import { DealerCoverSlider } from '../components/DealerCoverSlider';
import { DealerListingGrid } from '../components/DealerListingGrid';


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

function resolveCoverUrls(dealer: DealerPublic): string[] {
  const fromList = (dealer.coverPhotoUrls ?? [])
    .map((u) => u?.trim())
    .filter((u): u is string => Boolean(u));
  if (fromList.length > 0) return [...new Set(fromList)];
  const single = dealer.coverPhotoUrl?.trim();
  return single ? [single] : [];
}

interface Props {
  slug: string;
  searchParams: Record<string, string>;
}

export async function DealerDetailView({ slug, searchParams }: Props) {
  const t = await getServerT();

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

  const coverUrls = resolveCoverUrls(dealer);
  const address = dealer.address?.trim() || null;
  const city = dealer.city?.trim() || null;
  const services = [
    dealer.offersFinancing && t('dealer.finance'),
    dealer.offersTradeIn && t('dealer.tradeIn'),
    dealer.offersWarranty && t('dealer.warranty'),
    dealer.offersTestDrive && t('dealer.testDrive'),
  ].filter(Boolean) as string[];

  return (
    <>
      <JsonLd data={[dealerSchema(dealer), breadcrumbs]} />

      <div className="min-h-screen bg-gray-50 pb-12">
        <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 sm:pt-6">
          <nav className="mb-4 text-sm text-gray-500" aria-label={t('nav.breadcrumb')}>
            <ol className="flex flex-wrap items-center gap-1.5">
              <li><Link href="/" className="hover:text-gray-700">{t('nav.home')}</Link></li>
              <li aria-hidden="true">/</li>
              <li>
                <Link href="/dealers" className="hover:text-gray-700">
                  {t('dealers.page.title')}
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li className="font-medium text-gray-800">{dealer.companyName}</li>
            </ol>
          </nav>

          <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,1fr)_280px] lg:items-start lg:gap-5">
            <article className="rounded-xl border border-gray-200 bg-white shadow-sm lg:col-start-1 lg:row-start-1">
              <div className="relative h-44 overflow-hidden rounded-t-xl bg-gradient-to-br from-slate-200 via-slate-100 to-orange-50 sm:h-56 lg:h-64">
                <DealerCoverSlider
                  urls={coverUrls}
                  alt={dealer.companyName}
                  labels={{
                    previous: t('common.previous'),
                    next: t('common.next'),
                    photoOf: t('listing.gallery.photoOf'),
                  }}
                />
              </div>

              <div className="relative px-4 sm:px-6 lg:px-8">
                <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-5">
                  <div className="relative z-10 -mt-12 flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border-[3px] border-white bg-white shadow-lg sm:-mt-16 sm:h-28 sm:w-28">
                    {dealer.logoUrl ? (
                      <ListingImage
                        src={dealer.logoUrl}
                        alt={dealer.companyName}
                        fill
                        className="object-contain p-2"
                        sizes="112px"
                        priority
                      />
                    ) : (
                      <BuildingIcon size={40} className="text-gray-300" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1 pt-1 sm:pb-0.5 sm:pt-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
                        {dealer.companyName}
                      </h1>
                      {dealer.verified && (
                        <span
                          className="inline-flex text-emerald-600"
                          title={t('dealer.verified')}
                          aria-label={t('dealer.verified')}
                        >
                          <BadgeCheckIcon size={26} />
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-sm text-gray-500">
                      {t('dealer.active.listings', {
                        count: String(dealer.activeListingCount),
                      })}
                      {sinceYear ? ` · ${t('dealer.since', { year: String(sinceYear) })}` : ''}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 space-y-5 px-4 pb-6 sm:px-6 lg:px-8 lg:pb-8">
                <div className="grid gap-3 sm:grid-cols-2">
                  {(address || city) && (
                    <div className="flex items-start gap-3 rounded-lg bg-gray-50 px-3.5 py-3">
                      <LocationIcon size={18} className="mt-0.5 shrink-0 text-primary-500" />
                      <div className="min-w-0">
                        <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                          {t('dealer.location')}
                        </p>
                        {address && (
                          <p className="mt-0.5 text-sm font-medium leading-snug text-gray-800">
                            {address}
                          </p>
                        )}
                        {city && (
                          <p className={`text-sm text-gray-500 ${address ? 'mt-0.5' : 'mt-0.5 font-medium text-gray-800'}`}>
                            {city}
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {dealer.workingHours && (
                    <div className="flex items-start gap-3 rounded-lg bg-gray-50 px-3.5 py-3">
                      <ClockIcon size={18} className="mt-0.5 shrink-0 text-primary-500" />
                      <div className="min-w-0">
                        <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                          {t('account.workingHours')}
                        </p>
                        <p className="mt-0.5 whitespace-pre-wrap text-sm font-medium leading-snug text-gray-800">
                          {dealer.workingHours}
                        </p>
                      </div>
                    </div>
                  )}

                  {services.length > 0 && (
                    <div className="flex items-start gap-3 rounded-lg bg-gray-50 px-3.5 py-3 sm:col-span-2">
                      <BadgeCheckIcon size={18} className="mt-0.5 shrink-0 text-primary-500" />
                      <div className="min-w-0">
                        <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                          {t('dealer.services')}
                        </p>
                        <p className="mt-0.5 text-sm font-medium leading-snug text-gray-800">
                          {services.join(' · ')}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {dealer.description && (
                  <div className="border-t border-gray-100 pt-5">
                    <h2 className="text-sm font-semibold text-gray-900">{t('dealer.about')}</h2>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-gray-600 sm:text-[15px]">
                      {dealer.description}
                    </p>
                  </div>
                )}
              </div>
            </article>

            {/* Sticky on desktop across profile + listings; in-flow on mobile between them */}
            <aside className="z-20 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start lg:sticky lg:top-24">
              <DealerContactCard dealer={dealer} />
            </aside>

            <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5 lg:col-start-1 lg:row-start-2 lg:p-6">
              <div className="mb-5 flex items-center justify-between gap-3 border-b border-gray-100 pb-3">
                <h2 className="text-lg font-semibold text-gray-900">
                  {t('dealer.listings')}
                </h2>
                <span className="rounded-full bg-primary-50 px-3 py-1 text-sm font-semibold text-primary-700">
                  {dealer.activeListingCount}
                </span>
              </div>
              <Suspense fallback={<CarsListingSkeleton count={8} />}>
                <DealerListingGrid dealerId={dealer.id} page={page} />
              </Suspense>
            </section>
          </div>
        </div>
      </div>
    </>
  );
}
