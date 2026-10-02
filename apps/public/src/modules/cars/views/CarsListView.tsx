import { Suspense } from 'react';
import { getLocale } from '@/shared/i18n/getLocale';
import { getServerT } from '@/shared/i18n/getServerT';
import { CarsListingGrid } from '../components/CarsListingGrid';
import { CarsListingSkeleton } from '../components/CarsListingSkeleton';
import { CarFiltersLazy } from '../components/CarFiltersLazy';
import { normalizeFilterParams } from '../components/carFilterUtils';

interface CarsListViewProps {
  searchParams: Record<string, string | string[] | undefined>;
}

export async function CarsListView({ searchParams }: CarsListViewProps) {
  const locale = await getLocale();
  const t = await getServerT(locale);
  const params = normalizeFilterParams(searchParams);

  return (
    <>
      {/* Mobile: the "Filtr (N)" trigger in the results row already shows
          the active count, so this row underneath was just repeating it.
          Desktop keeps it — see CarFilters' hideActiveChips doc. */}
      <CarFiltersLazy initialParams={params} basePath="/elanlar" hideActiveChips="mobile" />
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
        {/* No breadcrumb: this is the top of the catalog, so the only crumb left
            after dropping the homepage would link to this page itself. */}
        <header className="sr-only">
          <h1>{t('car.title')}</h1>
          <p>{t('cars.page.desc')}</p>
        </header>
        <Suspense fallback={<CarsListingSkeleton />}>
          <CarsListingGrid searchParams={params} />
        </Suspense>
      </div>
    </>
  );
}
