import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setPendingModeration, selectPendingModeration } from '@/store/slices/sidebarSlice';
import { useGetModerationCountQuery } from '@/services/endpoints/cars/carsApi';
import { selectIsAuthenticated } from '@/store/slices/authSlice';
import { usePermissions } from '@/shared/hooks/usePermissions';

/**
 * Sidebar moderation badge — REST count synced on load/invalidation,
 * optimistic +/- on approve/reject, live increment via WebSocket notifications.
 */
export function useSidebarPendingCounts() {
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const { hasPermission } = usePermissions();
  const canSeeModeration = hasPermission('moderation.read');
  const pendingModeration = useAppSelector(selectPendingModeration);

  const { data: apiCount } = useGetModerationCountQuery(undefined, {
    skip: !isAuthenticated || !canSeeModeration,
    pollingInterval: 60_000,
  });

  useEffect(() => {
    if (apiCount !== undefined) {
      dispatch(setPendingModeration(apiCount));
    }
  }, [apiCount, dispatch]);

  return { pendingModeration };
}
