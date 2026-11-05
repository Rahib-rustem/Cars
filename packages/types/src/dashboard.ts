/** Dealer dashboard — additional types not in the main index */

/** Filter tabs on My Listings page */
export enum MyListingsFilter {
  ALL            = '',
  ACTIVE         = 'ACTIVE',
  PENDING_REVIEW = 'PENDING_REVIEW',
  REJECTED       = 'REJECTED',
  SOLD           = 'SOLD',
  ARCHIVED       = 'ARCHIVED',
  EXPIRED        = 'EXPIRED',
}

/** Create-listing multi-step form steps */
export enum CreateListingStep {
  DETAILS = 1,
  MEDIA   = 2,
  REVIEW  = 3,
}

/** Inquiry read-state filter */
export enum InquiryFilter {
  ALL    = 'ALL',
  UNREAD = 'UNREAD',
  READ   = 'READ',
}

/** Views, phone reveals, favorites and inquiries over one window (Baku days). */
export interface ListingStatsTotals {
  views:        number;
  phoneReveals: number;
  favorites:    number;
  inquiries:    number;
}

export type DealerStatsPeriod = '7d' | '30d';

/** Dealer dashboard KPI stats */
export interface DealerStats {
  activeListings:      number;
  pendingListings:     number;
  totalViews:          number;
  inquiriesThisMonth:  number;
  /** Window `current` covers, ending today. */
  period:   DealerStatsPeriod;
  current:  ListingStatsTotals;
  /** The same-length window just before `current`. */
  previous: ListingStatsTotals;
}

/** One Baku day of a listing's activity. */
export interface ListingDayStats extends ListingStatsTotals {
  day: string;
}

/** GET /dashboard/listings/{id}/stats — every day in [from, to] is present. */
export interface ListingDailyStats {
  carId:  number;
  /** "Make Model Year" */
  carTitle: string;
  from:   string;
  to:     string;
  days:   ListingDayStats[];
  totals: ListingStatsTotals;
}
