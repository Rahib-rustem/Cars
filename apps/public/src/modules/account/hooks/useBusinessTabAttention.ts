'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import type { Notification } from '@cars/types';
import { dashboardApi } from '@/modules/dashboard/services/dashboardApi';
import { useNotifications } from '@/shared/contexts/NotificationsContext';

const SEEN_KEY = 'business_tab_result_seen';

export type BusinessTabBadgeKind = 'pending' | 'decision';

export interface ApplicationBadgeInput {
  id: number;
  status: string;
  reviewedAt?: string | null;
}

function isBusinessDecisionNotification(n: Notification): boolean {
  return n.category === 'BUSINESS_APPROVED' || n.category === 'BUSINESS_REJECTED';
}

export function resultKey(applicationId: number, status: string, reviewedAt: string | null | undefined): string {
  return `${applicationId}:${status}:${reviewedAt ?? ''}`;
}

/** Pure badge rules — pending stays visible (informational); a decision badge clears after the tab is opened. */
export function businessTabBadgeKind(input: {
  application: ApplicationBadgeInput | null;
  unreadDecisionCount: number;
  seenKey: string | null;
}): BusinessTabBadgeKind | null {
  if (input.unreadDecisionCount > 0) return 'decision';
  if (!input.application) return null;
  if (input.application.status === 'PENDING') return 'pending';
  if (input.application.status === 'APPROVED' || input.application.status === 'REJECTED') {
    const key = resultKey(input.application.id, input.application.status, input.application.reviewedAt);
    return input.seenKey !== key ? 'decision' : null;
  }
  return null;
}

/**
 * Attention on account → Biznes tab: amber "1" while a PENDING application exists,
 * and again after admin approve/reject until the user opens the tab.
 */
export function useBusinessTabAttention() {
  const pathname = usePathname();
  const { items, markAsRead, loadList } = useNotifications();
  const [kind, setKind] = useState<BusinessTabBadgeKind | null>(null);

  const unreadBusiness = useMemo(
    () => items.filter((n) => !n.read && isBusinessDecisionNotification(n)),
    [items],
  );
  const unreadIds = useMemo(() => unreadBusiness.map((n) => n.id).join(','), [unreadBusiness]);

  const sync = useCallback(async (cancelled?: { current: boolean }) => {
    try {
      const app = await dashboardApi.getImporterApplication();
      if (cancelled?.current) return;
      const seen = typeof window === 'undefined' ? null : localStorage.getItem(SEEN_KEY);
      setKind(businessTabBadgeKind({
        application: app,
        unreadDecisionCount: unreadBusiness.length,
        seenKey: seen,
      }));
    } catch {
      if (cancelled?.current) return;
      setKind(unreadBusiness.length > 0 ? 'decision' : null);
    }
  }, [unreadBusiness.length]);

  const clearDecisionAttention = useCallback(async () => {
    try {
      const app = await dashboardApi.getImporterApplication();
      if (app && (app.status === 'APPROVED' || app.status === 'REJECTED')) {
        localStorage.setItem(SEEN_KEY, resultKey(app.id, app.status, app.reviewedAt));
      }
    } catch { /* ignore */ }
    const ids = unreadIds ? unreadIds.split(',').filter(Boolean) : [];
    await Promise.all(ids.map((id) => markAsRead(id)));
    await sync();
  }, [markAsRead, unreadIds, sync]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  useEffect(() => {
    const cancelled = { current: false };
    void sync(cancelled);
    return () => { cancelled.current = true; };
  }, [sync, pathname]);

  useEffect(() => {
    if (!pathname.startsWith('/account/business') || kind !== 'decision') return;
    void clearDecisionAttention();
  }, [pathname, kind, clearDecisionAttention]);

  return { showBadge: kind != null, kind };
}
