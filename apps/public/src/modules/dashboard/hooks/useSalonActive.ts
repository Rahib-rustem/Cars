'use client';

import { useEffect, useState } from 'react';
import { dashboardApi } from '@/modules/dashboard/services/dashboardApi';

/** turbo.az: Sifarişlə is only for active verified salons. */
export function useSalonActive(): boolean {
  const [active, setActive] = useState(false);

  useEffect(() => {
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
  }, []);

  return active;
}
