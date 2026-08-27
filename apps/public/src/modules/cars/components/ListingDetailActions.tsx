'use client';

import { FavoriteButton } from '@/modules/favorites/components/FavoriteButton';
import { ShareListingButton } from './ShareListingButton';
// TODO: re-enable once SMS/OTP is production-ready — the report flow's guest
// path depends on it. See ReportListingButton / ReportListingModal.
// import { ReportListingButton } from './ReportListingButton';

interface ListingDetailActionsProps {
  carId: number;
  slug: string;
  title: string;
}

export function ListingDetailActions({ carId, slug, title }: ListingDetailActionsProps) {
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2">
      {/* Mobile: the heart sits on the photo (GalleryFavoriteOverlay). */}
      <FavoriteButton carId={carId} className="hidden lg:inline-flex" />
      <ShareListingButton title={title} slug={slug} />
      {/* <ReportListingButton carId={carId} /> */}
    </div>
  );
}
