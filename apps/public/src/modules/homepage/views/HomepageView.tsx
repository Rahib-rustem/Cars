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
      {/* Mobile: the "Filtr (N)" trigger in the results row already shows
          the active count, so this row underneath was just repeating it.
          Desktop keeps it — see CarFilters' hideActiveChips doc. */}
      <CarFiltersLazy initialParams={params} basePath="/" hideActiveChips="mobile" />
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
        {/* Visible chrome is clean; crawlers/AT still get catalog heading + summary. */}
        <header className="sr-only">
          <h1>{t('home.h1')}</h1>
          <p>{t('home.meta.description')}</p>
        </header>
        <Suspense fallback={<CarsListingSkeleton />}>
          <CarsListingGrid searchParams={params} listPath="/" />
        </Suspense>
      </div>
    </>
  );
}
