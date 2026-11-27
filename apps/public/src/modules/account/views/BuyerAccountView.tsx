'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Button,
  Badge,
  FilterPills,
  EmptyState,
  ListingRowsSkeleton,
  BuyerAccountSkeleton,
} from '@/design-system';
import { CarIcon, PlusIcon, EyeIcon } from '@cars/ui/icons';
import { ListingImage } from '@/shared/components/ListingImage';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useNotifications } from '@/shared/contexts/NotificationsContext';
import { formatPrice, formatMileage, formatShortDate, carListingSlug } from '@cars/shared';
import { getApiErrorMessage } from '@cars/shared/errors';
import { localizeModerationReason } from '@cars/shared/i18n/moderationReason';
import { accountApi, type AccountSummary } from '../services/accountApi';
import { ListingActionsMenu } from '@/modules/dashboard/components/ListingActionsMenu';
import { ListingsLoadError } from '@/modules/dashboard/components/ListingsLoadError';
import { AccountShell } from '../components/AccountShell';
import { MyListingsFilter } from '@cars/types';
import type { Car, Page } from '@cars/types';
import type { FilterOption } from '@/design-system';
import type { TranslationKey } from '@cars/shared/i18n';

const STATUS_COLOR = {
  DRAFT: 'gray',
  PENDING_REVIEW: 'orange',
  ACTIVE: 'green',
  REJECTED: 'red',
  SOLD: 'blue',
  ARCHIVED: 'gray',
  EXPIRED: 'gray',
} as const;

const STATUS_I18N: Record<string, string> = {
  DRAFT: 'draft',
  PENDING_REVIEW: 'pending',
  ACTIVE: 'active',
  REJECTED: 'rejected',
  SOLD: 'sold',
  ARCHIVED: 'archived',
  EXPIRED: 'expired',
};

/** /account — listings only. Personal info lives on /account/profile. */
export function BuyerAccountView() {
  const { t, locale } = useI18n();
  const [summary, setSummary] = useState<AccountSummary | null>(null);
  const [page, setPage] = useState<Page<Car> | null>(null);
  const [pageNum, setPageNum] = useState(0);
  const [filter, setFilter] = useState<MyListingsFilter>(MyListingsFilter.ALL);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  /** Count suffix only where the summary actually has the number — never fabricate one. */
  function withCount(label: string, count?: number): string {
    return count != null ? `${label} (${count})` : label;
  }

  const FILTER_OPTIONS: FilterOption<MyListingsFilter>[] = [
    { value: MyListingsFilter.ALL, label: withCount(t('common.all'), summary?.totalListings) },
    { value: MyListingsFilter.ACTIVE, label: withCount(t('status.active'), summary?.activeListings) },
    { value: MyListingsFilter.PENDING_REVIEW, label: withCount(t('status.pending'), summary?.pendingListings) },
    { value: MyListingsFilter.REJECTED, label: t('status.rejected') },
    { value: MyListingsFilter.SOLD, label: t('status.sold') },
    { value: MyListingsFilter.ARCHIVED, label: t('status.archived') },
  ];

  // Guards against out-of-order responses (e.g. React StrictMode's dev-mode double-invoke,
  // or a fast delete-then-reload) letting a stale earlier call's response overwrite fresher
  // state — only the most recently *initiated* call is allowed to commit its result.
  const loadGen = useRef(0);

  const loadListings = useCallback(() => {
    const gen = ++loadGen.current;
    setLoading(true);
    setErrorMessage('');
    const params: Record<string, string> = {
      size: '20',
      page: String(pageNum),
      sort: 'createdAt,desc',
    };
    if (filter) params.status = filter;

    Promise.all([accountApi.getSummary(), accountApi.getListings(params)])
      .then(([s, p]) => {
        if (loadGen.current !== gen) return;
        setSummary(s);
        setPage(p);
      })
      .catch((err: unknown) => {
        if (loadGen.current !== gen) return;
        // the cause stays in the console; the seller gets a reason and a retry (R6, 2026-11-26)
        console.error('[account] loading my listings failed', err);
        setErrorMessage(getApiErrorMessage(err, t('account.listings.loadFailed'), t));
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
    loadListings();
  }, [loadListings]);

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
      loadListings();
    }
  }, [latestNotificationId, notifications, loadListings]);

  if (loading && !page) return <BuyerAccountSkeleton />;
  if (errorMessage && !page) return <ListingsLoadError message={errorMessage} onRetry={loadListings} />;

  return (
    <AccountShell
      title={t('account.myListings')}
      subtitle={
        summary
          ? t('account.listings.stats', {
              total: String(summary.totalListings),
              active: String(summary.activeListings),
              pending: String(summary.pendingListings),
            })
          : t('account.listings.subtitle')
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2.5 rounded-xl bg-gray-50/70 px-3 py-2.5">
          <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wide text-gray-400">
            {t('car.status')}
          </span>
          <FilterPills
            options={FILTER_OPTIONS}
            value={filter}
            onChange={(v) => setFilter(v as MyListingsFilter)}
          />
        </div>

        {errorMessage ? <ListingsLoadError message={errorMessage} onRetry={loadListings} /> : null}

        {loading ? (
          <ListingRowsSkeleton rows={5} />
        ) : !page || page.empty ? (
          <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50/60 px-6 py-14">
            <EmptyState
              icon={<CarIcon size={44} strokeWidth={1} />}
              title={t('account.noListings.title')}
              description={t('account.noListings.desc')}
              action={
                <Link href="/elanlar/yarat">
                  <Button size="sm" leftIcon={<PlusIcon size={15} />}>
                    {t('nav.post')}
                  </Button>
                </Link>
              }
            />
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <ul className="divide-y divide-gray-100">
              {page.content.map((car) => (
                <li
                  key={car.id}
                  className="group relative flex gap-3 p-3.5 transition-colors hover:bg-gray-50/80 sm:gap-4 sm:p-4"
                >
                  <Link
                    href={`/elanlar/${carListingSlug(car)}`}
                    className="relative h-[4.5rem] w-[6.5rem] shrink-0 overflow-hidden rounded-xl bg-gray-100 sm:h-20 sm:w-28"
                    aria-hidden="true"
                    tabIndex={-1}
                  >
                    {car.primaryImageUrl ? (
                      <ListingImage
                        src={car.primaryImageUrl}
                        alt=""
                        fill
                        className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-gray-300">
                        <CarIcon size={28} />
                      </div>
                    )}
                  </Link>

                  <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/elanlar/${carListingSlug(car)}`}
                          className="truncate text-[15px] font-semibold text-gray-900 hover:text-primary-700"
                        >
                          {car.make} {car.model} {car.year}
                        </Link>
                        <Badge variant={STATUS_COLOR[car.status]}>
                          {t(`status.${STATUS_I18N[car.status]}` as TranslationKey)}
                        </Badge>
                      </div>
                      <p className="mt-1 text-base font-bold tabular-nums text-gray-900">
                        {formatPrice(car.price, car.priceCurrency ?? 'AZN')}
                      </p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-gray-500">
                        <span>{formatMileage(car.mileage, locale, car.mileageUnit ?? 'km')}</span>
                        <span className="text-gray-300" aria-hidden>
                          ·
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <EyeIcon size={12} />
                          {car.viewCount}
                        </span>
                        <span className="text-gray-300" aria-hidden>
                          ·
                        </span>
                        <span>{formatShortDate(car.createdAt)}</span>
                      </p>
                      {car.status === 'REJECTED' && car.rejectionReason ? (
                        <p className="mt-2 text-xs leading-snug text-red-600">
                          {localizeModerationReason(car.rejectionReason, t)}
                        </p>
                      ) : null}
                    </div>

                    <div className="relative z-20 shrink-0 self-start">
                      <ListingActionsMenu
                        id={car.id}
                        status={car.status}
                        onDone={loadListings}
                        editPath={`/account/listings/${car.id}/edit`}
                      />
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 bg-gray-50/50 px-4 py-3 text-sm text-gray-500">
              <span>{t('common.total', { count: String(page.totalElements) })}</span>
              {page.totalPages > 1 ? (
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={page.first}
                    onClick={() => setPageNum((p) => p - 1)}
                  >
                    {t('common.previous')}
                  </Button>
                  <span className="tabular-nums">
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
              ) : null}
            </div>
          </div>
        )}
      </div>
    </AccountShell>
  );
}
