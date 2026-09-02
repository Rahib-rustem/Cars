'use client';

import { PUBLIC_ORDER_LISTINGS_ENABLED } from '@cars/shared/product';
import { useAuth } from '@/shared/contexts/AuthContext';

/** Any live dealer may tick Sifarişlə on a listing. Private sellers cannot. */
export function useOrderListingEligible(): boolean {
  const { user, isAuthenticated } = useAuth();
  if (!PUBLIC_ORDER_LISTINGS_ENABLED) return false;
  return Boolean(isAuthenticated && user?.role === 'DEALER');
}
