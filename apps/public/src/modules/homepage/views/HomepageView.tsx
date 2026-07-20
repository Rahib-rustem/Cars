import { Suspense } from 'react';
import { CarsListingGrid } from '@/modules/cars/components/CarsListingGrid';
import { CarsListingSkeleton } from '@/modules/cars/components/CarsListingSkeleton';
import { CarFilters } from '@/modules/cars/components/CarFilters';
import { normalizeFilterParams } from '@/modules/cars/components/carFilterUtils';

interface HomepageViewProps {
  searchParams: Record<string, string | string[] | undefined>;
}

export function HomepageView({ searchParams }: HomepageViewProps) {
  const params = normalizeFilterParams(searchParams);

  return (
    <>
      <CarFilters initialParams={params} basePath="/" />
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
        <Suspense fallback={<CarsListingSkeleton />}>
          <CarsListingGrid searchParams={params} />
        </Suspense>
      </div>
    </>
  );
}
