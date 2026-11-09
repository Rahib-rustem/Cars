/** Dealer dashboard — additional types not in the main index */

/** Filter tabs on My Listings page */
export enum MyListingsFilter {
  ALL            = '',
  DRAFT          = 'DRAFT',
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

/** One cell of one bulk-import row that cannot become a listing. `code` → `dash.import.err.*`. */
export interface ImportRowError {
  column?: string;
  code: string;
  value?: string;
  suggestion?: string;
}

/** POST /dashboard/import/preview — nothing is created yet. */
export interface ImportPreview {
  /** Confirm with this within 30 minutes; null when no row is usable. */
  previewToken: string | null;
  okCount: number;
  errorCount: number;
  rows: { row: number; ok: boolean; summary?: string; errors?: ImportRowError[] }[];
}

/** POST /dashboard/import/commit — one draft per usable row. */
export interface ImportCommitResult {
  createdCount: number;
  failedCount: number;
  rows: { row: number; carId?: number; errorCode?: string }[];
}

export type BulkListingAction = 'MARK_SOLD' | 'BUMP' | 'CHANGE_PRICE' | 'DELETE';

export interface BulkListingRequest {
  action: BulkListingAction;
  ids: number[];
  price?: { mode: 'PERCENT' | 'AMOUNT'; value: number };
}

export interface BulkListingResult {
  okCount: number;
  failedCount: number;
  results: { id: number; ok: boolean; errorCode?: string; params?: Record<string, unknown>; newPrice?: number }[];
}

export type DealerTeamRole = 'OWNER' | 'MANAGER' | 'STAFF';

export interface TeamMember { userId: number; name: string; phone: string; role: DealerTeamRole; joinedAt: string | null }
export interface TeamInvitation { id: number; phone: string; role: DealerTeamRole; smsSent: boolean; expiresAt: string; createdAt: string }
/** GET /dashboard/team — `myRole` decides which buttons this person gets. */
export interface DealerTeam { myRole: DealerTeamRole; maxMembers: number; members: TeamMember[]; invitations: TeamInvitation[] }
/** An invitation waiting for the signed-in user. */
export interface MyTeamInvitation { id: number; dealerId: number; salonName: string; role: DealerTeamRole; expiresAt: string }

