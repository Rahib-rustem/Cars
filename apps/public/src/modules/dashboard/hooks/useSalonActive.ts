'use client';

import { useEffect, useState } from 'react';
import { dashboardApi } from '@/modules/dashboard/services/dashboardApi';
import { useAuth } from '@/shared/contexts/AuthContext';

/** Sifarişlə is only for active verified salons. */
export function useSalonActive(): boolean {
  const { user, isSessionReady: isAuthenticated } = useAuth(); // wait for the confirmed session
  const [active, setActive] = useState(false);
  const isDealer = user?.role === 'DEALER';

  useEffect(() => {
    if (!isAuthenticated || !isDealer) {
      setActive(false);
      return;
    }

    let cancelled = false;
    dashboardApi
      .getSalon()
      .then((salon) => {
        if (!cancelled) setActive(salon.salonStatus === 'ACTIVE');
      })
      .catch(() => {
        if (!cancelled) setActive(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, isDealer]);

  return active;
}
