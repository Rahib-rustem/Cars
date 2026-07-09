'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Button, Badge, Alert, PageLoader } from '@/design-system';
import { CarIcon, EyeIcon, ChatBubbleIcon, ClockIcon, PlusIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { getApiErrorMessage } from '@cars/shared/errors';
import { formatPrice, formatMileage } from '@cars/shared';
import { dashboardApi } from '../services/dashboardApi';
import { StatCard } from '../components/StatCard';
import type { Car, Inquiry } from '@cars/types';
import type { DealerStats } from '@cars/types';

const STATUS_COLOR = {
  PENDING_REVIEW: 'orange', ACTIVE: 'green', REJECTED: 'red',
  SOLD: 'blue', ARCHIVED: 'gray',
} as const;

export function DashboardView() {
  const { t }    = useI18n();
  const { user } = useAuth();

  const [stats, setStats]           = useState<DealerStats | null>(null);
  const [recentListings, setListings] = useState<Car[]>([]);
  const [recentInquiries, setInquiries] = useState<(Inquiry & { carTitle: string; carSlug: string })[]>([]);
  const [loading, setLoading]       = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    Promise.all([
      dashboardApi.getStats(),
      dashboardApi.getMyListings({ size: 5, sort: 'createdAt,desc' }),
      dashboardApi.getMyInquiries({ size: 3, sort: 'createdAt,desc' }),
    ])
      .then(([s, listPage, inqPage]) => {
        setStats(s);
        setListings(listPage.content);
        setInquiries(inqPage.content);
      })
      .catch((err: unknown) => setErrorMessage(getApiErrorMessage(err, t('common.noData'), t)))
      .finally(() => setLoading(false));
  }, [t]);

  if (loading) return <PageLoader />;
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
            {user?.firstName} {user?.lastName}
          </p>
        </div>
        <Link href="/dashboard/create">
          <Button leftIcon={<PlusIcon size={16} />}>{t('nav.post')}</Button>
        </Link>
      </div>

      {/* KPI row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t('status.active')}    value={stats.activeListings}     icon={<CarIcon size={18} />}         color="green" />
        <StatCard label={t('status.pending')}   value={stats.pendingListings}    icon={<ClockIcon size={18} />}       color="orange" />
        <StatCard label={t('car.views')}        value={stats.totalViews}         icon={<EyeIcon size={18} />}         color="blue" />
        <StatCard label={t('dash.inquiries')}   value={stats.inquiriesThisMonth} icon={<ChatBubbleIcon size={18} />}  color="purple" />
      </div>

      {/* Recent listings */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold text-gray-900">{t('dash.listings')}</h2>
          <Link href="/dashboard/listings" className="text-sm font-medium text-primary-600 hover:underline">
            {t('action.loadMore')} →
          </Link>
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
                    <p className="text-xs text-gray-500">{formatPrice(car.price)} · {formatMileage(car.mileage)}</p>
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

      {/* Recent inquiries */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold text-gray-900">{t('dash.inquiries')}</h2>
          <Link href="/dashboard/inquiries" className="text-sm font-medium text-primary-600 hover:underline">
            {t('action.loadMore')} →
          </Link>
        </div>
        <div className="overflow-hidden rounded-xl border border-gray-100 bg-white shadow-card">
          {recentInquiries.length === 0 ? (
            <div className="py-10 text-center text-sm text-gray-400">{t('common.noResults')}</div>
          ) : (
            <ul className="divide-y divide-gray-50">
              {recentInquiries.map((inq) => (
                <li key={inq.id} className={`flex items-start gap-4 px-4 py-3 ${!inq.read ? 'bg-blue-50/40' : ''}`}>
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-100 text-primary-600">
                    <ChatBubbleIcon size={15} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-gray-900">{inq.contactName}</p>
                    <p className="truncate text-xs text-gray-500">{inq.message.slice(0, 80)}…</p>
                    <Link href={`/cars/${inq.carSlug}`} className="text-xs text-primary-600 hover:underline">
                      {inq.carTitle}
                    </Link>
                  </div>
                  {!inq.read && (
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary-500" />
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
