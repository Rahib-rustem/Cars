import { apiClient } from '@/shared/libs/api';
import type { Car, Page } from '@cars/types';
import { EmptyState } from '@cars/ui/components';
import { getT } from '@cars/shared/i18n';
import { PaginationNav } from '@/shared/components/PaginationNav';
import { CarCard } from './CarCard';

const t = getT('az');

function buildPageHref(
  basePath: '/' | '/cars',
  searchParams: Record<string, string>,
  page: number,
) {
  const params = new URLSearchParams();
  Object.entries(searchParams).forEach(([k, v]) => {
    if (v && k !== 'page') params.set(k, v);
  });
  if (!params.has('size')) params.set('size', '12');
  if (!params.has('sort')) params.set('sort', 'createdAt,desc');
  if (page > 0) params.set('page', String(page));
  const qs = params.toString();
  if (basePath === '/') return qs ? `/?${qs}` : '/';
  return qs ? `${basePath}?${qs}` : basePath;
}

interface CarsListingGridProps {
  searchParams: Record<string, string>;
  basePath?: '/' | '/cars';
}

export async function CarsListingGrid({
  searchParams,
  basePath = '/cars',
}: CarsListingGridProps) {
  const pageNum = Math.max(0, Number(searchParams.page ?? '0') || 0);
  const params = new URLSearchParams();
  Object.entries(searchParams).forEach(([k, v]) => {
    if (v && k !== 'page') params.set(k, v);
  });
  params.set('page', String(pageNum));
  if (!params.has('size')) params.set('size', '12');
  if (!params.has('sort')) params.set('sort', 'createdAt,desc');

  let result: Page<Car> = {
    content: [],
    totalElements: 0,
    totalPages: 0,
    number: 0,
    size: 12,
    first: true,
    last: true,
    empty: true,
  };

  try {
    const res = await apiClient.get<Page<Car>>(`/cars?${params.toString()}`);
    result = res.data;
  } catch {
    /* show empty state below */
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-gray-500">
        {t('car.found.count', { count: String(result.totalElements) })}
      </p>
      {result.empty ? (
        <EmptyState title={t('common.noResults')} />
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {result.content.map((car) => (
              <CarCard key={car.id} car={car} />
            ))}
          </div>
          {result.totalPages > 1 && (
            <PaginationNav
              currentPage={result.number}
              totalPages={result.totalPages}
              isFirst={result.first}
              isLast={result.last}
              hrefForPage={(page) => buildPageHref(basePath, searchParams, page)}
            />
          )}
        </>
      )}
    </div>
  );
}
