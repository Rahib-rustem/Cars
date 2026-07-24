'use client';

import { useEffect, useState } from 'react';
import { dashboardApi } from '@/modules/dashboard/services/dashboardApi';
import { useAuth } from '@/shared/contexts/AuthContext';

/** Sifarişlə is only available for an admin-authorized make. */
export function useOrderListingEligible(make: string): boolean {
  const { user, isAuthenticated } = useAuth();
  const [eligibleMakes, setEligibleMakes] = useState<string[]>([]);

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'DEALER') {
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

  return eligibleMakes.some(
    (eligibleMake) => eligibleMake.trim().toLowerCase() === make.trim().toLowerCase(),
  );
}
