import { CarFilters } from './CarFilters';
import type { ComponentProps } from 'react';

/**
 * Was code-split off the critical JS path via next/dynamic — reverted (2026-09-18).
 * A state update anywhere near the root (AuthProvider's auth-bootstrap effect,
 * FavoritesProvider's favorites fetch, etc. resolving) could make React re-suspend the
 * lazy import for a render pass, which visibly swapped the real filters out for their
 * skeleton and back — "filter section iki dəfə yüklənir" (istifadəçi, 2026-09-18).
 * Removing the `loading` fallback alone wasn't reliably enough to kill this on every
 * machine, so this component is a plain import now: no Suspense boundary, no
 * lazy-import state machine, no possible re-suspend flash — full stop. The bundle-size
 * upside of code-splitting this one form isn't worth reintroducing that risk.
 */
export function CarFiltersLazy(props: ComponentProps<typeof CarFilters>) {
  return <CarFilters {...props} />;
}
