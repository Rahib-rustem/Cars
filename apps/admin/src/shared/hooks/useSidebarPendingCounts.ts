import { useCallback, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  setPendingModeration,
  setUnseenBusinessApplications,
  setUnseenSalonReviews,
  selectPendingModeration,
  selectUnseenBusinessApplications,
  selectUnseenSalonReviews,
} from '@/store/slices/sidebarSlice';
import { useGetModerationCountQuery } from '@/services/endpoints/cars/carsApi';
import {
  useGetImporterApplicationsCountQuery,
  useGetSalonReviewsCountQuery,
} from '@/services/endpoints/dealers/dealersApi';
import { selectIsAuthenticated } from '@/store/slices/authSlice';
import { usePermissions } from '@/shared/hooks/usePermissions';
import {
  ADMIN_UNSEEN_CHANGED_EVENT,
  countUnseenBusinessApplications,
  countUnseenSalonReviews,
  enqueueUnseenDealer,
  markBusinessApplicationSeen,
  markDealerSeen,
  markSalonReviewSeen,
} from '@/shared/utils/adminUnseen';

/**
 * Sidebar badges — moderation pending count + unseen business apps / salon reviews.
 * “New” counts drop when an item is opened (seen).
 */
export function useSidebarPendingCounts() {
  const dispatch = useAppDispatch();
  const isAuthenticated = useAppSelector(selectIsAuthenticated);
  const { hasPermission } = usePermissions();
  const canSeeModeration = hasPermission('moderation.read');
  const canSeeDealers = hasPermission('dealers.read');
  const pendingModeration = useAppSelector(selectPendingModeration);
  const unseenBusinessApplications = useAppSelector(selectUnseenBusinessApplications);
  const unseenSalonReviews = useAppSelector(selectUnseenSalonReviews);

  const { data: apiCount } = useGetModerationCountQuery(undefined, {
    skip: !isAuthenticated || !canSeeModeration,
    pollingInterval: 60_000,
  });

  const { data: businessPending } = useGetImporterApplicationsCountQuery(undefined, {
    skip: !isAuthenticated || !canSeeDealers,
    pollingInterval: 60_000,
  });

  const { data: salonPending } = useGetSalonReviewsCountQuery(undefined, {
    skip: !isAuthenticated || !canSeeDealers,
    pollingInterval: 60_000,
  });

  const syncUnseen = useCallback(() => {
    dispatch(setUnseenBusinessApplications(
      countUnseenBusinessApplications(businessPending?.ids ?? []),
    ));
    dispatch(setUnseenSalonReviews(
      countUnseenSalonReviews(salonPending?.ids ?? []),
    ));
  }, [businessPending?.ids, salonPending?.ids, dispatch]);

  useEffect(() => {
    if (apiCount !== undefined) {
      dispatch(setPendingModeration(apiCount));
    }
  }, [apiCount, dispatch]);

  useEffect(() => {
    syncUnseen();
  }, [syncUnseen]);

  useEffect(() => {
    const onChange = () => syncUnseen();
    window.addEventListener(ADMIN_UNSEEN_CHANGED_EVENT, onChange);
    return () => window.removeEventListener(ADMIN_UNSEEN_CHANGED_EVENT, onChange);
  }, [syncUnseen]);

  const markBusinessAppSeen = useCallback((id: number) => {
    markBusinessApplicationSeen(id);
  }, []);

  const markDealerAsSeen = useCallback((dealerId: number) => {
    markDealerSeen(dealerId);
  }, []);

  const markSalonReviewAsSeen = useCallback((dealerId: number) => {
    markSalonReviewSeen(dealerId);
  }, []);

  const queueNewDealer = useCallback((dealerId: number) => {
    enqueueUnseenDealer(dealerId);
  }, []);

  return {
    pendingModeration,
    unseenBusinessApplications,
    unseenSalonReviews,
    markBusinessAppSeen,
    markDealerAsSeen,
    markSalonReviewAsSeen,
    queueNewDealer,
  };
}
