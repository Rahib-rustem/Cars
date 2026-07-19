import { apiClient } from '@/shared/libs/api';
import type { Car, Page } from '@cars/types';
import { EmptyState } from '@cars/ui/components';
import { getServerT } from '@/shared/i18n/getServerT';
import { PaginationNav } from '@/shared/components/PaginationNav';
import { CarCard } from '@/modules/cars/components/CarCard';


interface Props {
  dealerId: number;
  page?: number;
}

export async function DealerListingGrid({ dealerId, page = 0 }: Props) {
  const t = await getServerT();

  let result: Page<Car> = {
    content: [], totalElements: 0, totalPages: 0, number: 0,
    size: 12, first: true, last: true, empty: true,
  };

  try {
    const res = await apiClient.get<Page<Car>>(`/cars/dealer/${dealerId}`, {
      params: { status: 'ACTIVE', page, size: 12, sort: 'createdAt,desc' },
    });
    result = res.data;
  } catch { /* empty state below */ }

  if (result.empty) {
    return <EmptyState title={t('dealer.no.listings')} />;
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {result.content.map((car) => (
          <CarCard key={car.id} car={car} />
        ))}
      </div>

      <PaginationNav
        currentPage={result.number}
        totalPages={result.totalPages}
        isFirst={result.first}
        isLast={result.last}
        hrefForPage={(p) => `?page=${p}`}
      />
    </div>
  );
}
