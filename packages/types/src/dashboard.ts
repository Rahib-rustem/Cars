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

/** Dealer dashboard KPI stats */
export interface DealerStats {
  activeListings:      number;
  pendingListings:     number;
  totalViews:          number;
  inquiriesThisMonth:  number;
}
