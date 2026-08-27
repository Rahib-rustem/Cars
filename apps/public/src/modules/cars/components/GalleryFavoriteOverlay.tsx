'use client';

import { FavoriteButton } from '@/modules/favorites/components/FavoriteButton';

/** Mobile web only — favorite on the photo, top-right (where the listing ID
 * chip used to sit). Desktop keeps the heart next to the price. */
export function GalleryFavoriteOverlay({ carId }: { carId: number }) {
  return (
    <div className="absolute right-2 top-2 z-20 lg:hidden">
      <FavoriteButton carId={carId} size="md" variant="overlay" />
    </div>
  );
}
