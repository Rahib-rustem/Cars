'use client';

import { useEffect, useRef } from 'react';

interface UseInfiniteScrollOptions {
  /** When false, observer is disconnected. */
  enabled?: boolean;
  /** Prefetch distance before sentinel enters viewport. */
  rootMargin?: string;
  /** Return a promise; observer re-attaches after it settles. */
  onLoadMore: () => void | Promise<void>;
}

/**
 * Intersection-based infinite scroll with unobserve-during-fetch to prevent
 * duplicate requests and layout thrashing from rapid re-triggers.
 */
export function useInfiniteScroll({
  enabled = true,
  rootMargin = '600px 0px 400px 0px',
  onLoadMore,
}: UseInfiniteScrollOptions) {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const onLoadMoreRef = useRef(onLoadMore);
  const pendingRef = useRef(false);
  const enabledRef = useRef(enabled);

  useEffect(() => {
    onLoadMoreRef.current = onLoadMore;
  }, [onLoadMore]);

  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !enabled) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry?.isIntersecting || pendingRef.current) return;

        pendingRef.current = true;
        observer.unobserve(el);

        Promise.resolve(onLoadMoreRef.current())
          .catch(() => undefined)
          .finally(() => {
            pendingRef.current = false;
            if (enabledRef.current && sentinelRef.current) {
              observer.observe(sentinelRef.current);
            }
          });
      },
      { root: null, rootMargin, threshold: 0 },
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      pendingRef.current = false;
    };
  }, [enabled, rootMargin]);

  return sentinelRef;
}
