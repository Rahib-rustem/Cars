'use client';

import { useEffect, useState } from 'react';
import { dashboardApi } from '@/modules/dashboard/services/dashboardApi';
import { useAuth } from '@/shared/contexts/AuthContext';
import type { DealerBusinessType } from '@cars/types';

/** businessType of the currently logged-in dealer, or null while loading / not a dealer. */
export function useDealerBusinessType(): DealerBusinessType | null {
  const { user, isSessionReady: isAuthenticated } = useAuth(); // wait for the confirmed session
  const [businessType, setBusinessType] = useState<DealerBusinessType | null>(null);

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'DEALER') {
      setBusinessType(null);
      return;
    }
    let cancelled = false;
    dashboardApi
      .getMyProfile()
      .then((dealer) => {
        if (!cancelled) setBusinessType(dealer.businessType);
      })
      .catch(() => {
        if (!cancelled) setBusinessType(null);
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, user?.role]);

  return businessType;
}
