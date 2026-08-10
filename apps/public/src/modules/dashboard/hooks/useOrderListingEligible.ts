'use client';

import { useEffect, useState } from 'react';
import { PUBLIC_ORDER_LISTINGS_ENABLED } from '@cars/shared/product';
import { dashboardApi } from '@/modules/dashboard/services/dashboardApi';
import { useAuth } from '@/shared/contexts/AuthContext';
import type { OrderListingEligibility } from '@cars/types';

/** Sifarişlə eligibility (and the product flag is on): a Showroom chooses Salon vs. Sifarişlə
 * freely per listing (allMakesEligible) — an Importer stays restricted to its approved-brands
 * list, since it's genuinely tied to the specific brands it's approved to import. */
export function useOrderListingEligible(make: string): boolean {
  const { user, isAuthenticated } = useAuth();
  const [eligibility, setEligibility] = useState<OrderListingEligibility>({
    allMakesEligible: false,
    makes: [],
  });

  useEffect(() => {
    if (!PUBLIC_ORDER_LISTINGS_ENABLED || !isAuthenticated || user?.role !== 'DEALER') {
      setEligibility({ allMakesEligible: false, makes: [] });
      return;
    }
    let cancelled = false;
    dashboardApi
      .getOrderEligibleMakes()
      .then((result) => {
        if (!cancelled) setEligibility(result);
      })
      .catch(() => {
        if (!cancelled) setEligibility({ allMakesEligible: false, makes: [] });
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, user?.role]);

  if (!PUBLIC_ORDER_LISTINGS_ENABLED) return false;
  if (eligibility.allMakesEligible) return true;

  return eligibility.makes.some(
    (eligibleMake) => eligibleMake.trim().toLowerCase() === make.trim().toLowerCase(),
  );
}
