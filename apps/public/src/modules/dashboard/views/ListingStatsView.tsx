'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Alert, Button, FilterPills, ListingRowsSkeleton } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { getApiErrorMessage } from '@cars/shared/errors';
import { formatGroupedDigits } from '@cars/shared';
import type { ListingDailyStats } from '@cars/types';
import { dashboardApi } from '../services/dashboardApi';
import { DailyStatsChart } from '../components/DailyStatsChart';

type Range = '7' | '30' | '90';

interface Props {
  listingId: number;
}

/** /dashboard/listings/[id]/stats — one listing's activity per day. */
export function ListingStatsView({ listingId }: Props) {
  const { t } = useI18n();
  const [range, setRange] = useState<Range>('30');
  const [data, setData] = useState<ListingDailyStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const gen = useRef(0);

  const load = useCallback(() => {
    const mine = ++gen.current;
    setLoading(true);
    setError('');
    dashboardApi
      .getListingStats(listingId, Number(range))
      .then((d) => {
        if (gen.current === mine) setData(d);
      })
      .catch((err: unknown) => {
        if (gen.current === mine) setError(getApiErrorMessage(err, t('common.error'), t));
      })
      .finally(() => {
        if (gen.current === mine) setLoading(false);
      });
  }, [listingId, range, t]);

  useEffect(() => {
    load();
  }, [load]);

  const empty = data != null && data.totals.views + data.totals.phoneReveals + data.totals.favorites + data.totals.inquiries === 0;
  const rows = data ? [...data.days].reverse() : [];

  return (
    <div className="space-y-5">
      <nav className="text-sm text-gray-500" aria-label={t('nav.breadcrumb')}>
        <Link href="/dashboard/listings" className="hover:text-primary-600 hover:underline">{t('dash.listings')}</Link>
        <span aria-hidden className="mx-1.5 text-gray-300">/</span>
        <span className="font-medium text-gray-700">{t('dash.stats.open')}</span>
      </nav>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('dash.stats.listingTitle')}</h1>
          {data && <p className="mt-0.5 text-sm text-gray-500" data-testid="listing-stats-title">{data.carTitle}</p>}
        </div>
        <FilterPills<Range>
          options={[
            { value: '7', label: t('dash.stats.period.7d') },
            { value: '30', label: t('dash.stats.period.30d') },
            { value: '90', label: t('dash.stats.period.90d') },
          ]}
          value={range}
          onChange={setRange}
        />
      </div>

      {error && (
        <Alert variant="error">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <Button size="sm" variant="secondary" onClick={load}>{t('action.retry')}</Button>
          </div>
        </Alert>
      )}

      {loading && !data ? (
        <ListingRowsSkeleton rows={4} />
      ) : data ? (
        <>
          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {([
              ['views', 'dash.stats.views'],
              ['phoneReveals', 'dash.stats.phoneReveals'],
              ['favorites', 'dash.stats.favorites'],
              ['inquiries', 'dash.stats.inquiries'],
            ] as const).map(([key, label]) => (
              <div key={key} className="rounded-xl border border-gray-100 bg-white p-4 shadow-card">
                <dt className="text-sm text-gray-500">{t(label)}</dt>
                <dd className="mt-1 text-2xl font-bold tabular-nums text-gray-900" data-testid={`listing-total-${key}`}>
                  {formatGroupedDigits(data.totals[key])}
                </dd>
              </div>
            ))}
          </dl>

          {empty ? (
            <p className="rounded-xl border border-dashed border-gray-200 bg-white px-4 py-8 text-center text-sm text-gray-500" data-testid="listing-stats-empty">
              {t('dash.stats.empty')}
            </p>
          ) : (
            <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-card">
              <DailyStatsChart
                days={data.days}
                label={t('dash.stats.chartLabel')}
                viewsLabel={t('dash.stats.views')}
                phoneLabel={t('dash.stats.phoneReveals')}
              />
            </div>
          )}

          <div className="overflow-x-auto rounded-xl border border-gray-100 bg-white shadow-card">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-2 font-medium">{t('dash.stats.day')}</th>
                  <th className="px-4 py-2 text-right font-medium">{t('dash.stats.views')}</th>
                  <th className="px-4 py-2 text-right font-medium">{t('dash.stats.phoneReveals')}</th>
                  <th className="px-4 py-2 text-right font-medium">{t('dash.stats.favorites')}</th>
                  <th className="px-4 py-2 text-right font-medium">{t('dash.stats.inquiries')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 tabular-nums">
                {rows.map((d) => (
                  <tr key={d.day}>
                    <td className="px-4 py-2 text-gray-700">{d.day.slice(8, 10)}.{d.day.slice(5, 7)}.{d.day.slice(0, 4)}</td>
                    <td className="px-4 py-2 text-right">{d.views}</td>
                    <td className="px-4 py-2 text-right">{d.phoneReveals}</td>
                    <td className="px-4 py-2 text-right">{d.favorites}</td>
                    <td className="px-4 py-2 text-right">{d.inquiries}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </div>
  );
}
