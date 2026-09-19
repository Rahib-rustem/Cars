'use client';

import type { Car, Page } from '@cars/types';
import { Button, EmptyState } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useCatalogFilterSheet } from '@/shared/contexts/CatalogFilterSheetContext';
import { getApiErrorMessage } from '@cars/shared/errors';
import { useInfiniteScroll } from '@/shared/hooks/useInfiniteScroll';
import { FilterIcon } from '@cars/ui/icons';
import { useCarsInfiniteListing } from '../hooks/useCarsInfiniteListing';
import { CarCard } from './CarCard';
import { CarCardSkeleton } from './CarCardSkeleton';
import { LISTING_CARD_GRID_CLASS } from './listingCardGrid';
import { SortSelect } from './SortSelect';

interface CarsListingInfiniteProps {
  initialPage: Page<Car>;
  filterParams: Record<string, string>;
  basePath: string;
}

export function CarsListingInfinite({ initialPage, filterParams, basePath }: CarsListingInfiniteProps) {
  const { t } = useI18n();
  const {
    cars,
    hasMore,
    status,
    errorMessage,
    loadMore,
    retry,
    skeletonCount,
    totalElements,
    loadedCount,
    hasLoadedMore,
  } = useCarsInfiniteListing({
    initialPage,
    filterParams,
    getErrorMessage: (err) => getApiErrorMessage(err, t('common.error'), t),
  });

  const isLoading = status === 'loading';
  const isError = status === 'error';
  const isComplete = !hasMore && loadedCount > 0;

  const sentinelRef = useInfiniteScroll({
    enabled: hasMore && !isLoading && !isError,
    onLoadMore: loadMore,
  });

  const { setOpen: setMobileFiltersOpen, activeCount } = useCatalogFilterSheet();

  if (initialPage.empty) {
    return <EmptyState title={t('common.noResults')} />;
  }

  return (
    <div className="space-y-3">
      <div className="flex min-h-7 items-center justify-between gap-2">
        <p className="shrink-0 whitespace-nowrap text-sm text-gray-500 tabular-nums">
          {t('car.found.count', { count: String(totalElements) })}
        </p>
        <div className="flex min-w-0 items-center gap-1.5">
          {hasLoadedMore && hasMore && loadedCount < totalElements && (
            <p
              className="shrink-0 whitespace-nowrap text-xs text-gray-400 tabular-nums"
              aria-live="polite"
              aria-atomic="true"
            >
              {loadedCount}/{totalElements}
            </p>
          )}
          <SortSelect value={filterParams.sort ?? ''} basePath={basePath} filterParams={filterParams} />
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-gray-200 bg-white px-2 text-xs font-medium text-gray-700 lg:hidden"
          >
            <FilterIcon size={12} />
            {t('action.filter')}
            {activeCount > 0 ? ` (${activeCount})` : ''}
          </button>
        </div>
      </div>

      <ul className={LISTING_CARD_GRID_CLASS}>
        {cars.map((car, index) => (
          <li key={car.id} className="min-w-0 h-full" style={{ contain: 'layout' }}>
            {/* First row (≤4) is the LCP candidate; rest stay lazy. */}
            <CarCard car={car} priority={index < 4} />
          </li>
        ))}

        {isLoading &&
          Array.from({ length: skeletonCount }, (_, i) => (
            <li
              key={`skeleton-${i}`}
              className="min-w-0 h-full"
              style={{ contain: 'layout' }}
              aria-hidden
            >
              <CarCardSkeleton
                className="min-w-0 h-full motion-safe:animate-fadeIn"
                style={{ animationDelay: `${i * 45}ms`, contain: 'layout' }}
              />
            </li>
          ))}
      </ul>

      {hasMore && (
        <div
          ref={sentinelRef}
          aria-hidden
          className="pointer-events-none h-px w-full opacity-0"
        />
      )}

      <div className="flex h-12 items-center justify-center">
        {isError && (
          <div className="flex items-center gap-3">
            <p className="text-sm text-gray-500">{errorMessage || t('common.error')}</p>
            <Button variant="secondary" size="sm" onClick={retry}>
              {t('action.retry')}
            </Button>
          </div>
        )}

        {isComplete && !isLoading && (
          <p className="text-xs text-gray-400 motion-safe:animate-fadeIn">
            {t('common.endOfList')}
          </p>
        )}
      </div>
    </div>
  );
}
