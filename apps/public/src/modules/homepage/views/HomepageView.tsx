import { Suspense } from 'react';
import { CarsListingGrid } from '@/modules/cars/components/CarsListingGrid';
import { CarsListingSkeleton } from '@/modules/cars/components/CarsListingSkeleton';
import { CarFilters } from '@/modules/cars/components/CarFilters';

interface HomepageViewProps {
  searchParams: Record<string, string>;
}

export function HomepageView({ searchParams }: HomepageViewProps) {
  return (
    <>
      <CarFilters initialParams={searchParams} basePath="/" />
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <Suspense fallback={<CarsListingSkeleton />}>
          <CarsListingGrid searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}
