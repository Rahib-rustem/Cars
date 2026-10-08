import type { ReactNode } from 'react';
import type { Car, Page, SeoLandingEntry } from '@cars/types';
import { formatPrice } from '@cars/shared';
import type { Locale } from '@cars/shared/i18n';
import {
  carItemListSchema,
  collectionPageSchema,
  withLocale,
} from '@cars/shared/seo';
import { getLocale } from '@/shared/i18n/getLocale';
import { getServerT } from '@/shared/i18n/getServerT';
import { formatRelativeTime } from '@/shared/utils/formatRelativeTime';
import { EmptyState } from '@/design-system';
import { JsonLd } from '@/shared/components/seo/JsonLd';
import { Breadcrumbs } from '@/shared/components/Breadcrumbs';
import { PaginationNav } from '@/shared/components/PaginationNav';
import { CarCard } from '../components/CarCard';
import { CarFiltersLazy } from '../components/CarFiltersLazy';
import { LISTING_CARD_GRID_CLASS } from '../components/listingCardGrid';
import { MobileFilterTrigger } from '../components/MobileFilterTrigger';

interface CatalogHubViewProps {
  hub: SeoLandingEntry;
  carsPage: Page<Car>;
  /** Base path without locale / query, e.g. /elanlar/marka/toyota */
  basePath: string;
  breadcrumbs: { name: string; path: string }[];
  h1: string;
  /** Crawlable sibling-hub links rendered under the results (make → models). */
  relatedLinks?: ReactNode;
  /** Skips the `getLocale()` cookie/header read (which forces dynamic rendering) when the
   * caller already knows the locale — e.g. a statically-generated page that only ever
   * renders the default locale. Omit for every normal (dynamic) hub page. */
  locale?: Locale;
}

/** Real min price observed on the current page of listings — never invented/estimated. */
function cheapestListedPrice(cars: Car[]): { price: number; currency: string } | null {
  const priced = cars.filter((c) => typeof c.price === 'number' && c.price > 0);
  if (priced.length === 0) return null;
  const cheapest = priced.reduce((min, c) => (c.price < min.price ? c : min));
  return { price: cheapest.price, currency: cheapest.priceCurrency ?? 'AZN' };
}

export async function CatalogHubView({
  hub,
  carsPage,
  basePath,
  breadcrumbs,
  h1,
  relatedLinks,
  locale: localeProp,
}: CatalogHubViewProps) {
  const locale = localeProp ?? (await getLocale());
  const t = await getServerT(locale);
  const localizedBase = withLocale(locale, basePath);

  const introKey = hub.cityName && hub.modelName
    ? 'seo.hub.cityModel.intro'
    : hub.year
      ? 'seo.hub.year.intro'
      : hub.modelName
        ? 'seo.hub.model.intro'
        : hub.makeName
          ? 'seo.hub.make.intro'
          : 'seo.hub.city.intro';
  const introParams = {
    make: hub.makeName ?? '',
    model: hub.modelName ?? '',
    city: hub.cityName ?? hub.name,
    year: String(hub.year ?? ''),
    count: String(hub.count),
  };
  const cheapest = cheapestListedPrice(carsPage.content);
  // carsPage is sorted newest-first by default (CatalogSort.NEWEST on the backend), so the
  // first item on page 1 is the freshest listing in this hub — a real, honest freshness
  // signal for both readers and crawlers (never invented/estimated, matches large
  // classifieds' pattern of visible recency timestamps on category pages).
  const freshest = carsPage.first ? carsPage.content[0] : null;
  const intro = [
    t(introKey, introParams),
    cheapest ? t('seo.hub.priceFrom', { price: formatPrice(cheapest.price, cheapest.currency) }) : null,
    freshest ? t('seo.hub.freshness', { time: formatRelativeTime(freshest.createdAt, t) }) : null,
  ]
    .filter(Boolean)
    .join(' ');
  const localizedCrumbs = breadcrumbs.map((c) => ({
    label: c.name,
    href: withLocale(locale, c.path),
  }));
  const hrefForPage = (p: number) =>
    p <= 0 ? localizedBase : `${localizedBase}?page=${p + 1}`;

  // Seeds the same filter sheet the main catalog uses, pre-filled with this
  // hub's own dimension — landing here (via search or a direct link) used to
  // be a dead end with no way back into filtering except the breadcrumb,
  // which also threw away the make/model/city/year you'd already landed on.
  // basePath stays "/elanlar" (not this hub's own path) because
  // resolveFilterHref only canonicalizes to a hub path from there — this is
  // exactly how the main catalog page also lets a make-only pick route back
  // to a hub like this one.
  const filterSeed: Record<string, string> = {};
  if (hub.makeName) filterSeed.make = hub.makeName;
  if (hub.modelName) filterSeed.model = hub.modelName;
  if (hub.year) {
    filterSeed.yearMin = String(hub.year);
    filterSeed.yearMax = String(hub.year);
  }
  if (!hub.makeName && !hub.modelName && !hub.year) {
    filterSeed.location = hub.name;
  }

  return (
    <>
      <JsonLd
        data={[
          collectionPageSchema(h1, localizedBase, hub.name),
          ...(carsPage.content.length > 0
            ? [carItemListSchema(carsPage.content, localizedBase, locale)]
            : []),
        ]}
      />

      {/* No active-chips row here — the h1/breadcrumb below already say
          "Mercedes" (or whichever dimension this hub is), so repeating it
          as a chip was redundant. Breadcrumb sits right under the filter
          bar instead of leaving that now-empty line behind (pt-4, not the
          full py-8 the chips row used to need room for). */}
      <CarFiltersLazy initialParams={filterSeed} basePath="/elanlar" hideActiveChips />

      <div className="mx-auto max-w-7xl px-4 pb-8 pt-4 sm:px-6">
        <Breadcrumbs
          items={localizedCrumbs}
          ariaLabel={t('nav.breadcrumb')}
          className="mb-4"
          showHomeIcon={false}
          moreLabel={t('nav.breadcrumbMore')}
        />

        <header className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">{h1}</h1>
          <div className="mt-1 flex items-center justify-between gap-2">
            <p className="text-sm text-gray-500 tabular-nums">
              {t('car.found.count', { count: String(hub.count) })}
            </p>
            <MobileFilterTrigger />
          </div>
          {intro && <p className="mt-2 max-w-3xl text-sm text-gray-600">{intro}</p>}
        </header>

        <section aria-label={h1}>
          {carsPage.empty ? (
            <EmptyState title={t('common.noResults')} />
          ) : (
            <ul className={LISTING_CARD_GRID_CLASS}>
              {carsPage.content.map((car, index) => (
                <li key={car.id} className="min-w-0 h-full">
                  <CarCard car={car} priority={index < 4} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <PaginationNav
          className="mt-8"
          currentPage={carsPage.number}
          totalPages={carsPage.totalPages}
          isFirst={carsPage.first}
          isLast={carsPage.last}
          hrefForPage={hrefForPage}
        />

        {relatedLinks}
      </div>
    </>
  );
}
