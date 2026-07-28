'use client';

import { FavoriteButton } from '@/modules/favorites/components/FavoriteButton';
import { ShareListingButton } from './ShareListingButton';
import { ReportListingButton } from './ReportListingButton';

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
      <ReportListingButton slug={slug} />
    </div>
  );
}
