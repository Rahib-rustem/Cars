import { Suspense } from 'react';
import { withLocale } from '@cars/shared/seo';
import { getLocale } from '@/shared/i18n/getLocale';
import { getServerT } from '@/shared/i18n/getServerT';
import { Breadcrumbs } from '@/shared/components/Breadcrumbs';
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
      <CarFiltersLazy initialParams={params} basePath="/elanlar" />
      <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
        <Breadcrumbs
          items={[
            { label: t('nav.home'), href: withLocale(locale, '/') },
            { label: t('nav.cars'), href: withLocale(locale, '/elanlar') },
          ]}
          ariaLabel={t('nav.breadcrumb')}
          className="mb-2"
        />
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
