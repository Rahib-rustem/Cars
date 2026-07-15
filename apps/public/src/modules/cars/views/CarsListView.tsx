import { Suspense } from 'react';
import { getT } from '@cars/shared/i18n';
import { CarsListingGrid } from '../components/CarsListingGrid';
import { CarsListingSkeleton } from '../components/CarsListingSkeleton';
import { CarFilters } from '../components/CarFilters';

const t = getT('az');

interface CarsListViewProps {
  searchParams: Record<string, string>;
}

export function CarsListView({ searchParams }: CarsListViewProps) {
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
