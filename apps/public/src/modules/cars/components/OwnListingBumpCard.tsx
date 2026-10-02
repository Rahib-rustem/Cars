'use client';

import { useState } from 'react';
import type { CarStatus } from '@cars/types';
import { Skeleton } from '@/design-system';
import { useAuth } from '@/shared/contexts/AuthContext';
import { BumpListingButton } from '@/shared/components/BumpListingButton';

interface OwnListingBumpCardProps {
  carId: number;
  createdAt: string;
  bumpedAt: string | null;
  status: CarStatus;
  dealerId?: number | null;
  ownerId?: number | null;
}

/** Shows the bump control on a listing's own detail page, but only to whoever owns it —
 * same ownership check as ContactSellerSection (which hides itself for the same case). */
export function OwnListingBumpCard({ carId, createdAt, bumpedAt, status, dealerId, ownerId }: OwnListingBumpCardProps) {
  const { user, authHint } = useAuth();
  const [currentBumpedAt, setCurrentBumpedAt] = useState(bumpedAt);

  const isOwnListing =
    Boolean(user) &&
    ((dealerId != null && user?.dealerId != null && user.dealerId === dealerId) ||
      (ownerId != null && user?.id === ownerId));

  // See the matching comment in ContactSellerSection — gates on the cached-profile restore
  // (synchronous, pre-paint) rather than full network-validated isLoading (which is slower
  // and was leaving a visible empty gap where this card should be right after the skeleton).
  // While pending we don't yet know if this viewer owns the listing, so a same-shaped
  // skeleton avoids a bare card popping in fully-formed once resolved.
  const authPending = authHint && !user;
  if (authPending) {
    return (
      <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-card">
        <div className="flex items-center gap-2">
          <Skeleton className="h-4 w-4 rounded" />
          <Skeleton className="h-4 w-32" />
        </div>
        <Skeleton className="mt-2 h-3 w-full" />
        <Skeleton className="mt-3 h-9 w-full rounded-lg" />
      </div>
    );
  }
  if (!isOwnListing) return null;

  return (
    <BumpListingButton
      carId={carId}
      createdAt={createdAt}
      bumpedAt={currentBumpedAt}
      onBumped={setCurrentBumpedAt}
      mode={status === 'EXPIRED' ? 'reactivate' : 'bump'}
    />
  );
}
