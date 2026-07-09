'use client';

import { useCallback, useRef, useState } from 'react';
import type { Car, Page } from '@cars/types';
import { apiClient } from '@/shared/libs/api';
import {
  DEFAULT_LISTING_PAGE_SIZE,
  buildCarsApiQuery,
} from '../components/carsListingUtils';

type LoadStatus = 'idle' | 'loading' | 'error';

interface UseCarsInfiniteListingOptions {
  initialPage: Page<Car>;
  filterParams: Record<string, string>;
}

export function useCarsInfiniteListing({
  initialPage,
  filterParams,
}: UseCarsInfiniteListingOptions) {
  const [cars, setCars] = useState<Car[]>(initialPage.content);
  const [page, setPage] = useState(initialPage.number);
  const [hasMore, setHasMore] = useState(!initialPage.last);
  const [status, setStatus] = useState<LoadStatus>('idle');
  const pageRef = useRef(initialPage.number);
  const hasMoreRef = useRef(!initialPage.last);
  const statusRef = useRef<LoadStatus>('idle');

  const totalElements = initialPage.totalElements;

  const remainingCount = Math.max(0, totalElements - cars.length);
  const skeletonCount =
    status === 'loading'
      ? Math.min(DEFAULT_LISTING_PAGE_SIZE, remainingCount || DEFAULT_LISTING_PAGE_SIZE)
      : 0;

  const loadMore = useCallback(async () => {
    if (statusRef.current === 'loading' || !hasMoreRef.current) return;

    statusRef.current = 'loading';
    setStatus('loading');
    const nextPage = pageRef.current + 1;

    try {
      const query = buildCarsApiQuery(filterParams, nextPage);
      const res = await apiClient.get<Page<Car>>(`/cars?${query}`);
      const next = res.data;

      setCars((prev) => [...prev, ...next.content]);
      setPage(next.number);
      pageRef.current = next.number;

      const stillHasMore = !next.last;
      setHasMore(stillHasMore);
      hasMoreRef.current = stillHasMore;
      statusRef.current = 'idle';
      setStatus('idle');
    } catch {
      statusRef.current = 'error';
      setStatus('error');
    }
  }, [filterParams]);

  const retry = useCallback(() => {
    statusRef.current = 'idle';
    setStatus('idle');
    void loadMore();
  }, [loadMore]);

  return {
    cars,
    hasMore,
    status,
    loadMore,
    retry,
    skeletonCount,
    totalElements,
    loadedCount: cars.length,
  };
}
