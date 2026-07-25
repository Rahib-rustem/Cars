/** App wall-clock zone — listing timestamps without offset are stored in this zone. */
export const APP_TIMEZONE = 'Asia/Baku';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export type AppDateParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
};

/**
 * Parse API datetimes without Node/browser locale drift.
 * Naive ISO (`2026-07-16T16:12:02`) = wall clock as stored (Baku), not server TZ.
 */
export function parseAppDateTime(iso: string): AppDateParts | null {
  const trimmed = iso?.trim();
  if (!trimmed) return null;

  const naive =
    /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?)?$/.exec(trimmed);
  if (naive) {
    return {
      year: Number(naive[1]),
      month: Number(naive[2]),
      day: Number(naive[3]),
      hour: Number(naive[4] ?? 0),
      minute: Number(naive[5] ?? 0),
    };
  }

  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) return null;

  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: APP_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value ?? NaN);

  const year = get('year');
  const month = get('month');
  const day = get('day');
  const hour = get('hour');
  const minute = get('minute');
  if ([year, month, day, hour, minute].some((n) => Number.isNaN(n))) return null;

  return { year, month, day, hour, minute };
}

function todayInAppTz(now = new Date()): Pick<AppDateParts, 'year' | 'month' | 'day'> {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: APP_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value ?? NaN);

  return { year: get('year'), month: get('month'), day: get('day') };
}

function calendarDayDiff(
  later: Pick<AppDateParts, 'year' | 'month' | 'day'>,
  earlier: Pick<AppDateParts, 'year' | 'month' | 'day'>,
): number {
  const a = Date.UTC(later.year, later.month - 1, later.day);
  const b = Date.UTC(earlier.year, earlier.month - 1, earlier.day);
  return Math.round((a - b) / 86_400_000);
}

/** Always `dd.MM.yyyy` — never `toLocaleDateString` (Node ICU ≠ Chrome). */
export function formatShortDate(iso: string, _locale = 'az-AZ'): string {
  const p = parseAppDateTime(iso);
  if (!p) return '';
  return `${pad2(p.day)}.${pad2(p.month)}.${p.year}`;
}

export function formatTime(iso: string, _locale = 'az-AZ'): string {
  const p = parseAppDateTime(iso);
  if (!p) return '';
  return `${pad2(p.hour)}:${pad2(p.minute)}`;
}

export function formatDateTime(iso: string, _locale = 'az-AZ'): string {
  const p = parseAppDateTime(iso);
  if (!p) return '';
  return `${pad2(p.day)}.${pad2(p.month)}.${p.year} ${pad2(p.hour)}:${pad2(p.minute)}`;
}

/**
 * Listing card datetime: "bugün 11:02" / "dünən 18:26" / "15.07.2026".
 * Day boundaries use Asia/Baku so SSR and the browser agree.
 */
export function formatListingCardTime(
  iso: string,
  labels: {
    todayAt: (time: string) => string;
    yesterdayAt: (time: string) => string;
    fallback: (iso: string) => string;
  },
  _locale = 'az-AZ',
): string {
  const p = parseAppDateTime(iso);
  if (!p) return labels.fallback(iso);

  const time = `${pad2(p.hour)}:${pad2(p.minute)}`;
  const dayDiff = calendarDayDiff(todayInAppTz(), p);

  if (dayDiff === 0) return labels.todayAt(time);
  if (dayDiff === 1) return labels.yesterdayAt(time);
  return labels.fallback(iso);
}

/** Relative time with injectable label resolver (for i18n). */
export function formatRelativeTimeWithLabels(
  iso: string,
  labels: {
    justNow: string;
    minutesAgo: (n: number) => string;
    hoursAgo: (n: number) => string;
    daysAgo: (n: number) => string;
    fallback: (iso: string) => string;
  },
): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return labels.fallback(iso);

  const diff = Date.now() - date.getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return labels.justNow;
  if (minutes < 60) return labels.minutesAgo(minutes);
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return labels.hoursAgo(hours);
  const days = Math.floor(hours / 24);
  if (days < 30) return labels.daysAgo(days);
  return labels.fallback(iso);
}
