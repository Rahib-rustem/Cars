import {
  formatDateTime,
  formatShortDate,
  formatTime,
  formatListingCardTime,
  formatRelativeTimeWithLabels,
} from './datetime';

export {
  formatDateTime,
  formatShortDate,
  formatTime,
  formatListingCardTime,
  formatRelativeTimeWithLabels,
};

// ─────────────────────────────────────────────
// Format utilities
// ─────────────────────────────────────────────

/**
 * Deterministic money display — do not use Intl currency style.
 * Node ICU vs browsers format az-AZ/AZN differently (`3.000 ₼` vs `AZN 3,000`),
 * which breaks React hydration on SSR cards.
 */
export function formatPrice(price: number, currency = 'AZN'): string {
  const n = Math.round(Number(price));
  if (!Number.isFinite(n)) return `0 ${currency}`;
  const grouped = formatGroupedDigits(Math.abs(n));
  return `${n < 0 ? '-' : ''}${grouped} ${currency}`;
}

/**
 * Official exchange rates for display-only manat equivalents when a listing
 * is posted in foreign currencies (USD / EUR).
 */
export const USD_AZN_RATE = 1.7;
export const EUR_AZN_RATE = 1.85;

export function convertUsdToAzn(usd: number): number {
  const n = Number(usd);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * USD_AZN_RATE);
}

export function convertEurToAzn(eur: number): number {
  const n = Number(eur);
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * EUR_AZN_RATE);
}

export function convertForeignToAzn(price: number, currency?: string | null): number | null {
  const c = (currency ?? 'AZN').toUpperCase();
  if (c === 'USD') return convertUsdToAzn(price);
  if (c === 'EUR') return convertEurToAzn(price);
  return null;
}

export function isForeignPrice(currency?: string | null): boolean {
  const c = (currency ?? 'AZN').toUpperCase();
  return c === 'USD' || c === 'EUR';
}

export function isUsdPrice(currency?: string | null): boolean {
  return (currency ?? 'AZN').toUpperCase() === 'USD';
}

/** International statute mile — used only for secondary display next to km. */
export const KM_PER_MILE = 1.609344;

type MileageLocale = 'az' | 'en' | 'ru';

function mileageLang(locale?: string): MileageLocale {
  if (!locale) return 'az';
  const base = locale.toLowerCase().split(/[-_]/)[0];
  if (base === 'en') return 'en';
  if (base === 'ru') return 'ru';
  return 'az';
}

/** Localized unit labels — AZ uses “mil” (not “milə”). */
const MILEAGE_UNITS: Record<MileageLocale, { km: string; mi: string }> = {
  az: { km: 'km', mi: 'mil' },
  en: { km: 'km', mi: 'mi' },
  ru: { km: 'км', mi: 'миль' },
};

export function kmToMiles(km: number): number {
  const n = Number(km);
  if (!Number.isFinite(n)) return 0;
  return Math.round(Math.abs(n) / KM_PER_MILE);
}

/** Statute miles → km (listing storage is always km). */
export function milesToKm(miles: number): number {
  const n = Number(miles);
  if (!Number.isFinite(n)) return 0;
  return Math.round(Math.abs(n) * KM_PER_MILE);
}

export type MileageDisplayUnit = 'km' | 'mi';

/**
 * Format stored kilometres using the listing’s display unit.
 * Default is km only — miles appear only when the seller chose `mi`.
 */
export function formatMileage(
  km: number,
  locale: string = 'az',
  unit: MileageDisplayUnit = 'km',
): string {
  const n = Math.round(Number(km));
  const units = MILEAGE_UNITS[mileageLang(locale)];
  const abs = Number.isFinite(n) ? Math.abs(n) : 0;
  if (unit === 'mi') {
    return `${formatGroupedDigits(kmToMiles(abs))} ${units.mi}`;
  }
  return `${formatGroupedDigits(abs)} ${units.km}`;
}

/** Card/grid price grouping — dot thousands like the mobile app (`72.590`). */
export function formatListingCardDigits(value: string | number): string {
  const digits = String(value ?? '').replace(/\D/g, '');
  if (!digits) return '0';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function formatListingCardAzn(price: number): string {
  return `${formatListingCardDigits(Math.round(Number(price)))} ₼`;
}

/** Compact glyph for listing card/detail prices — full code goes in tooltip/aria. */
export function listingCardCurrencySymbol(currency: string | null | undefined): string {
  switch ((currency ?? 'AZN').toUpperCase()) {
    case 'USD':
      return '$';
    case 'EUR':
      return '€';
    case 'AZN':
      return '₼';
    default:
      return currency ?? '';
  }
}

export interface ListingCardPriceRowLabels {
  /** Posted foreign digits — small line below AZN (USD/EUR). */
  foreignAmount: string | null;
  /** ISO code for tooltip (`USD`, `EUR`) */
  foreignCurrency: string | null;
  /** Manat (or single-currency price) — large primary line. */
  primaryLabel: string;
  /** Sifarişlə only — estimated-price tooltip on detail/card. */
  isApprox: boolean;
  /** Sifarişlə + foreign — prepend ≈ on the secondary line. */
  foreignIsApprox: boolean;
}

/**
 * Card/detail price data — stacked layout: AZN large on top, foreign small below.
 * ≈ only when `availableByOrder` (Sifarişlə), never for in-stock foreign listings.
 */
export function buildListingCardPriceRow(input: {
  price?: number | null;
  priceCurrency?: string | null;
  availableByOrder?: boolean;
  /** When false, by-order AZN listings show exact price (no ≈). Default true. */
  orderListingsEnabled?: boolean;
  /** e.g. `t('car.price.approxAzn', { price })` */
  approxAzn: (formattedAzn: string) => string;
  /** Shown when `price` is null/undefined — e.g. `t('car.price.onRequest')`. */
  onRequestLabel?: string;
  /**
   * Sifarişlə, customs NOT in the price: the estimated total in AZN (price + customs estimate).
   * As on the source, the headline is the biggest figure — the total — not the delivered price.
   */
  orderTotalAzn?: number | null;
}): ListingCardPriceRowLabels | null {
  if (input.price == null) {
    return input.onRequestLabel
      ? {
          foreignAmount: null,
          foreignCurrency: null,
          primaryLabel: input.onRequestLabel,
          isApprox: false,
          foreignIsApprox: false,
        }
      : null;
  }

  const priceCurrency = input.priceCurrency ?? 'AZN';
  const foreignPosted = isForeignPrice(priceCurrency);
  const convertedAzn = foreignPosted
    ? convertForeignToAzn(input.price, priceCurrency)
    : null;
  const orderEnabled = input.orderListingsEnabled ?? true;
  const isByOrderApprox = orderEnabled && Boolean(input.availableByOrder);

  if (isByOrderApprox && input.orderTotalAzn != null && input.orderTotalAzn > 0) {
    return {
      foreignAmount: null,
      foreignCurrency: null,
      primaryLabel: input.approxAzn(formatListingCardAzn(input.orderTotalAzn)),
      isApprox: true,
      foreignIsApprox: false,
    };
  }

  if (foreignPosted) {
    const aznLabel = isByOrderApprox
      ? input.approxAzn(formatListingCardAzn(convertedAzn ?? input.price))
      : formatListingCardAzn(convertedAzn ?? input.price);
    return {
      foreignAmount: formatListingCardDigits(input.price),
      foreignCurrency: priceCurrency.toUpperCase(),
      primaryLabel: aznLabel,
      isApprox: isByOrderApprox,
      foreignIsApprox: isByOrderApprox,
    };
  }

  if (isByOrderApprox) {
    return {
      foreignAmount: null,
      foreignCurrency: null,
      primaryLabel: input.approxAzn(formatListingCardAzn(input.price)),
      isApprox: true,
      foreignIsApprox: false,
    };
  }

  const suffix =
    priceCurrency.toUpperCase() === 'AZN' ? '₼' : priceCurrency;
  return {
    foreignAmount: null,
    foreignCurrency: null,
    primaryLabel: `${formatListingCardDigits(input.price)} ${suffix}`.trim(),
    isApprox: false,
    foreignIsApprox: false,
  };
}

/** Digits only → "10 000" (thin space groups for AZ readability). */
export function formatGroupedDigits(value: string | number): string {
  const digits = String(value ?? '').replace(/\D/g, '');
  if (!digits) return '';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0');
}

interface ListingTitleInput {
  make?: string | null;
  model?: string | null;
  engineSize?: number | null;
  year?: number | null;
  mileage?: number | null;
}

interface ListingTitleLabels {
  yearSuffix: string;
  km: string;
}

export function formatListingTitle(
  car: ListingTitleInput,
  labels: ListingTitleLabels,
): string {
  const title = [car.make, car.model].filter(Boolean).join(' ').trim();
  const parts = [title];

  if (car.engineSize) {
    parts.push(`${(car.engineSize / 1000).toFixed(1)} L`);
  }
  if (car.year) {
    parts.push(`${car.year} ${labels.yearSuffix}`.trim());
  }
  if (car.mileage != null) {
    parts.push(`${formatGroupedDigits(car.mileage)} ${labels.km}`.trim());
  }

  return parts.filter(Boolean).join(', ');
}

const BUMP_COOLDOWN_MS = 24 * 60 * 60 * 1000;

export interface ListingBumpEligibility {
  eligible: boolean;
  /** When the listing can next be bumped — always present, even when `eligible` is true
   * (equals "now or earlier" in that case), so callers can format it uniformly. */
  nextEligibleAt: Date;
}

/** Mirrors the backend's CarService#bumpListing rule: once per rolling 24h window since
 * whichever is later, the listing's creation or its last bump. Pure — safe to call on
 * every render (e.g. to decide a button's disabled state and countdown text). */
export function getListingBumpEligibility(
  car: { createdAt: string; bumpedAt: string | null },
  now: Date = new Date(),
): ListingBumpEligibility {
  const anchor = car.bumpedAt ? new Date(car.bumpedAt) : new Date(car.createdAt);
  const nextEligibleAt = new Date(anchor.getTime() + BUMP_COOLDOWN_MS);
  return { eligible: now >= nextEligibleAt, nextEligibleAt };
}

/** Strip grouping from a formatted number input. */
export function parseGroupedDigits(value: string): string {
  return value.replace(/\D/g, '');
}

/** Deterministic calendar date (same as formatShortDate). */
export function formatDate(iso: string, _locale = 'az-AZ'): string {
  return formatShortDate(iso);
}

export function formatRelativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return 'İndi';
  if (minutes < 60) return `${minutes} dəq əvvəl`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} saat əvvəl`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} gün əvvəl`;
  return formatDate(iso);
}

// ─────────────────────────────────────────────
// String utilities
// ─────────────────────────────────────────────

export function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return str.slice(0, maxLength - 1) + '…';
}

export function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
}

// ─────────────────────────────────────────────
// Car display helpers
// ─────────────────────────────────────────────

export {
  FUEL_TYPE_LABELS,
  TRANSMISSION_LABELS,
  CONDITION_LABELS,
  fuelTypeKey,
  transmissionTypeKey,
  conditionTypeKey,
} from './carLabels';

export { carListingSlug } from './seo/listingSlug';

// ─────────────────────────────────────────────
// Storage helpers (safe for SSR)
// ─────────────────────────────────────────────

export const storage = {
  get: (key: string): string | null => {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(key);
  },
  set: (key: string, value: string): void => {
    if (typeof window === 'undefined') return;
    localStorage.setItem(key, value);
  },
  remove: (key: string): void => {
    if (typeof window === 'undefined') return;
    localStorage.removeItem(key);
  },
};

// ─────────────────────────────────────────────
// Cookie helpers (for SSR-compatible token/lang)
// ─────────────────────────────────────────────

export function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
  return match ? decodeURIComponent(match[2]) : null;
}

export function setCookie(name: string, value: string, days = 365): void {
  if (typeof document === 'undefined') return;
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
}

export {
  containsProfanePersonName,
  splitDisplayName,
} from './validation/personName';
