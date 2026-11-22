import { CACHE_TAGS, serverApiGet } from '@/shared/libs/api/server';
import type { Car, Page } from '@cars/types';
import { EmptyState } from '@/design-system';
import { getServerT } from '@/shared/i18n/getServerT';
import { PaginationNav } from '@/shared/components/PaginationNav';
import { CarCard } from '@/modules/cars/components/CarCard';
import { LISTING_CARD_GRID_CLASS } from '@/modules/cars/components/listingCardGrid';


interface Props {
  dealerId: number;
  page?: number;
  /** Only this make (the salon × make page). */
  make?: string;
}

export async function DealerListingGrid({ dealerId, page = 0, make }: Props) {
  const t = await getServerT();

  let result: Page<Car> = {
    content: [], totalElements: 0, totalPages: 0, number: 0,
    size: 12, first: true, last: true, empty: true,
  };

  try {
    const qs = new URLSearchParams({
      status: 'ACTIVE',
      page: String(page),
      size: '12',
      sort: 'createdAt,desc',
    });
    if (make) qs.set('make', make);
    // tagged like every other listing grid: a listing the admin approves, edits or removes revalidates
    // `cars`, and before 2026-11-15 this grid was the one left serving the old cards
    result = await serverApiGet<Page<Car>>(`/cars/dealer/${dealerId}?${qs.toString()}`, { tags: [CACHE_TAGS.cars] });
  } catch { /* empty state below */ }

  if (result.empty) {
    return <EmptyState title={t('dealer.no.listings')} />;
  }

  return (
    <div className="space-y-6">
      <div className={LISTING_CARD_GRID_CLASS}>
        {result.content.map((car, index) => (
          <CarCard key={car.id} car={car} priority={index < 4} />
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
