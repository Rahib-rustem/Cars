import { Suspense } from 'react';
import { apiClient } from '@/shared/libs/api';
import type { Car, Page } from '@cars/types';
import { EmptyState, PageLoader } from '@cars/ui/components';
import { getT } from '@cars/shared/i18n';
import { CarCard } from '../components/CarCard';
import { CarFilters } from '../components/CarFilters';

const t = getT('az');

async function CarsList({ searchParams }: { searchParams: Record<string, string> }) {
  const params = new URLSearchParams();
  Object.entries(searchParams).forEach(([k, v]) => { if (v) params.set(k, v); });
  if (!params.has('size')) params.set('size', '12');
  if (!params.has('sort')) params.set('sort', 'createdAt,desc');

  let result: Page<Car> = {
    content: [], totalElements: 0, totalPages: 0, number: 0,
    size: 12, first: true, last: true, empty: true,
  };
  try {
    const res = await apiClient.get<Page<Car>>(`/cars?${params.toString()}`);
    result = res.data;
  } catch { /* show empty state below */ }

  return (
    <div>
      <p className="mb-4 text-sm text-gray-500">
        {t('car.found.count', { count: String(result.totalElements) })}
      </p>
      {result.empty ? (
        <EmptyState title={t('common.noResults')} />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {result.content.map((car) => <CarCard key={car.id} car={car} />)}
        </div>
      )}
    </div>
  );
}

interface CarsListViewProps {
  searchParams: Record<string, string>;
}

export function CarsListView({ searchParams }: CarsListViewProps) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <h1 className="mb-6 text-2xl font-bold text-gray-900">{t('car.title')}</h1>
      <div className="flex flex-col gap-6 lg:flex-row">
        <aside className="w-full shrink-0 lg:w-72">
          <CarFilters initialParams={searchParams} />
        </aside>
        <main className="flex-1">
          <Suspense fallback={<PageLoader />}>
            <CarsList searchParams={searchParams} />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
