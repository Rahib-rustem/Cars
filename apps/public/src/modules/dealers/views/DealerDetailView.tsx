import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { dealerSchema, toSeoSlug, withLocale } from '@cars/shared/seo';
import { getServerT } from '@/shared/i18n/getServerT';
import { getLocale } from '@/shared/i18n/getLocale';
import { BadgeCheckIcon, ClockIcon, LocationIcon, VerifiedBadgeIcon } from '@cars/ui/icons';
import type { DealerMakeCount, DealerPublic } from '@cars/types';
import { CarsListingSkeleton } from '@/modules/cars/components/CarsListingSkeleton';
import { JsonLd } from '@/shared/components/seo/JsonLd';
import { Breadcrumbs } from '@/shared/components/Breadcrumbs';
import { CACHE_TAGS, serverApiGet } from '@/shared/libs/api/server';
import { DealerContactDetails } from '../components/DealerContactDetails';
import { DealerCoverSlider } from '../components/DealerCoverSlider';
import { DealerLogo } from '../components/DealerLogo';
import { DealerListingGrid } from '../components/DealerListingGrid';

/**
 * `dealersApi` (in ../services/dealersApi.ts) wraps the browser-only `apiClient`
 * (relative `/api` baseURL, resolved by the browser/Next rewrite) — it has no host to
 * resolve against from a server component, so it silently fails here. Use `serverApiGet`
 * (absolute NEXT_PUBLIC_API_URL) instead, matching every other SSR data-fetch in this app.
 */
export async function getDealer(slug: string): Promise<DealerPublic | null> {
  try {
    const isId = /^\d+$/.test(slug);
    // the salon's own state (`dealers`) and its live listing count (`cars`)
    return await serverApiGet<DealerPublic>(isId ? `/dealers/${slug}` : `/dealers/slug/${slug}`, {
      tags: [CACHE_TAGS.dealers, CACHE_TAGS.cars],
    });
  } catch {
    return null;
  }
}

/** The salon's live makes with counts; an empty list on any error (no chips, no make pages). */
export async function getDealerMakes(dealerId: number): Promise<DealerMakeCount[]> {
  try {
    return await serverApiGet<DealerMakeCount[]>(`/cars/dealer/${dealerId}/makes`, { tags: [CACHE_TAGS.cars] });
  } catch {
    return [];
  }
}

/** URL make slug → the make as stored, matched with the same slug rule the sitemap uses. */
export function resolveDealerMake(makes: DealerMakeCount[], makeSlug: string): DealerMakeCount | null {
  const wanted = makeSlug.trim().toLowerCase();
  return makes.find((m) => toSeoSlug(m.make) === wanted) ?? null;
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
  /** Set on /avtosalonlar/{slug}/{makeSlug}: only that make's listings. */
  makeSlug?: string;
  searchParams: Record<string, string>;
}

export async function DealerDetailView({ slug, makeSlug, searchParams }: Props) {
  const locale = await getLocale();
  const t = await getServerT(locale);

  const dealer = await getDealer(slug);
  if (!dealer) notFound();
  const makes = await getDealerMakes(dealer.id);
  const activeMake = makeSlug ? resolveDealerMake(makes, makeSlug) : null;
  if (makeSlug && !activeMake) notFound();

  const page = Number(searchParams.page ?? '0') || 0;
  const sinceYear = dealer.createdAt
    ? new Date(dealer.createdAt).getFullYear()
    : null;

  const dealerPath = dealer.slug
    ? `/avtosalonlar/${dealer.slug}`
    : `/avtosalonlar/${dealer.id}`;
  const crumbItems = [
    { label: t('dealers.page.title'), href: withLocale(locale, '/avtosalonlar') },
    { label: dealer.companyName, href: withLocale(locale, dealerPath) },
    ...(activeMake
      ? [{ label: activeMake.make, href: withLocale(locale, `${dealerPath}/${toSeoSlug(activeMake.make)}`) }]
      : []),
  ];

  const hasMobileContactActions = Boolean(dealer.phone?.trim() || dealer.whatsapp?.replace(/\D/g, ''));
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
      <JsonLd data={[dealerSchema(dealer, makes.map((m) => m.make))]} />

      <div className={`min-h-dvh bg-gray-50 ${hasMobileContactActions ? 'pb-[calc(6rem+env(safe-area-inset-bottom))] lg:pb-12' : 'pb-12'}`}>
        <div className="mx-auto max-w-7xl px-4 pt-4 sm:px-6 sm:pt-6">
          {crumbItems.length > 1 ? (
            <Breadcrumbs
              items={crumbItems}
              ariaLabel={t('nav.breadcrumb')}
              className="mb-4"
              showHomeIcon={false}
              moreLabel={t('nav.breadcrumbMore')}
            />
          ) : null}

          <div className="flex flex-col gap-5">
            <article className="min-w-0 rounded-xl border border-gray-200 bg-white shadow-sm">
              <div className="relative aspect-[2020/646] overflow-hidden rounded-t-xl bg-gradient-to-br from-slate-200 via-slate-100 to-orange-50">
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

              <div className="grid min-w-0 gap-6 px-4 pb-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-10 lg:px-8 lg:pb-8">
                <div className="min-w-0">
                  <div className="relative">
                    <div className="relative flex items-start gap-2 sm:items-end sm:gap-5">
                      <DealerLogo
                        url={dealer.logoUrl}
                        name={dealer.companyName}
                        sizes="112px"
                        className="relative z-10 -mt-7 h-14 w-14 shrink-0 rounded-lg border-2 border-white text-xl shadow-md sm:-mt-16 sm:h-28 sm:w-28 sm:rounded-xl sm:border-[3px] sm:text-3xl sm:shadow-lg"
                      />
                      <div className="min-w-0 flex-1 pt-1 sm:pb-0.5 sm:pt-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h1 className="text-lg font-bold tracking-tight text-gray-900 sm:text-3xl">
                            {dealer.companyName}
                          </h1>
                          {dealer.officialRepresentative ? (
                            <span
                              className="inline-flex text-primary-600"
                              title={t('car.dealer.officialDistributor')}
                              aria-label={t('car.dealer.officialDistributor')}
                            >
                              <VerifiedBadgeIcon size={26} />
                            </span>
                          ) : null}
                        </div>
                        {dealer.officialRepresentative ? (
                          <p className="mt-1 text-sm text-gray-500">
                            {t('car.dealer.officialDistributor')}
                          </p>
                        ) : null}
                        {!dealer.officialRepresentative && dealer.tagline?.trim() ? (
                          <p className="mt-2 text-sm font-semibold text-gray-900">{dealer.tagline.trim()}</p>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 space-y-5">
                    <div className="lg:border-t lg:border-gray-100 lg:pt-5">
                        <p className="text-sm text-gray-500">
                          {t('dealer.active.listings', {
                            count: String(dealer.activeListingCount),
                          })}
                          {sinceYear ? ` · ${t('dealer.since', { year: String(sinceYear) })}` : ''}
                        </p>
                        {dealer.description ? (
                          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-gray-600 sm:text-[15px]">
                            {dealer.description}
                          </p>
                        ) : null}
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {(address || city) && (
                        <div className="flex items-start gap-3">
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
                            <a
                              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([address, city, 'Azərbaycan'].filter(Boolean).join(', '))}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-1 inline-flex min-h-9 items-center text-xs font-semibold text-primary-700 hover:underline"
                            >
                              {t('dealer.openMap')}
                            </a>
                          </div>
                        </div>
                      )}

                      {dealer.workingHours && (
                        <div className="flex items-start gap-3">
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
                        <div className="flex items-start gap-3 sm:col-span-2">
                          <BadgeCheckIcon size={18} className="mt-0.5 shrink-0 text-primary-500" />
                          <div className="min-w-0">
                            <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                              {t('dealer.services')}
                            </p>
                            <p className="mt-2 flex flex-wrap gap-2">
                              {services.map((service) => (
                                <span key={service} className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">{service}</span>
                              ))}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>


                  </div>
                </div>
                <div className="min-w-0 lg:pt-6">
                  <DealerContactDetails dealer={dealer} />
                </div>
              </div>
            </article>

            <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5 lg:p-6">
              <div className="mb-5 flex items-center justify-between gap-3 border-b border-gray-100 pb-3">
                <h2 className="text-lg font-semibold text-gray-900">
                  {activeMake ? t('dealer.makeListings', { make: activeMake.make }) : t('dealer.listings')}
                </h2>
                <span className="rounded-full bg-primary-50 px-3 py-1 text-sm font-semibold text-primary-700">
                  {activeMake ? activeMake.count : dealer.activeListingCount}
                </span>
              </div>
              {makes.length > 1 ? (
                <nav aria-label={t('dealer.makes.label')} className="-mt-1 mb-5 flex flex-wrap gap-2">
                  <Link
                    href={withLocale(locale, dealerPath)}
                    aria-current={activeMake ? undefined : 'page'}
                    className={makeChipClass(!activeMake)}
                  >
                    {t('dealer.makes.all')}
                  </Link>
                  {makes.map((m) => {
                    const active = activeMake?.make === m.make;
                    return (
                      <Link
                        key={m.make}
                        href={withLocale(locale, `${dealerPath}/${toSeoSlug(m.make)}`)}
                        aria-current={active ? 'page' : undefined}
                        className={makeChipClass(active)}
                      >
                        {m.make} <span className="tabular-nums opacity-70">{m.count}</span>
                      </Link>
                    );
                  })}
                </nav>
              ) : null}
              <Suspense fallback={<CarsListingSkeleton count={8} />}>
                <DealerListingGrid dealerId={dealer.id} page={page} make={activeMake?.make} />
              </Suspense>
            </section>
          </div>
        </div>
      </div>
    </>
  );
}

function makeChipClass(active: boolean): string {
  return `inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors ${
    active
      ? 'border-primary-600 bg-primary-600 text-white'
      : 'border-gray-200 bg-white text-gray-700 hover:border-primary-300 hover:text-primary-700'
  }`;
}
