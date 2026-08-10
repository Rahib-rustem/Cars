'use client';

import { useEffect, useState } from 'react';
import { PUBLIC_ORDER_LISTINGS_ENABLED } from '@cars/shared/product';
import { dashboardApi } from '@/modules/dashboard/services/dashboardApi';
import { useAuth } from '@/shared/contexts/AuthContext';

/** Sifarişlə is only available for an admin-authorized make (and when the product flag is on) —
 * true for both a Showroom and an Importer alike; see CarService#validateByOrderListing. */
export function useOrderListingEligible(make: string): boolean {
  const { user, isAuthenticated } = useAuth();
  const [eligibleMakes, setEligibleMakes] = useState<string[]>([]);

  useEffect(() => {
    if (!PUBLIC_ORDER_LISTINGS_ENABLED || !isAuthenticated || user?.role !== 'DEALER') {
      setEligibleMakes([]);
      return;
    }
    let cancelled = false;
    dashboardApi
      .getOrderEligibleMakes()
      .then((makes) => {
        if (!cancelled) setEligibleMakes(makes);
      })
      .catch(() => {
        if (!cancelled) setEligibleMakes([]);
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, user?.role]);

  if (!PUBLIC_ORDER_LISTINGS_ENABLED) return false;

  return eligibleMakes.some(
    (eligibleMake) => eligibleMake.trim().toLowerCase() === make.trim().toLowerCase(),
  );
}
