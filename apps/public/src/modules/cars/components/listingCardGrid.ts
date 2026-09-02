/**
 * Listing-card grid used on /elanlar and SEO hub pages (make / model / year / city).
 * Two compact cards on mobile; four from `lg` up.
 *
 * Do not use `sm:grid-cols-2` without a mobile `grid-cols-2` — CSS Grid defaults
 * to one column below the sm breakpoint, which made hub pages show a single
 * full-width card per row.
 */
export const LISTING_CARD_GRID_CLASS =
  'grid list-none grid-cols-2 gap-3 p-0 lg:grid-cols-4';
