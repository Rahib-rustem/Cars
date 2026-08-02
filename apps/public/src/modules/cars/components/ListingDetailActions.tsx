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
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <FavoriteButton carId={carId} />
      <ShareListingButton title={title} slug={slug} />
      {/* <ReportListingButton carId={carId} /> */}
    </div>
  );
}
