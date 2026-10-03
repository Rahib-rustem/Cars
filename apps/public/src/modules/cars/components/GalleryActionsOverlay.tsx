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
      {/* biggerOnDesktop — istifadəçi: "Yadda saxla iconu mobil üçün ok dur amma desktopda
          balacadır, desktopda size bir az artıraq amma mobilə toxunmadan". Applied to both
          so they stay matching-diameter at lg+ too (see each component's own comment). */}
      <FavoriteButton carId={carId} size="md" variant="overlay" biggerOnDesktop />
      <ShareListingButton slug={shareSlug} title={shareTitle} variant="overlay" biggerOnDesktop />
    </div>
  );
}
