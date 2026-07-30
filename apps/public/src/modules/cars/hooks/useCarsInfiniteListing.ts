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
  getErrorMessage?: (err: unknown) => string;
}

export function useCarsInfiniteListing({
  initialPage,
  filterParams,
  getErrorMessage,
}: UseCarsInfiniteListingOptions) {
  const [cars, setCars] = useState<Car[]>(initialPage.content);
  const [hasMore, setHasMore] = useState(!initialPage.last);
  const [status, setStatus] = useState<LoadStatus>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  // Distinguishes "the first page happened to be partial" from "the user actually scrolled
  // for more" — the X/Y progress indicator should only appear once the latter is true.
  const [hasLoadedMore, setHasLoadedMore] = useState(false);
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
    setErrorMessage('');
    const nextPage = pageRef.current + 1;

    try {
      const query = buildCarsApiQuery(filterParams, nextPage);
      const res = await apiClient.get<Page<Car>>(`/cars?${query}`);
      const next = res.data;

      setCars((prev) => [...prev, ...next.content]);
      pageRef.current = next.number;

      const stillHasMore = !next.last;
      setHasMore(stillHasMore);
      hasMoreRef.current = stillHasMore;
      statusRef.current = 'idle';
      setStatus('idle');
      setHasLoadedMore(true);
    } catch (err: unknown) {
      statusRef.current = 'error';
      setStatus('error');
      setErrorMessage(getErrorMessage?.(err) ?? '');
    }
  }, [filterParams, getErrorMessage]);

  const retry = useCallback(() => {
    statusRef.current = 'idle';
    setStatus('idle');
    setErrorMessage('');
    void loadMore();
  }, [loadMore]);

  return {
    cars,
    hasMore,
    status,
    errorMessage,
    loadMore,
    retry,
    skeletonCount,
    totalElements,
    loadedCount: cars.length,
    hasLoadedMore,
  };
}
