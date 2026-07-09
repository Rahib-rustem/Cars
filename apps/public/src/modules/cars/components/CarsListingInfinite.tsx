'use client';

import type { Car, Page } from '@cars/types';
import { Button } from '@cars/ui';
import { EmptyState } from '@cars/ui/components';
import { useI18n } from '@/shared/contexts/I18nContext';
import { getApiErrorMessage } from '@cars/shared/errors';
import { useInfiniteScroll } from '@/shared/hooks/useInfiniteScroll';
import { useCarsInfiniteListing } from '../hooks/useCarsInfiniteListing';
import { CarCard } from './CarCard';
import { CarCardSkeleton } from './CarCardSkeleton';

interface CarsListingInfiniteProps {
  initialPage: Page<Car>;
  filterParams: Record<string, string>;
}

function LoadingDots() {
  return (
    <span className="inline-flex items-center gap-1" aria-hidden>
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          className="h-1 w-1 rounded-full bg-primary-400 motion-safe:animate-pulse"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </span>
  );
}

export function CarsListingInfinite({ initialPage, filterParams }: CarsListingInfiniteProps) {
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

  if (initialPage.empty) {
    return <EmptyState title={t('common.noResults')} />;
  }

  return (
    <div className="space-y-5">
      <div className="flex min-h-6 items-center justify-between gap-4">
        <p className="text-sm text-gray-500 tabular-nums">
          {t('car.found.count', { count: String(totalElements) })}
        </p>
        {hasMore && loadedCount < totalElements && (
          <p
            className="text-xs text-gray-400 tabular-nums"
            aria-live="polite"
            aria-atomic="true"
          >
            {loadedCount}/{totalElements}
          </p>
        )}
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {cars.map((car) => (
          <div key={car.id} className="min-w-0" style={{ contain: 'layout' }}>
            <CarCard car={car} />
          </div>
        ))}

        {Array.from({ length: skeletonCount }, (_, i) => (
          <CarCardSkeleton
            key={`skeleton-${i}`}
            className="min-w-0 motion-safe:animate-fadeIn"
            style={{ animationDelay: `${i * 45}ms`, contain: 'layout' }}
          />
        ))}
      </div>

      {hasMore && (
        <div
          ref={sentinelRef}
          aria-hidden
          className="pointer-events-none h-px w-full opacity-0"
        />
      )}

      <div className="flex h-12 items-center justify-center">
        {isLoading && (
          <p className="flex items-center gap-2 text-xs text-gray-400" aria-live="polite">
            <LoadingDots />
            {t('common.loading')}
          </p>
        )}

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
