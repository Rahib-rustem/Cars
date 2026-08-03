'use client';

import { useState } from 'react';
import { useAuth } from '@/shared/contexts/AuthContext';
import { BumpListingButton } from '@/shared/components/BumpListingButton';

interface OwnListingBumpCardProps {
  carId: number;
  createdAt: string;
  bumpedAt: string | null;
  dealerId?: number | null;
  ownerId?: number | null;
}

/** Shows the bump control on a listing's own detail page, but only to whoever owns it —
 * same ownership check as ContactSellerSection (which hides itself for the same case). */
export function OwnListingBumpCard({ carId, createdAt, bumpedAt, dealerId, ownerId }: OwnListingBumpCardProps) {
  const { user, authHint } = useAuth();
  const [currentBumpedAt, setCurrentBumpedAt] = useState(bumpedAt);

  const isOwnListing =
    Boolean(user) &&
    ((dealerId != null && user?.dealerId != null && user.dealerId === dealerId) ||
      (ownerId != null && user?.id === ownerId));

  // See the matching comment in ContactSellerSection — gates on the cached-profile restore
  // (synchronous, pre-paint) rather than full network-validated isLoading (which is slower
  // and was leaving a visible empty gap where this card should be right after the skeleton).
  const authPending = authHint && !user;
  if (authPending || !isOwnListing) return null;

  return (
    <BumpListingButton
      carId={carId}
      createdAt={createdAt}
      bumpedAt={currentBumpedAt}
      onBumped={setCurrentBumpedAt}
    />
  );
}
