'use client';

import { FavoriteButton } from '@/modules/favorites/components/FavoriteButton';

/** Favorite action on the photo's top-right at every web breakpoint. */
export function GalleryFavoriteOverlay({ carId }: { carId: number }) {
  return (
    <div className="absolute right-2 top-2 z-20">
      <FavoriteButton carId={carId} size="md" variant="overlay" />
    </div>
  );
}
