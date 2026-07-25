import type { Car, Page, SeoLandingEntry } from '@cars/types';
import {
  carItemListSchema,
  collectionPageSchema,
  withLocale,
} from '@cars/shared/seo';
import { getLocale } from '@/shared/i18n/getLocale';
import { getServerT } from '@/shared/i18n/getServerT';
import { EmptyState } from '@/design-system';
import { JsonLd } from '@/shared/components/seo/JsonLd';
import { Breadcrumbs } from '@/shared/components/Breadcrumbs';
import { PaginationNav } from '@/shared/components/PaginationNav';
import { CarCard } from '../components/CarCard';

interface CatalogHubViewProps {
  hub: SeoLandingEntry;
  carsPage: Page<Car>;
  /** Base path without locale / query, e.g. /elanlar/marka/toyota */
  basePath: string;
  breadcrumbs: { name: string; path: string }[];
  h1: string;
}

export async function CatalogHubView({
  hub,
  carsPage,
  basePath,
  breadcrumbs,
  h1,
}: CatalogHubViewProps) {
  const locale = await getLocale();
  const t = await getServerT(locale);
  const localizedBase = withLocale(locale, basePath);
  const localizedCrumbs = breadcrumbs.map((c) => ({
    label: c.name,
    href: withLocale(locale, c.path),
  }));
  const hrefForPage = (p: number) =>
    p <= 0 ? localizedBase : `${localizedBase}?page=${p + 1}`;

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

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <Breadcrumbs
          items={localizedCrumbs}
          ariaLabel={t('nav.breadcrumb')}
          className="mb-4"
        />

        <header className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">{h1}</h1>
          <p className="mt-1 text-sm text-gray-500 tabular-nums">
            {t('car.found.count', { count: String(hub.count) })}
          </p>
        </header>

        <section aria-label={h1}>
          {carsPage.empty ? (
            <EmptyState title={t('common.noResults')} />
          ) : (
            <ul className="grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-4">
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
      </div>
    </>
  );
}
