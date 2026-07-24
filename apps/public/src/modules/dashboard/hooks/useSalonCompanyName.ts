'use client';

import { useEffect, useState } from 'react';
import { dashboardApi } from '@/modules/dashboard/services/dashboardApi';
import { useAuth } from '@/shared/contexts/AuthContext';

/** Published (or pending) salon company name for the logged-in dealer. */
export function useSalonCompanyName(enabled = true): string | null {
  const { user, isAuthenticated } = useAuth();
  const [name, setName] = useState<string | null>(null);
  const isDealer = user?.role === 'DEALER';

  useEffect(() => {
    if (!enabled || !isAuthenticated || !isDealer) {
      setName(null);
      return;
    }
    let cancelled = false;
    dashboardApi
      .getSalon()
      .then((salon) => {
        if (cancelled) return;
        const fromPublished = salon.published?.companyName?.trim();
        const fromPending = salon.pending?.companyName?.trim();
        setName(fromPublished || fromPending || null);
      })
      .catch(() => {
        if (!cancelled) setName(null);
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, isAuthenticated, isDealer]);

  return name;
}
