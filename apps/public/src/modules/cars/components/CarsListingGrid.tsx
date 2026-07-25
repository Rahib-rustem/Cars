import type { Car, Page } from '@cars/types';
import { getServerT } from '@/shared/i18n/getServerT';
import { EmptyState } from '@/design-system';
import { carItemListSchema } from '@cars/shared/seo';
import { JsonLd } from '@/shared/components/seo/JsonLd';
import { CACHE_TAGS, serverApiGet } from '@/shared/libs/api/server';
import { buildCarsApiQuery, listingFilterKey } from './carsListingUtils';
import { CarsListingInfinite } from './CarsListingInfinite';


const EMPTY_PAGE: Page<Car> = {
  content: [],
  totalElements: 0,
  totalPages: 0,
  number: 0,
  size: 12,
  first: true,
  last: true,
  empty: true,
};

interface CarsListingGridProps {
  searchParams: Record<string, string>;
  /** Path for ItemList JSON-LD (`/` or `/cars`) */
  listPath?: string;
}

export async function CarsListingGrid({
  searchParams,
  listPath = '/cars',
}: CarsListingGridProps) {
  const t = await getServerT();

  const filterParams = Object.fromEntries(
    Object.entries(searchParams).filter(([k, v]) => Boolean(v) && k !== 'page'),
  );

  let initialPage: Page<Car> = EMPTY_PAGE;

  try {
    const query = buildCarsApiQuery(filterParams, 0);
    initialPage = await serverApiGet<Page<Car>>(`/cars?${query}`, {
      tags: [CACHE_TAGS.cars],
    });
  } catch {
    return (
      <div className="space-y-6">
        <EmptyState title={t('common.noResults')} />
      </div>
    );
  }

  return (
    <>
      {!initialPage.empty && initialPage.content.length > 0 && (
        <JsonLd data={carItemListSchema(initialPage.content, listPath)} />
      )}
      <CarsListingInfinite
        key={listingFilterKey(searchParams)}
        initialPage={initialPage}
        filterParams={filterParams}
      />
    </>
  );
}
