'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Button, Badge, Alert, DashboardSkeleton } from '@/design-system';
import { CarIcon, EyeIcon, ClockIcon, PlusIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { getApiErrorMessage } from '@cars/shared/errors';
import { formatPrice, formatMileage } from '@cars/shared';
import { dashboardApi } from '../services/dashboardApi';
import { useSalonCompanyName } from '../hooks/useSalonCompanyName';
import { StatCard } from '../components/StatCard';
import { ActivityStats } from '../components/ActivityStats';
import type { Car } from '@cars/types';
import type { DealerStats, DealerStatsPeriod } from '@cars/types';

const STATUS_COLOR = {
  DRAFT: 'gray', PENDING_REVIEW: 'orange', ACTIVE: 'green', REJECTED: 'red',
  SOLD: 'blue', ARCHIVED: 'gray', EXPIRED: 'gray',
} as const;

export function DashboardView() {
  const { t, locale } = useI18n();
  const { user } = useAuth();
  const companyName = useSalonCompanyName();
  const personName = [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim();
  const displayName = companyName || personName;

  const [stats, setStats]           = useState<DealerStats | null>(null);
  const [recentListings, setListings] = useState<Car[]>([]);
  const [loading, setLoading]       = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [period, setPeriod] = useState<DealerStatsPeriod>('7d');
  const [refreshing, setRefreshing] = useState(false);
  const [periodError, setPeriodError] = useState('');

  useEffect(() => {
    Promise.all([
      dashboardApi.getStats('7d'),
      dashboardApi.getMyListings({ size: 5, sort: 'createdAt,desc' }),
    ])
      .then(([s, listPage]) => {
        setStats(s);
        setListings(listPage.content);
      })
      .catch((err: unknown) => setErrorMessage(getApiErrorMessage(err, t('common.noData'), t)))
      .finally(() => setLoading(false));
  }, [t]);

  function changePeriod(next: DealerStatsPeriod) {
    if (next === period) return;
    setPeriod(next);
    setRefreshing(true);
    setPeriodError('');
    dashboardApi
      .getStats(next)
      .then(setStats)
      .catch((err: unknown) => setPeriodError(getApiErrorMessage(err, t('common.error'), t)))
      .finally(() => setRefreshing(false));
  }

  if (loading) return <DashboardSkeleton />;
  if (errorMessage || !stats) return <Alert variant="error">{errorMessage || t('common.noData')}</Alert>;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {t('dash.overview')}
          </h1>
          <p className="mt-0.5 text-sm text-gray-500">
            {displayName}
          </p>
        </div>
        <Link href="/dashboard/create">
          <Button leftIcon={<PlusIcon size={16} />}>{t('nav.post')}</Button>
        </Link>
      </div>

      <ActivityStats stats={stats} period={period} onPeriodChange={changePeriod} refreshing={refreshing} />
      {periodError && <Alert variant="error">{periodError}</Alert>}

      {/* KPI row */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={t('status.active')}    value={stats.activeListings}     icon={<CarIcon size={18} />}         color="green" />
        <StatCard label={t('status.pending')}   value={stats.pendingListings}    icon={<ClockIcon size={18} />}       color="orange" />
        <StatCard label={t('car.views')}        value={stats.totalViews}         icon={<EyeIcon size={18} />}         color="blue" />
      </div>

      {/* Recent listings */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold text-gray-900">{t('dash.listings')}</h2>
          {recentListings.length > 0 && (
            <Link href="/dashboard/listings" className="text-sm font-medium text-primary-600 hover:underline">
              {t('action.loadMore')} →
            </Link>
          )}
        </div>
        <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-card">
          {recentListings.length === 0 ? (
            <div className="py-10 text-center text-sm text-gray-400">{t('common.noResults')}</div>
          ) : (
            <ul className="divide-y divide-gray-50">
              {recentListings.map((car) => (
                <li key={car.id} className="flex items-center gap-4 px-4 py-3">
                  <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                    {car.primaryImageUrl ? (
                      <Image src={car.primaryImageUrl} alt="" fill className="object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-gray-300">
                        <CarIcon size={20} />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-gray-900">{car.make} {car.model} {car.year}</p>
                    <p className="text-xs text-gray-500">{formatPrice(car.price, car.priceCurrency ?? 'AZN')} · {formatMileage(car.mileage, locale, car.mileageUnit ?? 'km')}</p>
                  </div>
                  <Badge variant={STATUS_COLOR[car.status]}>
                    {t(`status.${car.status === 'PENDING_REVIEW' ? 'pending' : car.status.toLowerCase()}` as Parameters<typeof t>[0])}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

    </div>
  );
}
