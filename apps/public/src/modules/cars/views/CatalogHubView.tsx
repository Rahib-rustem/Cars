import Link from 'next/link';
import type { Car, Page, SeoLandingEntry } from '@cars/types';
import {
  breadcrumbSchema,
  carItemListSchema,
  collectionPageSchema,
} from '@cars/shared/seo';
import { getServerT } from '@/shared/i18n/getServerT';
import { EmptyState } from '@/design-system';
import { JsonLd } from '@/shared/components/seo/JsonLd';
import { PaginationNav } from '@/shared/components/PaginationNav';
import { CarCard } from '../components/CarCard';

interface CatalogHubViewProps {
  hub: SeoLandingEntry;
  carsPage: Page<Car>;
  /** Base path without query, e.g. /cars/make/toyota */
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
  const t = await getServerT();
  const hrefForPage = (p: number) => (p <= 0 ? basePath : `${basePath}?page=${p + 1}`);

  return (
    <>
      <JsonLd
        data={[
          collectionPageSchema(h1, basePath, hub.name),
          breadcrumbSchema(breadcrumbs),
          ...(carsPage.content.length > 0 ? [carItemListSchema(carsPage.content, basePath)] : []),
        ]}
      />

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <nav className="mb-4 text-sm text-gray-500" aria-label={t('nav.breadcrumb')}>
          <ol className="flex flex-wrap items-center gap-1.5">
            {breadcrumbs.map((crumb, i) => {
              const isCurrent = i === breadcrumbs.length - 1;
              return (
                <li key={crumb.path} className="flex items-center gap-1.5">
                  {i > 0 ? <span aria-hidden="true">/</span> : null}
                  {isCurrent ? (
                    <span className="font-medium text-gray-900" aria-current="page">
                      {crumb.name}
                    </span>
                  ) : (
                    <Link href={crumb.path} className="hover:text-gray-700">
                      {crumb.name}
                    </Link>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>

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
