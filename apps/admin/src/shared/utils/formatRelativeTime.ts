import { t } from '@/shared/utils/t';

/** Relative time for notification timestamps — i18n-aware, no external deps. */
export function formatRelativeTime(isoDate: string): string {
  const date = new Date(isoDate);
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60_000);
  const diffHours = Math.floor(diffMs / 3_600_000);
  const diffDays = Math.floor(diffMs / 86_400_000);

  if (diffMins < 1) return t('time.justNow');
  if (diffMins < 60) return t('time.minutesAgo', { count: String(diffMins) });
  if (diffHours < 24) return t('time.hoursAgo', { count: String(diffHours) });
  if (diffDays < 7) return t('time.daysAgo', { count: String(diffDays) });

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  });
}
