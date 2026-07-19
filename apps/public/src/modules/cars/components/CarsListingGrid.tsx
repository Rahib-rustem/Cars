import { apiClient } from '@/shared/libs/api';
import type { Car, Page } from '@cars/types';
import { getServerT } from '@/shared/i18n/getServerT';
import { EmptyState } from '@cars/ui/components';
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
}

export async function CarsListingGrid({
  searchParams,
}: CarsListingGridProps) {
  const t = await getServerT();

  const filterParams = Object.fromEntries(
    Object.entries(searchParams).filter(([k, v]) => Boolean(v) && k !== 'page'),
  );

  let initialPage: Page<Car> = EMPTY_PAGE;

  try {
    const query = buildCarsApiQuery(filterParams, 0);
    const res = await apiClient.get<Page<Car>>(`/cars?${query}`);
    initialPage = res.data;
  } catch {
    return (
      <div className="space-y-6">
        <EmptyState title={t('common.noResults')} />
      </div>
    );
  }

  return (
    <CarsListingInfinite
      key={listingFilterKey(searchParams)}
      initialPage={initialPage}
      filterParams={filterParams}
    />
  );
}
