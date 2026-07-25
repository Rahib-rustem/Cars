'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import type { Notification } from '@cars/types';
import { dashboardApi } from '@/modules/dashboard/services/dashboardApi';
import { useNotifications } from '@/shared/contexts/NotificationsContext';

const SEEN_KEY = 'business_tab_result_seen';

function isBusinessDecisionNotification(n: Notification): boolean {
  return n.category === 'BUSINESS_APPROVED' || n.category === 'BUSINESS_REJECTED';
}

function resultKey(applicationId: number, status: string, reviewedAt: string | null | undefined): string {
  return `${applicationId}:${status}:${reviewedAt ?? ''}`;
}

/**
 * Red attention dot on account → Biznes tab after admin approve/reject.
 * Clears when the user opens the Biznes tab.
 */
export function useBusinessTabAttention() {
  const pathname = usePathname();
  const { items, markAsRead, loadList } = useNotifications();
  const [showDot, setShowDot] = useState(false);

  const unreadBusiness = useMemo(
    () => items.filter((n) => !n.read && isBusinessDecisionNotification(n)),
    [items],
  );
  const unreadIds = useMemo(() => unreadBusiness.map((n) => n.id).join(','), [unreadBusiness]);

  const clearAttention = useCallback(async () => {
    try {
      const app = await dashboardApi.getImporterApplication();
      if (app && (app.status === 'APPROVED' || app.status === 'REJECTED')) {
        localStorage.setItem(SEEN_KEY, resultKey(app.id, app.status, app.reviewedAt));
      }
    } catch { /* ignore */ }
    setShowDot(false);
    const ids = unreadIds ? unreadIds.split(',').filter(Boolean) : [];
    await Promise.all(ids.map((id) => markAsRead(id)));
  }, [markAsRead, unreadIds]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    let cancelled = false;

    async function sync() {
      if (unreadBusiness.length > 0) {
        if (!cancelled) setShowDot(true);
        return;
      }
      try {
        const app = await dashboardApi.getImporterApplication();
        if (cancelled || !app) {
          if (!cancelled) setShowDot(false);
          return;
        }
        if (app.status !== 'APPROVED' && app.status !== 'REJECTED') {
          setShowDot(false);
          return;
        }
        const seen = localStorage.getItem(SEEN_KEY);
        const key = resultKey(app.id, app.status, app.reviewedAt);
        setShowDot(seen !== key);
      } catch {
        if (!cancelled) setShowDot(false);
      }
    }

    void sync();
    return () => { cancelled = true; };
  }, [unreadBusiness.length, pathname]);

  useEffect(() => {
    if (!pathname.startsWith('/account/business') || !showDot) return;
    void clearAttention();
  }, [pathname, showDot, clearAttention]);

  return { showDot, clearAttention };
}
