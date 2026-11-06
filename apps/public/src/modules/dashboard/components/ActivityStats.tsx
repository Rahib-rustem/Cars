'use client';

import type { ReactNode } from 'react';
import { FilterPills, cn } from '@/design-system';
import { EyeIcon, PhoneIcon, HeartIcon, ChatBubbleIcon, ArrowUpIcon, ArrowDownIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { formatGroupedDigits } from '@cars/shared';
import type { DealerStats, DealerStatsPeriod, ListingStatsTotals } from '@cars/types';
import { statsDelta } from '../utils/statsDelta';

interface Props {
  stats: DealerStats;
  period: DealerStatsPeriod;
  onPeriodChange: (period: DealerStatsPeriod) => void;
  /** A new period is loading — the cards stay, dimmed. */
  refreshing?: boolean;
}

const METRICS: { key: keyof ListingStatsTotals; label: string; icon: ReactNode; tone: string }[] = [
  { key: 'views',        label: 'dash.stats.views',        icon: <EyeIcon size={18} />,        tone: 'bg-blue-50 text-blue-600' },
  { key: 'phoneReveals', label: 'dash.stats.phoneReveals', icon: <PhoneIcon size={18} />,      tone: 'bg-green-50 text-green-600' },
  { key: 'favorites',    label: 'dash.stats.favorites',    icon: <HeartIcon size={18} />,      tone: 'bg-rose-50 text-rose-600' },
  { key: 'inquiries',    label: 'dash.stats.inquiries',    icon: <ChatBubbleIcon size={18} />, tone: 'bg-purple-50 text-purple-600' },
];

/** Dashboard home: the four activity figures for the last 7 / 30 days, each against the window before. */
export function ActivityStats({ stats, period, onPeriodChange, refreshing = false }: Props) {
  const { t } = useI18n();
  const T = t as (key: string) => string;

  return (
    <section aria-labelledby="activity-stats-title" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="activity-stats-title" className="font-semibold text-gray-900">{t('dash.stats.title')}</h2>
        <FilterPills<DealerStatsPeriod>
          options={[
            { value: '7d', label: t('dash.stats.period.7d') },
            { value: '30d', label: t('dash.stats.period.30d') },
          ]}
          value={period}
          onChange={onPeriodChange}
        />
      </div>
      <div
        className={cn('grid grid-cols-2 gap-4 lg:grid-cols-4', refreshing && 'opacity-60 transition-opacity')}
        aria-busy={refreshing}
      >
        {METRICS.map((m) => {
          const current = stats.current[m.key];
          const delta = statsDelta(current, stats.previous[m.key]);
          return (
            <div key={m.key} className="rounded-xl border border-gray-100 bg-white p-4 shadow-card" data-testid={`activity-${m.key}`}>
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm text-gray-500">{T(m.label)}</p>
                <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', m.tone)}>{m.icon}</span>
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums text-gray-900">{formatGroupedDigits(current)}</p>
              <p className="mt-1 text-xs leading-snug" data-testid={`activity-${m.key}-delta`}>
                {delta.kind === 'up' && (
                  <span className="inline-flex items-center gap-0.5 whitespace-nowrap align-middle font-medium text-green-600">
                    <ArrowUpIcon size={12} />{delta.percent}%
                  </span>
                )}
                {delta.kind === 'down' && (
                  <span className="inline-flex items-center gap-0.5 whitespace-nowrap align-middle font-medium text-red-600">
                    <ArrowDownIcon size={12} />{delta.percent}%
                  </span>
                )}
                {delta.kind === 'new' && <span className="font-medium text-green-600">{t('dash.stats.new')}</span>}
                {delta.kind === 'same' && <span className="text-gray-400">{t('dash.stats.noChange')}</span>}
                {delta.kind !== 'same' && <span className="text-gray-400"> {t('dash.stats.vsPrevious')}</span>}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
