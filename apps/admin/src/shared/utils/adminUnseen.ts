/** localStorage-backed “seen / unseen” queues for admin sidebar badges. */

import type { DealerBusinessType } from '@cars/types';

const SEEN_BUSINESS_APPS_KEY = 'admin_seen_business_application_ids';
const SEEN_SALON_REVIEWS_KEY = 'admin_seen_salon_review_dealer_ids';
const UNSEEN_DEALERS_KEY: Record<DealerBusinessType, string> = {
  SHOWROOM: 'admin_unseen_dealer_ids_showroom',
  IMPORTER: 'admin_unseen_dealer_ids_importer',
};
export const ADMIN_UNSEEN_CHANGED_EVENT = 'admin-unseen-changed';

function readIdSet(key: string): Set<number> {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((v): v is number => typeof v === 'number' && Number.isFinite(v)));
  } catch {
    return new Set();
  }
}

function writeIdSet(key: string, ids: Set<number>) {
  localStorage.setItem(key, JSON.stringify([...ids]));
  window.dispatchEvent(new Event(ADMIN_UNSEEN_CHANGED_EVENT));
}

export function getSeenBusinessApplicationIds(): Set<number> {
  return readIdSet(SEEN_BUSINESS_APPS_KEY);
}

/** Mark a pending business application as viewed (no longer “new”). */
export function markBusinessApplicationSeen(id: number) {
  const seen = getSeenBusinessApplicationIds();
  if (seen.has(id)) return;
  seen.add(id);
  writeIdSet(SEEN_BUSINESS_APPS_KEY, seen);
}

export function countUnseenBusinessApplications(pendingIds: number[]): number {
  const seen = getSeenBusinessApplicationIds();
  return pendingIds.reduce((n, id) => (seen.has(id) ? n : n + 1), 0);
}

export function getSeenSalonReviewDealerIds(): Set<number> {
  return readIdSet(SEEN_SALON_REVIEWS_KEY);
}

/** Mark a pending salon review as viewed (clears sidebar badge for that dealer). */
export function markSalonReviewSeen(dealerId: number) {
  const seen = getSeenSalonReviewDealerIds();
  if (seen.has(dealerId)) return;
  seen.add(dealerId);
  writeIdSet(SEEN_SALON_REVIEWS_KEY, seen);
}

export function countUnseenSalonReviews(pendingDealerIds: number[]): number {
  const seen = getSeenSalonReviewDealerIds();
  // Drop seen ids that are no longer pending so the set does not grow forever.
  const pending = new Set(pendingDealerIds);
  let pruned = false;
  for (const id of [...seen]) {
    if (!pending.has(id)) {
      seen.delete(id);
      pruned = true;
    }
  }
  if (pruned) writeIdSet(SEEN_SALON_REVIEWS_KEY, seen);
  return pendingDealerIds.reduce((n, id) => (seen.has(id) ? n : n + 1), 0);
}

export function getUnseenDealerIds(businessType: DealerBusinessType): number[] {
  return [...readIdSet(UNSEEN_DEALERS_KEY[businessType])];
}

/** After approving a business application, queue the new dealer as unseen. */
export function enqueueUnseenDealer(dealerId: number, businessType: DealerBusinessType) {
  if (!Number.isFinite(dealerId)) return;
  const key = UNSEEN_DEALERS_KEY[businessType];
  const ids = readIdSet(key);
  if (ids.has(dealerId)) return;
  ids.add(dealerId);
  writeIdSet(key, ids);
}

export function markDealerSeen(dealerId: number, businessType: DealerBusinessType) {
  const key = UNSEEN_DEALERS_KEY[businessType];
  const ids = readIdSet(key);
  if (!ids.has(dealerId)) return;
  ids.delete(dealerId);
  writeIdSet(key, ids);
}

export function countUnseenDealers(businessType: DealerBusinessType): number {
  return readIdSet(UNSEEN_DEALERS_KEY[businessType]).size;
}
