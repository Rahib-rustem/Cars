import { Suspense } from 'react';
import { CarsListingGrid } from '@/modules/cars/components/CarsListingGrid';
import { CarsListingSkeleton } from '@/modules/cars/components/CarsListingSkeleton';
import { CarFiltersLazy } from '@/modules/cars/components/CarFiltersLazy';
import { normalizeFilterParams } from '@/modules/cars/components/carFilterUtils';
import { getServerT } from '@/shared/i18n/getServerT';

interface HomepageViewProps {
  searchParams: Record<string, string | string[] | undefined>;
}

export async function HomepageView({ searchParams }: HomepageViewProps) {
  const t = await getServerT();
  const params = normalizeFilterParams(searchParams);

  return (
    <>
      <CarFiltersLazy initialParams={params} basePath="/" />
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
        <h1 className="mb-3 text-xl font-bold text-gray-900">{t('home.h1')}</h1>
        <Suspense fallback={<CarsListingSkeleton />}>
          <CarsListingGrid searchParams={params} listPath="/" />
        </Suspense>
      </div>
    </>
  );
}
