export * from './dashboard';
import type { ListingStatsTotals } from './dashboard';
export * from './vehicle';
export * from './content';

// ─────────────────────────────────────────────
// UI State Enums
// ─────────────────────────────────────────────

/** General async operation status — use instead of string literals 'idle'|'loading'|... */
export enum AsyncStatus {
  IDLE    = 'IDLE',
  LOADING = 'LOADING',
  SUCCESS = 'SUCCESS',
  ERROR   = 'ERROR',
}

/** Login screen tab */
export enum LoginTab {
  BUYER  = 'BUYER',
  DEALER = 'DEALER',
}

/** Phone OTP flow step */
export enum OtpStep {
  PHONE = 'PHONE',
  OTP   = 'OTP',
}

/** Admin dealer list filter by business type */
export enum DealerListFilter {
  ALL = 'ALL',
  SHOWROOM = 'SHOWROOM',
  IMPORTER = 'IMPORTER',
}

/** Admin dealer verification filter */
export enum DealerVerificationFilter {
  ALL        = 'ALL',
  VERIFIED   = 'VERIFIED',
  UNVERIFIED = 'UNVERIFIED',
}

// ─────────────────────────────────────────────
// Domain Enums (mirror backend Java enums)
// ─────────────────────────────────────────────

export type Role = 'BUYER' | 'DEALER' | 'ADMIN';

/** DRAFT: a dealer's bulk-import draft — owner-only, never public (2026-11-05). */
export type CarStatus = 'DRAFT' | 'PENDING_REVIEW' | 'ACTIVE' | 'SOLD' | 'REJECTED' | 'ARCHIVED' | 'EXPIRED';

export type FuelType = 'GASOLINE' | 'DIESEL' | 'ELECTRIC' | 'HYBRID' | 'PLUG_IN_HYBRID' | 'LPG' | 'CNG';

export type Transmission = 'MANUAL' | 'AUTOMATIC' | 'CVT' | 'SEMI_AUTOMATIC';

export type CarCondition = 'NEW' | 'USED' | 'CERTIFIED_PRE_OWNED';

export type PriceCurrency = 'AZN' | 'USD' | 'EUR';

/** Display preference for mileage; stored value is always kilometres. */
export type MileageUnit = 'km' | 'mi';

export type PriceBadge = 'GREAT_DEAL' | 'GOOD_PRICE' | 'FAIR' | 'HIGH_PRICE' | 'OVERPRICED' | 'INSUFFICIENT_DATA';

export type DealerTier = 'TIER_1' | 'TIER_2';
export type DealerBrandAuthorizationStatus = 'PENDING' | 'ACTIVE' | 'REVOKED';
export type DealerBusinessType = 'SHOWROOM';
export type DealerBrandAuthorizationType = 'OFFICIAL_REPRESENTATIVE' | 'ORDER_LISTING';
export type BusinessApplicationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type SalonStatus = 'NONE' | 'DRAFT' | 'PENDING_REVIEW' | 'READY' | 'ACTIVE';

export type ProfileChangeStatus = 'NONE' | 'PENDING' | 'REJECTED';

export type NotificationType = 'INFO' | 'SUCCESS' | 'WARNING' | 'ERROR';

export type NotificationCategory =
  | 'CAR_APPROVED'
  | 'CAR_REJECTED'
  | 'CAR_SOLD'
  | 'INQUIRY_RECEIVED'
  | 'INQUIRY_REPLIED'
  | 'DEALER_VERIFIED'
  | 'DEALER_VERIFICATION_REJECTED'
  | 'DEALER_DISABLED'
  | 'SYSTEM'
  | 'MODERATION'
  | 'LISTING_SUBMITTED'
  | 'BUSINESS_APPROVED'
  | 'BUSINESS_REJECTED'
  | 'CUSTOMS_RATE_CHANGE'
  | 'WEEKLY_REPORT'
  | 'LISTING_DRAFT_EXPIRING'
  | 'TEAM_INVITATION';

export type MediaType = 'IMAGE' | 'VIDEO';

/** One row of the government customs calculator's breakdown, e.g. { code: '32', name: 'ƏDV', value: 6233.4 } (AZN). */
export interface CustomsDutyLineItem {
  code: string;
  /** Azerbaijani label as returned by the government; translate via `customs.line.<code>` where available. */
  name: string;
  value: number;
}

/** Response of POST /customs/preview and /customs/calculate. All money in AZN. */
export interface CustomsDutyEstimate {
  totalAzn: number;
  /** Customs value the duties are based on (price converted to AZN by the government). */
  customsValueAzn: number;
  usdCourse: number;
  lineItems: CustomsDutyLineItem[];
  calculatedAt: string;
  /** True when the manufacture date was approximated from the model year — show as an estimate. */
  approximateYear: boolean;
}

/** Body of POST /customs/preview and /customs/calculate. engineSize in cc (optional only for ELECTRIC). */
export interface CustomsDutyRequest {
  fuelType: FuelType;
  engineSize?: number | null;
  year: number;
  price: number;
  priceCurrency?: PriceCurrency;
  /**
   * Made in and shipped from: OTHER (default — import duty applies) or FREE_TRADE (a CIS
   * free-trade country: Russia, Georgia, Ukraine, Kazakhstan, … — import duty is 0).
   */
  origin?: CustomsOrigin | null;
}

export type CustomsOrigin = 'OTHER' | 'FREE_TRADE';

// ─────────────────────────────────────────────
// API Pagination
// ─────────────────────────────────────────────

export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;       // current page (0-based)
  size: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

// ─────────────────────────────────────────────
// Auth
// ─────────────────────────────────────────────

export interface AuthResponse {
  /** @deprecated JWT is HttpOnly cookie only; omitted by API */
  token?: string;
  userId: number;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string | null;
  role: Role;
  dealerId: number | null;
  /** Present for ADMIN role */
  isSuperAdmin?: boolean;
  permissions?: string[];
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AdminRegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone: string;
  /** Required when setup status says requiresBootstrapSecret. */
  bootstrapSecret?: string;
}

export interface AdminSetupStatus {
  registrationAllowed: boolean;
  requiresBootstrapSecret: boolean;
}

export interface OtpSendRequest {
  phone: string;
}

export interface OtpSendResponse {
  message: string;
  /** OTP code — present in dev when backend exposes it (app.otp.expose-code-in-response). */
  code?: string;
}

export interface OtpVerifyRequest {
  phone: string;
  code: string;
}

// ─────────────────────────────────────────────
// Car Media
// ─────────────────────────────────────────────

export interface CarMediaItem {
  id: number;
  url: string;
  mediaType: MediaType;
  isPrimary: boolean;
  displayOrder: number;
  /** Natural pixel size, known at upload time. Absent for rows predating this field. */
  width?: number;
  height?: number;
}

// ─────────────────────────────────────────────
// Car
// ─────────────────────────────────────────────

export interface Car {
  id: number;
  make: string;
  model: string;
  year: number;
  price: number;
  /** Defaults to AZN for older API payloads. */
  priceCurrency?: PriceCurrency;
  mileage: number;
  /** Defaults to km for older API payloads. */
  mileageUnit?: MileageUnit;
  color: string;
  fuelType: FuelType;
  transmission: Transmission;
  condition: CarCondition;
  status: CarStatus;
  bodyType: string | null;
  generationId: string | null;
  modificationId: string | null;
  /** Resolved from vehicle catalog on detail endpoints. */
  generationName?: string | null;
  modificationName?: string | null;
  drivetrain: string | null;
  marketId: string | null;
  marketName?: string | null;
  extras: string[] | null;
  /** Raw catalog codes, unaffected by display-name resolution — use this to prefill an edit
   * form's ExtrasPicker (which matches by code), not `extras` (display names for readonly UI). */
  extraCodes?: string[] | null;
  engineSize: number | null;
  horsepower: number | null;
  batteryCapacity: number | null;
  doors: number | null;
  seats: number | null;
  description: string | null;
  vin: string | null;
  location: string | null;
  country: string | null;
  contactName: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  viewCount: number;
  /** Last "push to top" timestamp — null if never bumped. See car.bump.* i18n keys. */
  bumpedAt: string | null;

  // Listing badges
  isOfficial: boolean;
  hasShowroom: boolean;
  vinVerified: boolean;
  availableByOrder: boolean;
  /** By-order: customs duty is included in the price (dealer checkbox). */
  customsIncluded: boolean | null;
  /** By-order: made in / shipped from — what the customs estimate is computed for. Null on legacy rows (= OTHER). */
  customsOrigin?: CustomsOrigin | null;
  /** By-order: shipping is in the price — always true for by-order since 2026-11-03. */
  transportIncluded?: boolean | null;
  /** By-order, customs included: the price delivered to Baku before customs ("Bakı təhvili"); null = not given. */
  bakuDeliveryPrice?: number | null;
  bakuDeliveryPriceCurrency?: PriceCurrency | null;
  /**
   * Estimated Azerbaijan import duty (AZN) from the State Customs Committee calculator,
   * computed server-side for by-order listings. Null when not by-order or not yet computed
   * (e.g. the government API was down at save time — retried hourly).
   */
  customsDutyEstimate: number | null;
  customsDutyBreakdown: CustomsDutyLineItem[] | null;
  customsDutyCalculatedAt: string | null;
  creditAvailable: boolean;
  creditRate: number | null;
  barterPossible: boolean;
  hasHit: boolean;
  painted: boolean;
  forParts: boolean;

  // Price intelligence
  priceBadge: PriceBadge | null;
  estimatedFairPrice: number | null;

  // SEO
  slug: string;
  rejectionReason: string | null;

  // Dealer (optional — private listings have no dealership)
  dealerId: number | null;
  dealerName: string | null;
  dealerSlug: string | null;
  dealerVerified: boolean | null;
  dealerOfficialRepresentative?: boolean | null;
  dealerPhone: string | null;
  dealerLogoUrl?: string | null;
  dealerAddress?: string | null;

  // Private seller
  ownerId: number | null;
  ownerName: string | null;
  ownerPhone: string | null;
  /** Detail-view only — see CarResponse#ownerActiveListingCount on the backend. */
  ownerCreatedAt?: string | null;
  ownerActiveListingCount?: number | null;

  primaryImageUrl: string | null;
  media: CarMediaItem[];
  createdAt: string;
  /** Owner's dashboard list only: the last 30 days' activity. */
  stats30d?: ListingStatsTotals;
  /** Owner's dashboard list, when the salon has a team. */
  createdByName?: string;
  /** Dealer's own list only, live listings only: price against similar live listings. */
  marketPrice?: ListingMarketPrice;
}

/** Where a live listing's price sits against the median of similar live listings (±10%). */
export type MarketPosition = 'BELOW' | 'MARKET' | 'ABOVE';

export interface ListingMarketPrice {
  /** false → fewer than 5 similar listings; nothing is shown, no guess is made. */
  available: boolean;
  position?: MarketPosition;
  median?: number;
  comparableCount?: number;
  currency?: 'AZN' | 'USD' | 'EUR';
}

export interface CreateCarRequest {
  make: string;
  model: string;
  year: number;
  price: number;
  priceCurrency?: PriceCurrency;
  mileage: number;
  mileageUnit?: MileageUnit;
  color: string;
  fuelType: FuelType;
  transmission: Transmission;
  condition: CarCondition;
  bodyType?: string;
  engineSize?: number;
  horsepower?: number;
  batteryCapacity?: number;
  doors?: number;
  seats?: number;
  generationId?: string;
  modificationId?: string;
  drivetrain?: string;
  marketId?: string;
  extras?: string[];
  description?: string;
  vin?: string;
  location?: string;
  country?: string;
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string;
  // Badges
  isOfficial?: boolean;
  hasShowroom?: boolean;
  vinVerified?: boolean;
  availableByOrder?: boolean;
  /** By-order: customs duty is included in the price (dealer checkbox). */
  customsIncluded?: boolean | null;
  /** By-order: made in / shipped from — the customs estimate's origin; absent → OTHER. */
  customsOrigin?: CustomsOrigin | null;
  /** Ignored by the server since 2026-11-03 — a by-order price always includes shipping. */
  transportIncluded?: boolean | null;
  /** By-order, customs included: the price delivered to Baku before customs; optional. */
  bakuDeliveryPrice?: number | null;
  bakuDeliveryPriceCurrency?: PriceCurrency | null;
  creditAvailable?: boolean;
  creditRate?: number;
  barterPossible?: boolean;
  hasHit?: boolean;
  painted?: boolean;
  forParts?: boolean;
  /** Pre-uploaded S3 URLs — backend attaches as CarMediaItem rows */
  imageUrls?: string[];
  videoUrl?: string;
  /** Dimensions /media/confirm already returned for each image — lets attachMedia skip
   * re-fetching + re-decoding the same file just to learn its size. Optional: omitted by
   * callers that don't have them (falls back to a one-time server-side probe). */
  imageDimensions?: { url: string; width?: number; height?: number }[];
}

export interface CarFilterParams {
  make?: string;
  model?: string;
  yearMin?: number;
  yearMax?: number;
  priceMin?: number;
  priceMax?: number;
  mileageMax?: number;
  fuelType?: FuelType;
  transmission?: Transmission;
  condition?: CarCondition;
  bodyType?: string;
  location?: string;
  /** Hamısı (omit) / Satışdadır (false) / Sifarişlə (true) */
  availableByOrder?: boolean;
  creditAvailable?: boolean;
  barterPossible?: boolean;
  page?: number;
  size?: number;
  sort?: string;
}

// ─────────────────────────────────────────────
// Dealer
// ─────────────────────────────────────────────

export interface Dealer {
  id: number;
  companyName: string;
  businessType: DealerBusinessType;
  description: string | null;
  /** Optional one-line activity subtitle. Hidden when empty. */
  tagline?: string | null;
  logoUrl: string | null;
  coverPhotoUrl: string | null;
  /** Ordered cover photos for header carousel */
  coverPhotoUrls?: string[] | null;
  website: string | null;
  address: string | null;
  city: string | null;
  country: string | null;
  phone: string | null;
  whatsapp: string | null;
  workingHours: string | null;
  slug: string | null;
  verified: boolean;
  /** Official distributor / representative status */
  officialRepresentative?: boolean;
  tier: DealerTier;
  offersFinancing: boolean;
  offersTradeIn: boolean;
  offersWarranty: boolean;
  offersTestDrive: boolean;
  createdAt: string;
}

/** Public dealer profile — includes listing count; email only on detail */
/** One make in a salon's public storefront (GET /cars/dealer/{id}/makes). */
export interface DealerMakeCount {
  make: string;
  count: number;
}

export interface DealerPublic extends Dealer {
  activeListingCount: number;
  contactEmail?: string | null;
  /** At least one active OFFICIAL_REPRESENTATIVE make-grant. Detail pages only. */
  officialRepresentative?: boolean;
}

// ─────────────────────────────────────────────
// SEO
// ─────────────────────────────────────────────

export interface SitemapEntry {
  path: string;
  lastModified: string;
  /** Primary listing image for Google image sitemap extension */
  imageUrl?: string | null;
}

export interface SeoLandingEntry {
  name: string;
  slug: string;
  path: string;
  count: number;
  lastModified: string;
  makeName?: string | null;
  makeSlug?: string | null;
  modelName?: string | null;
  modelSlug?: string | null;
  year?: number | null;
  cityName?: string | null;
  citySlug?: string | null;
}

export interface SeoLandingsData {
  makes: SeoLandingEntry[];
  models: SeoLandingEntry[];
  cities: SeoLandingEntry[];
  years: SeoLandingEntry[];
  cityModels: SeoLandingEntry[];
}

export interface SeoHubsData {
  popularMakes: SeoLandingEntry[];
  popularModels?: SeoLandingEntry[];
  popularCities: SeoLandingEntry[];
}

export interface SitemapData {
  cars: SitemapEntry[];
  dealers: SitemapEntry[];
  landings?: SeoLandingsData;
}

export interface DealerProfileUpdate {
  description?: string;
  website?: string;
  address?: string;
  city?: string;
  phone?: string;
  whatsapp?: string;
  workingHours?: string;
  offersFinancing?: boolean;
  offersTradeIn?: boolean;
  offersWarranty?: boolean;
  offersTestDrive?: boolean;
}

export interface DealerVerificationRequest {
  showroomAddress: string;
  businessRegNo?: string;
  taxId?: string;
  documents?: string[];
}

export interface DealerVerificationStatus {
  id?: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | string;
  showroomAddress?: string | null;
  businessRegNo?: string | null;
  taxId?: string | null;
  documents?: string[] | null;
  rejectionReason?: string | null;
  createdAt?: string | null;
  reviewedAt?: string | null;
  dealerVerified: boolean;
}

export interface SalonProfileData {
  companyName?: string | null;
  description?: string | null;
  tagline?: string | null;
  logoUrl?: string | null;
  coverPhotoUrl?: string | null;
  coverPhotoUrls?: string[] | null;
  website?: string | null;
  address?: string | null;
  addresses?: string[] | null;
  city?: string | null;
  phone?: string | null;
  /** Public salon contact email — distinct from the dealer's account login email. */
  email?: string | null;
  whatsapp?: string | null;
  workingHours?: string | null;
  offersFinancing?: boolean | null;
  offersTradeIn?: boolean | null;
  offersWarranty?: boolean | null;
  offersTestDrive?: boolean | null;
  businessRegNo?: string | null;
  taxId?: string | null;
  documents?: string[] | null;
}

export interface DealerSalon {
  dealerId: number;
  salonStatus: SalonStatus;
  profileChangeStatus: ProfileChangeStatus;
  profileRejectReason?: string | null;
  verified: boolean;
  tier: DealerTier;
  businessType?: DealerBusinessType;
  slug?: string | null;
  published: SalonProfileData;
  pending?: SalonProfileData | null;
  canActivate: boolean;
  canDeactivate: boolean;
  canSubmit: boolean;
  canEdit: boolean;
}

export type AdminSalonReviewKind = 'FIRST_SUBMIT' | 'PROFILE_CHANGE';

export interface AdminSalonReview {
  dealerId: number;
  companyName: string;
  email?: string | null;
  phone?: string | null;
  kind: AdminSalonReviewKind;
  salonStatus: SalonStatus;
  profileChangeStatus: ProfileChangeStatus;
  published: SalonProfileData;
  pending?: SalonProfileData | null;
  updatedAt?: string | null;
}

// ─────────────────────────────────────────────
// Inquiry
// ─────────────────────────────────────────────

export interface Inquiry {
  id: number;
  message: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string | null;
  read: boolean;
  canSend?: boolean;
  awaitingYourReply?: boolean;
  viewerRole?: InquirySender;
  carId: number;
  carTitle?: string;
  carSlug?: string;
  carImageUrl?: string | null;
  buyerId?: number | null;
  createdAt: string;
  lastMessageAt?: string | null;
  messages?: InquiryMessage[];
  /** Salon only (seller side of a dealer listing) — never sent to the buyer. */
  dealerStatus?: InquiryDealerStatus;
  dealerNote?: string | null;
}

export type InquiryDealerStatus = 'NEW' | 'CONTACTED' | 'NEGOTIATING' | 'SOLD' | 'CLOSED';

export const INQUIRY_DEALER_STATUSES: InquiryDealerStatus[] = ['NEW', 'CONTACTED', 'NEGOTIATING', 'SOLD', 'CLOSED'];

/** A salon's quick reply, inserted into the message box. */
export interface ReplyTemplate {
  id: number;
  title: string;
  body: string;
  sortOrder: number;
}

export type InquirySender = 'BUYER' | 'SELLER';

export interface InquiryMessage {
  id: number;
  sender: InquirySender;
  body: string;
  createdAt: string;
  /** Salon side only: which team member wrote it. */
  sentByName?: string;
}

export interface CreateInquiryRequest {
  message: string;
}

// ─────────────────────────────────────────────
// Notification
// ─────────────────────────────────────────────

export interface Notification {
  id: string;   // UUID
  type: NotificationType;
  category: NotificationCategory;
  title: string;
  message: string;
  link: string | null;
  metadata: Record<string, unknown> | null;
  read: boolean;
  createdAt: string;
}

// ─────────────────────────────────────────────
// Admin DTOs
// ─────────────────────────────────────────────

export interface AdminCar {
  id: number;
  make: string;
  model: string;
  year: number;
  price: number;
  /** Defaults to AZN for older API payloads. */
  priceCurrency?: PriceCurrency;
  mileage: number;
  /** Defaults to km for older API payloads. */
  mileageUnit?: MileageUnit;
  color: string;
  fuelType: FuelType;
  transmission: Transmission;
  condition: CarCondition;
  bodyType: string | null;
  engineSize: number | null;
  horsepower: number | null;
  batteryCapacity: number | null;
  doors: number | null;
  seats: number | null;
  generationId: string | null;
  modificationId: string | null;
  drivetrain: string | null;
  marketId: string | null;
  extras: string[] | null;
  description: string | null;
  status: CarStatus;
  slug: string | null;
  vin: string | null;
  location: string | null;
  country: string | null;
  contactName: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  viewCount: number;
  rejectionReason: string | null;
  moderationDecision?: string | null;
  moderationProvider?: string | null;
  moderationConfidence?: number | null;
  moderationCheckedAt?: string | null;
  moderationRawJson?: string | null;
  priceBadge: PriceBadge | null;
  estimatedFairPrice: number | null;
  isOfficial: boolean;
  hasShowroom: boolean;
  vinVerified: boolean;
  availableByOrder: boolean;
  customsIncluded: boolean | null;
  creditAvailable: boolean;
  creditRate: number | null;
  barterPossible: boolean;
  hasHit: boolean;
  painted: boolean;
  forParts: boolean;
  dealerId: number | null;
  dealerName: string | null;
  dealerSlug: string | null;
  dealerEmail: string | null;
  dealerPhone: string | null;
  dealerVerified: boolean | null;
  ownerId: number | null;
  ownerName: string | null;
  ownerEmail: string | null;
  ownerPhone: string | null;
  primaryImageUrl: string | null;
  media: CarMediaItem[] | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminCreateCarRequest extends CreateCarRequest {
  dealerId?: number | null;
  userId?: number | null;
}

export interface City {
  id: number;
  name: string;
  slug: string;
}

export interface DealerBrandAuthorization {
  id: number;
  make: string;
  status: DealerBrandAuthorizationStatus;
  authorizationType: DealerBrandAuthorizationType;
  documents: string | null;
  notes: string | null;
  reviewedById: number | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface BusinessApplication {
  id: number;
  dealerId: number | null;
  companyName: string;
  taxId: string | null;
  businessRegNo: string | null;
  city: string | null;
  address: string | null;
  addresses: string[] | null;
  website: string | null;
  contactEmail: string | null;
  /** One-line activity subtitle (e.g. "Avtomobillərin xaricdən gətirilməsi"). */
  tagline: string | null;
  contactPersonName: string | null;
  notes: string | null;
  /** Full (optional) salon profile — collected on the application form, completed later if left blank. */
  /** Public salon contact number (buyer-facing) — not the applicant's own account phone. */
  phone: string | null;
  workingHours: string | null;
  logoUrl: string | null;
  coverPhotoUrls: string[] | null;
  offersFinancing: boolean;
  offersTradeIn: boolean;
  offersWarranty: boolean;
  offersTestDrive: boolean;
  /** Always 'SHOWROOM'. Diler vs Distributor is `officialRequested` + brand grants. */
  businessType: DealerBusinessType;
  makes: string[];
  /** Ticked the "Rəsmi nümayəndəyik" box → Distributor; `makes` become OFFICIAL_REPRESENTATIVE grants. */
  officialRequested?: boolean;
  /** Legacy field — always true now. */
  operatesSalon?: boolean;
  documents: string[];
  whatsapp?: string | null;
  status: BusinessApplicationStatus;
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
  applicantName: string | null;
  applicantPhone: string | null;
  applicantEmail: string | null;
}

export type ListingReportReason =
  | 'SPAM'
  | 'MISLEADING_PRICE'
  | 'ALREADY_SOLD'
  | 'FRAUD'
  | 'INAPPROPRIATE_CONTENT'
  | 'DUPLICATE_LISTING'
  | 'WRONG_CATEGORY'
  | 'OTHER';

export interface ListingReport {
  id: number;
  reason: ListingReportReason;
  message: string | null;
  createdAt: string;
  carId: number | null;
  carMake: string | null;
  carModel: string | null;
  carSlug: string | null;
  reporterId: number | null;
  reporterName: string | null;
  reporterEmail: string | null;
  reporterPhone: string | null;
}

export interface AdminDealer {
  id: number;
  userId: number;
  firstName: string;
  lastName: string;
  companyName: string;
  email: string;
  phone: string | null;
  city: string | null;
  website: string | null;
  address: string | null;
  enabled: boolean;
  logoUrl: string | null;
  coverPhotoUrl?: string | null;
  description?: string | null;
  slug: string | null;
  verified: boolean;
  businessType: DealerBusinessType;
  officialRepresentative?: boolean;
  tier: DealerTier;
  salonStatus?: SalonStatus;
  profileChangeStatus?: ProfileChangeStatus;
  pendingProfile?: SalonProfileData | null;
  publishedProfile?: SalonProfileData | null;
  activeCarsCount: number;
  totalCarsCount: number;
  verifiedAt: string | null;
  verifiedByName: string | null;
  createdAt: string;
}

export type ListingTrust = 'UNTRUSTED' | 'TRUSTED';

export interface AdminUser {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: Role;
  enabled: boolean;
  phoneVerified: boolean;
  emailVerified: boolean;
  listingTrust?: ListingTrust;
  listingTrustUpdatedAt?: string | null;
  dealerId: number | null;
  createdAt: string;
}

export interface AdminStats {
  totalListings: number;
  pendingModeration: number;
  activeListings: number;
  totalDealers: number;
  verifiedDealers: number;
  totalUsers: number;
  monthlyListings: { month: string; count: number }[];
  monthlyDealers: { month: string; count: number }[];
  fuelTypeDistribution: Record<string, number>;
}

export interface AdminRoleDto {
  id: number;
  name: string;
  description: string | null;
  permissions: AdminPermissionDto[];
  assignedAdminCount?: number;
}

export interface AdminPermissionDto {
  id: number;
  key: string;
  description: string | null;
}

export interface AdminStaffDto {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  enabled: boolean;
  superAdmin: boolean;
  role: AdminRoleDto | null;
  createdAt: string;
}

export interface CreateAdminStaffRequest {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  roleId: number;
}

export interface UpdateAdminStaffRequest {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  password?: string;
  enabled?: boolean;
  roleId?: number;
}

export interface DealerVerificationRequestDto {
  id: number;
  dealerId: number;
  companyName: string;
  email: string;
  status: string;
  businessRegNo: string | null;
  taxId: string | null;
  showroomAddress: string | null;
  documents: string[] | null;
  rejectionReason: string | null;
  createdAt: string;
}

export interface BulkActionResult {
  affected: number;
}

// ─────────────────────────────────────────────
// Vehicle catalog (admin)
// ─────────────────────────────────────────────

export type VehicleReferenceOptionType =
  | 'TRANSMISSION'
  | 'GEAR'
  | 'MARKET'
  | 'EXTRA'
  | 'SEAT_OPTION'
  | 'FUEL_TYPE'
  | 'COLOR';

export interface VehicleMakeAdmin {
  id: number;
  legacySourceId: string | null;
  name: string;
  slug: string | null;
  logoUrl: string | null;
  adCount: number;
  popular: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface VehicleModelGroupAdmin {
  id: number;
  legacySourceId: string | null;
  makeId: number;
  makeName: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface VehicleModelAdmin {
  id: number;
  legacySourceId: string | null;
  makeId: number;
  makeName: string;
  modelGroupId: number | null;
  modelGroupName: string | null;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface VehicleGenerationAdmin {
  id: number;
  legacySourceId: string | null;
  modelId: number;
  modelName: string;
  name: string | null;
  yearsLabel: string | null;
  yearFrom: number | null;
  yearTo: number | null;
  photoUrl: string | null;
  thumbnailUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface VehicleCategoryAdmin {
  id: number;
  legacySourceId: string | null;
  name: string;
  iconUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface VehicleReferenceOptionAdmin {
  id: number;
  legacySourceId: string | null;
  optionType: VehicleReferenceOptionType;
  name: string;
  hex: string | null;
  dependentFields: string[];
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface VehicleModificationAdmin {
  id: number;
  legacySourceId: string | null;
  generationId: number;
  generationName: string | null;
  categoryId: number | null;
  categoryName: string | null;
  optionName: string | null;
  fuelTypeOptionId: number | null;
  fuelTypeName: string | null;
  gearOptionId: number | null;
  gearName: string | null;
  transmissionOptionId: number | null;
  transmissionName: string | null;
  engineCapacityLiters: number | null;
  engineVolumeCc: number | null;
  powerHp: number | null;
  seats: number | null;
  doors: number | null;
  photoUrl: string | null;
  thumbnailUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SearchSuggestion {
  makeName: string;
  modelName: string | null;
  label: string;
  path: string;
  count: number;
}
