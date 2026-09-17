'use client';

import { FavoriteButton } from '@/modules/favorites/components/FavoriteButton';
import { ShareListingButton } from './ShareListingButton';

interface Props {
  carId: number;
  shareSlug: string;
  shareTitle: string;
}

/** Favorite + share as matching-diameter white circular chips on the photo's top-right at
 *  every web breakpoint — save first, share outermost (closest to the corner) — same
 *  placement and order as the mobile app's detail screen (_GalleryActionSurface). */
export function GalleryActionsOverlay({ carId, shareSlug, shareTitle }: Props) {
  return (
    <div className="absolute right-2 top-2 z-20 flex items-center gap-1.5">
      <FavoriteButton carId={carId} size="md" variant="overlay" />
      <ShareListingButton slug={shareSlug} title={shareTitle} variant="overlay" />
    </div>
  );
}
