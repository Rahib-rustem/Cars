// ─────────────────────────────────────────────
// Format utilities
// ─────────────────────────────────────────────

export function formatPrice(price: number, currency = 'AZN'): string {
  return new Intl.NumberFormat('az-AZ', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(price);
}

export function formatMileage(km: number): string {
  return new Intl.NumberFormat('az-AZ').format(km) + ' km';
}

/** Digits only → "10 000" (thin space groups for AZ readability). */
export function formatGroupedDigits(value: string | number): string {
  const digits = String(value ?? '').replace(/\D/g, '');
  if (!digits) return '';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0');
}

/** Strip grouping from a formatted number input. */
export function parseGroupedDigits(value: string): string {
  return value.replace(/\D/g, '');
}

export {
  formatDateTime,
  formatShortDate,
  formatTime,
  formatListingCardTime,
  formatRelativeTimeWithLabels,
} from './datetime';

export function formatDate(iso: string, locale = 'az-AZ'): string {
  return new Date(iso).toLocaleDateString(locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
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

import type { FuelType, Transmission, CarCondition, PriceBadge } from '@cars/types';

export const FUEL_TYPE_LABELS: Record<FuelType, string> = {
  GASOLINE: 'Benzin',
  DIESEL: 'Dizel',
  ELECTRIC: 'Elektrik',
  HYBRID: 'Hibrid',
  PLUG_IN_HYBRID: 'Plug-in hibrid',
  LPG: 'Qaz (LPG)',
  CNG: 'CNG',
};

export const TRANSMISSION_LABELS: Record<Transmission, string> = {
  MANUAL: 'Mexaniki',
  AUTOMATIC: 'Avtomat',
  CVT: 'Variator',
  SEMI_AUTOMATIC: 'Yarıavtomat',
};

export const CONDITION_LABELS: Record<CarCondition, string> = {
  NEW: 'Yeni',
  USED: 'İşlənmiş',
  CERTIFIED_PRE_OWNED: 'Sertifikatlı',
};

export const PRICE_BADGE_CONFIG: Record<PriceBadge, { label: string; color: string }> = {
  GREAT_DEAL: { label: 'Əla qiymət', color: 'green' },
  GOOD_PRICE: { label: 'Yaxşı qiymət', color: 'emerald' },
  FAIR: { label: 'Orta qiymət', color: 'blue' },
  HIGH_PRICE: { label: 'Yüksək qiymət', color: 'orange' },
  OVERPRICED: { label: 'Bahalı', color: 'red' },
  INSUFFICIENT_DATA: { label: 'Məlumat yoxdur', color: 'gray' },
};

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
