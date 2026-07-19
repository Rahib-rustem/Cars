import { Suspense } from 'react';
import { getServerT } from '@/shared/i18n/getServerT';
import { CarsListingGrid } from '../components/CarsListingGrid';
import { CarsListingSkeleton } from '../components/CarsListingSkeleton';
import { CarFilters } from '../components/CarFilters';


interface CarsListViewProps {
  searchParams: Record<string, string>;
}

export async function CarsListView({ searchParams }: CarsListViewProps) {
  const t = await getServerT();

  return (
    <>
      <CarFilters initialParams={searchParams} basePath="/cars" />
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
        <h1 className="mb-3 text-xl font-bold text-gray-900">{t('car.title')}</h1>
        <Suspense fallback={<CarsListingSkeleton />}>
          <CarsListingGrid searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}
