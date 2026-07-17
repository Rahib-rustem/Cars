export function formatDateTime(iso: string, locale = 'az-AZ'): string {
  return new Date(iso).toLocaleString(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(iso: string, locale = 'az-AZ'): string {
  return new Date(iso).toLocaleDateString(locale, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatTime(iso: string, locale = 'az-AZ'): string {
  return new Date(iso).toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * turbo.az card datetime: "bugün 11:02" / "dünən 18:26" / "15.07.2026".
 * Time uses 24h local clock to match turbo.az.
 */
export function formatListingCardTime(
  iso: string,
  labels: {
    todayAt: (time: string) => string;
    yesterdayAt: (time: string) => string;
    fallback: (iso: string) => string;
  },
  locale = 'az-AZ',
): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return labels.fallback(iso);

  const time = date.toLocaleTimeString(locale, {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const startOfThatDay = new Date(date);
  startOfThatDay.setHours(0, 0, 0, 0);
  const dayDiff = Math.round(
    (startOfToday.getTime() - startOfThatDay.getTime()) / 86_400_000,
  );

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
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return labels.justNow;
  if (minutes < 60) return labels.minutesAgo(minutes);
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return labels.hoursAgo(hours);
  const days = Math.floor(hours / 24);
  if (days < 30) return labels.daysAgo(days);
  return labels.fallback(iso);
}
