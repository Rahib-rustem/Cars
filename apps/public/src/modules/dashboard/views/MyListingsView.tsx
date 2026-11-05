'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Button, Badge, FilterPills, EmptyState, Alert, ListingRowsSkeleton } from '@/design-system';
import { CarIcon, PlusIcon, EyeIcon, PhoneIcon, ChatBubbleIcon, BarChartIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useNotifications } from '@/shared/contexts/NotificationsContext';
import { formatPrice, formatMileage, formatShortDate, carListingSlug } from '@cars/shared';
import { getApiErrorMessage } from '@cars/shared/errors';
import { localizeModerationReason } from '@cars/shared/i18n/moderationReason';
import { dashboardApi } from '../services/dashboardApi';
import { ListingActionsMenu } from '../components/ListingActionsMenu';
import { BumpListingButton } from '@/shared/components/BumpListingButton';
import { MyListingsFilter } from '@cars/types';
import type { Car, Page } from '@cars/types';
import type { FilterOption } from '@/design-system';

const STATUS_COLOR = {
  PENDING_REVIEW: 'orange',
  ACTIVE: 'green',
  REJECTED: 'red',
  SOLD: 'blue',
  ARCHIVED: 'gray',
  EXPIRED: 'gray',
} as const;

const STATUS_I18N: Record<string, string> = {
  PENDING_REVIEW: 'pending',
  ACTIVE: 'active',
  REJECTED: 'rejected',
  SOLD: 'sold',
  ARCHIVED: 'archived',
  EXPIRED: 'expired',
};

export function MyListingsView() {
  const { t, locale } = useI18n();
  const [page, setPage] = useState<Page<Car> | null>(null);
  const [pageNum, setPageNum] = useState(0);
  const [filter, setFilter] = useState<MyListingsFilter>(MyListingsFilter.ALL);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const FILTER_OPTIONS: FilterOption<MyListingsFilter>[] = [
    { value: MyListingsFilter.ALL, label: t('common.all') },
    { value: MyListingsFilter.ACTIVE, label: t('status.active') },
    { value: MyListingsFilter.PENDING_REVIEW, label: t('status.pending') },
    { value: MyListingsFilter.REJECTED, label: t('status.rejected') },
    { value: MyListingsFilter.SOLD, label: t('status.sold') },
    { value: MyListingsFilter.ARCHIVED, label: t('status.archived') },
    { value: MyListingsFilter.EXPIRED, label: t('status.expired') },
  ];

  // Guards against out-of-order responses (e.g. React StrictMode's dev-mode double-invoke,
  // or a fast delete-then-reload) letting a stale earlier call's response overwrite fresher
  // state — only the most recently *initiated* call is allowed to commit its result.
  const loadGen = useRef(0);

  const load = useCallback(() => {
    const gen = ++loadGen.current;
    setLoading(true);
    setErrorMessage('');
    const params: Record<string, string> = {
      size: '20',
      page: String(pageNum),
      sort: 'createdAt,desc',
    };
    if (filter) params.status = filter;
    dashboardApi.getMyListings(params)
      .then((p) => {
        if (loadGen.current !== gen) return;
        setPage(p);
      })
      .catch((err: unknown) => {
        if (loadGen.current !== gen) return;
        setErrorMessage(getApiErrorMessage(err, t('common.error'), t));
      })
      .finally(() => {
        if (loadGen.current !== gen) return;
        setLoading(false);
      });
  }, [filter, pageNum, t]);

  useEffect(() => {
    setPageNum(0);
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  // A moderation decision (approve/reject) lands as a WS-pushed notification, but this list's
  // own data is fetched separately — without this, the status badge (Pending → Rejected/Active)
  // only updates on the next full page load, even though the notification bell updates live.
  const { items: notifications } = useNotifications();
  const latestNotificationId = notifications[0]?.id;
  const seenLatestRef = useRef(latestNotificationId);
  useEffect(() => {
    if (latestNotificationId === undefined || latestNotificationId === seenLatestRef.current) {
      return;
    }
    seenLatestRef.current = latestNotificationId;
    const category = notifications[0]?.category;
    if (category === 'CAR_APPROVED' || category === 'CAR_REJECTED') {
      load();
    }
  }, [latestNotificationId, notifications, load]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">{t('dash.listings')}</h1>
        <Link href="/dashboard/create">
          <Button size="sm" leftIcon={<PlusIcon size={15} />}>{t('nav.post')}</Button>
        </Link>
      </div>

      <FilterPills
        options={FILTER_OPTIONS}
        value={filter}
        onChange={(v) => setFilter(v as MyListingsFilter)}
      />

      {errorMessage && <Alert variant="error">{errorMessage}</Alert>}

      {loading ? (
        <ListingRowsSkeleton rows={6} />
      ) : !page || page.empty ? (
        <EmptyState
          icon={<CarIcon size={44} strokeWidth={1} />}
          title={t('common.noResults')}
          description={t('admin.cars.empty.desc')}
        />
      ) : (
        <div className="rounded-xl border border-gray-100 bg-white shadow-card">
          <ul className="divide-y divide-gray-50">
            {page.content.map((car) => (
              <li key={car.id} className="relative flex flex-wrap items-start gap-4 p-4">
                <Link
                  href={`/elanlar/${carListingSlug(car)}`}
                  className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-gray-100"
                  aria-hidden="true"
                  tabIndex={-1}
                >
                  {car.primaryImageUrl ? (
                    <Image src={car.primaryImageUrl} alt="" fill className="object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-gray-300">
                      <CarIcon size={24} />
                    </div>
                  )}
                </Link>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/elanlar/${carListingSlug(car)}`}
                      className="font-semibold text-gray-900 hover:text-primary-600"
                    >
                      {car.make} {car.model} {car.year}
                    </Link>
                    <Badge variant={STATUS_COLOR[car.status]}>
                      {t(`status.${STATUS_I18N[car.status]}` as Parameters<typeof t>[0])}
                    </Badge>
                  </div>
                  <p className="mt-0.5 text-sm text-gray-500">
                    {formatPrice(car.price, car.priceCurrency ?? 'AZN')} · {formatMileage(car.mileage, locale, car.mileageUnit ?? 'km')} · {car.viewCount}{' '}
                    {t('car.views')} · {formatShortDate(car.createdAt)}
                  </p>
                  {car.stats30d && (
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500" data-testid={`listing-stats30d-${car.id}`}>
                      <span className="text-gray-400">{t('dash.stats.last30')}:</span>
                      <span className="inline-flex items-center gap-1" title={t('dash.stats.views')}>
                        <EyeIcon size={13} aria-hidden /> <span className="tabular-nums">{car.stats30d.views}</span>
                        <span className="sr-only">{t('dash.stats.views')}</span>
                      </span>
                      <span className="inline-flex items-center gap-1" title={t('dash.stats.phoneReveals')}>
                        <PhoneIcon size={13} aria-hidden /> <span className="tabular-nums">{car.stats30d.phoneReveals}</span>
                        <span className="sr-only">{t('dash.stats.phoneReveals')}</span>
                      </span>
                      <span className="inline-flex items-center gap-1" title={t('dash.stats.inquiries')}>
                        <ChatBubbleIcon size={13} aria-hidden /> <span className="tabular-nums">{car.stats30d.inquiries}</span>
                        <span className="sr-only">{t('dash.stats.inquiries')}</span>
                      </span>
                      <Link href={`/dashboard/listings/${car.id}/stats`} className="relative z-20 inline-flex items-center gap-1 font-medium text-primary-600 hover:underline">
                        <BarChartIcon size={13} aria-hidden /> {t('dash.stats.open')}
                      </Link>
                    </p>
                  )}
                  {car.status === 'REJECTED' && car.rejectionReason && (
                    <p className="mt-1 text-xs text-red-500">
                      {localizeModerationReason(car.rejectionReason, t)}
                    </p>
                  )}
                  <div className="relative z-20 mt-2 flex flex-wrap items-center gap-3">
                    <ListingActionsMenu id={car.id} status={car.status} onDone={load} />
                    {(car.status === 'ACTIVE' || car.status === 'EXPIRED') && (
                      <BumpListingButton
                        carId={car.id}
                        createdAt={car.createdAt}
                        bumpedAt={car.bumpedAt}
                        onBumped={load}
                        variant="inline"
                        mode={car.status === 'EXPIRED' ? 'reactivate' : 'bump'}
                      />
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 px-4 py-3 text-sm text-gray-500">
            <span>{t('common.total', { count: String(page.totalElements) })}</span>
            {page.totalPages > 1 && (
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={page.first}
                  onClick={() => setPageNum((p) => p - 1)}
                >
                  {t('common.previous')}
                </Button>
                <span>
                  {t('common.page')} {page.number + 1} / {page.totalPages}
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={page.last}
                  onClick={() => setPageNum((p) => p + 1)}
                >
                  {t('common.next')}
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
