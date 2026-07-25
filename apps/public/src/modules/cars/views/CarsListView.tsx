import { Suspense } from 'react';
import { getServerT } from '@/shared/i18n/getServerT';
import { CarsListingGrid } from '../components/CarsListingGrid';
import { CarsListingSkeleton } from '../components/CarsListingSkeleton';
import { CarFiltersLazy } from '../components/CarFiltersLazy';
import { normalizeFilterParams } from '../components/carFilterUtils';

interface CarsListViewProps {
  searchParams: Record<string, string | string[] | undefined>;
}

export async function CarsListView({ searchParams }: CarsListViewProps) {
  const t = await getServerT();
  const params = normalizeFilterParams(searchParams);

  return (
    <>
      <CarFiltersLazy initialParams={params} basePath="/cars" />
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
        <h1 className="mb-3 text-xl font-bold text-gray-900">{t('car.title')}</h1>
        <Suspense fallback={<CarsListingSkeleton />}>
          <CarsListingGrid searchParams={params} />
        </Suspense>
      </div>
    </>
  );
}
