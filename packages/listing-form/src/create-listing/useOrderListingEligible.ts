'use client';

import { PUBLIC_ORDER_LISTINGS_ENABLED } from '@cars/shared/product';
import { useListingFormEnv } from '../env/ListingFormEnv';

/**
 * Any live dealer may tick Sifarişlə on a listing. Private sellers cannot. Moved from
 * apps/public/src/modules/dashboard/hooks (2026-11-25); the session now comes from the form's env.
 * An app may decide instead through `env.orderListingEligible` (the admin panel: a salon is selected).
 *
 * @returns True when the order-listing feature is on and the app's rule (default: a signed-in
 *   dealer) allows it.
 *
 * @example
 * const orderEligible = useOrderListingEligible(); // false for a buyer or a guest
 */
export function useOrderListingEligible(): boolean {
  const { auth, orderListingEligible } = useListingFormEnv();
  if (!PUBLIC_ORDER_LISTINGS_ENABLED) return false;
  if (orderListingEligible !== undefined) return orderListingEligible;
  return Boolean(auth.isAuthenticated && auth.user?.role === 'DEALER');
}
