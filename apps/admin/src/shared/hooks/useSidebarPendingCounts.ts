import { useCallback, useEffect } from 'react';
import type { DealerBusinessType } from '@cars/types';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  setPendingModeration,
  setUnseenBusinessApplications,
  setUnseenSalonReviews,
  setUnseenShowroomDealers,
  setUnseenImporterDealers,
  selectPendingModeration,
  selectUnseenBusinessApplications,
  selectUnseenSalonReviews,
  selectUnseenShowroomDealers,
  selectUnseenImporterDealers,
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
  countUnseenDealers,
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
  const unseenShowroomDealers = useAppSelector(selectUnseenShowroomDealers);
  const unseenImporterDealers = useAppSelector(selectUnseenImporterDealers);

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
    dispatch(setUnseenShowroomDealers(countUnseenDealers('SHOWROOM')));
    dispatch(setUnseenImporterDealers(countUnseenDealers('IMPORTER')));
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

  const markDealerAsSeen = useCallback((dealerId: number, businessType: DealerBusinessType) => {
    markDealerSeen(dealerId, businessType);
  }, []);

  const markSalonReviewAsSeen = useCallback((dealerId: number) => {
    markSalonReviewSeen(dealerId);
  }, []);

  const queueNewDealer = useCallback((dealerId: number, businessType: DealerBusinessType) => {
    enqueueUnseenDealer(dealerId, businessType);
  }, []);

  return {
    pendingModeration,
    unseenBusinessApplications,
    unseenSalonReviews,
    unseenShowroomDealers,
    unseenImporterDealers,
    markBusinessAppSeen,
    markDealerAsSeen,
    markSalonReviewAsSeen,
    queueNewDealer,
  };
}
