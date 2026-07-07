import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setPendingModeration, selectPendingModeration } from '@/store/slices/sidebarSlice';
import { useGetModerationCountQuery } from '@/services/endpoints/cars/carsApi';
import { selectIsAuthenticated } from '@/store/slices/authSlice';

/**
 * Sidebar moderation badge — REST count synced on load/invalidation,
 * optimistic +/- on approve/reject, live increment via WebSocket notifications.
 */
export function useSidebarPendingCounts() {
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const pendingModeration = useAppSelector(selectPendingModeration);

  const { data: apiCount } = useGetModerationCountQuery(undefined, {
    skip: !isAuthenticated,
    pollingInterval: 60_000,
  });

  useEffect(() => {
    if (apiCount !== undefined) {
      dispatch(setPendingModeration(apiCount));
    }
  }, [apiCount, dispatch]);

  return { pendingModeration };
}
