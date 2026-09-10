'use client';

import { ReportListingButton } from './ReportListingButton';

interface ListingDetailActionsProps {
  carId: number;
}

/** Secondary listing-detail actions in the price card. Share lives on the gallery
 *  photo now (see GalleryActionsOverlay), matching the mobile app. */
export function ListingDetailActions({ carId }: ListingDetailActionsProps) {
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2">
      <ReportListingButton carId={carId} />
    </div>
  );
}
