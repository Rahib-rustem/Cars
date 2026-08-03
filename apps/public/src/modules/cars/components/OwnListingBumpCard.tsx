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
  const { user, isLoading: authLoading } = useAuth();
  const [currentBumpedAt, setCurrentBumpedAt] = useState(bumpedAt);

  const isOwnListing =
    Boolean(user) &&
    ((dealerId != null && user?.dealerId != null && user.dealerId === dealerId) ||
      (ownerId != null && user?.id === ownerId));

  // Same auth-bootstrap guard as ContactSellerSection — avoids popping in right after the
  // page settles (and, together with that guard, avoids the two cards swapping visibly).
  if (authLoading || !isOwnListing) return null;

  return (
    <BumpListingButton
      carId={carId}
      createdAt={createdAt}
      bumpedAt={currentBumpedAt}
      onBumped={setCurrentBumpedAt}
    />
  );
}
