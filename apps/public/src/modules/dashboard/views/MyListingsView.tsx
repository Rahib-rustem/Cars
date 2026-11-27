'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Button, Badge, FilterPills, EmptyState, Alert, ListingRowsSkeleton, Checkbox } from '@/design-system';
import { useConfirm, useToast } from '@cars/ui/overlays';
import { CarIcon, PlusIcon, EyeIcon, PhoneIcon, ChatBubbleIcon, BarChartIcon } from '@cars/ui/icons';
import { MarketPriceBadge } from '../components/MarketPriceBadge';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useNotifications } from '@/shared/contexts/NotificationsContext';
import { formatPrice, formatMileage, formatShortDate, carListingSlug } from '@cars/shared';
import { getApiErrorMessage } from '@cars/shared/errors';
import { localizeModerationReason } from '@cars/shared/i18n/moderationReason';
import { dashboardApi } from '../services/dashboardApi';
import { ListingActionsMenu } from '../components/ListingActionsMenu';
import { BulkPriceModal } from '../components/BulkPriceModal';
import { canManage, useDealerRole } from '../hooks/useDealerRole';
import { BumpListingButton } from '@/shared/components/BumpListingButton';
import { ListingsLoadError } from '../components/ListingsLoadError';
import { MyListingsFilter } from '@cars/types';
import type { BulkListingAction, BulkListingResult, Car, Page } from '@cars/types';
import type { FilterOption } from '@/design-system';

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

export function MyListingsView() {
  const { t, locale } = useI18n();
  const [page, setPage] = useState<Page<Car> | null>(null);
  const [pageNum, setPageNum] = useState(0);
  const [filter, setFilter] = useState<MyListingsFilter>(MyListingsFilter.ALL);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const T = t as (key: string, params?: Record<string, string>) => string;
  const confirm = useConfirm();
  const toast = useToast();
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const [priceOpen, setPriceOpen] = useState(false);
  const [bulkFailures, setBulkFailures] = useState<string[]>([]);
  // STAFF works listing by listing — no bulk tools (the server refuses them too).
  const bulkAllowed = canManage(useDealerRole());

  // "?status=DRAFT" (import result, draft-expiry notice) opens on that tab. Read once on mount —
  // useSearchParams would force a Suspense boundary on the page.
  useEffect(() => {
    const status = new URLSearchParams(window.location.search).get('status');
    if (status && (Object.values(MyListingsFilter) as string[]).includes(status)) {
      setFilter(status as MyListingsFilter);
    }
  }, []);

  const FILTER_OPTIONS: FilterOption<MyListingsFilter>[] = [
    { value: MyListingsFilter.ALL, label: t('common.all') },
    { value: MyListingsFilter.DRAFT, label: t('status.draft') },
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
        // the cause stays in the console; the dealer gets a reason and a retry (R6, 2026-11-26)
        console.error('[dashboard] loading my listings failed', err);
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

  // A selection only means something for the rows on screen.
  useEffect(() => {
    setSelected(new Set());
  }, [filter, pageNum]);

  const pageCars = page?.content ?? [];
  const selectedCars = pageCars.filter((c) => selected.has(c.id));
  const allSelected = pageCars.length > 0 && selectedCars.length === pageCars.length;

  function toggle(id: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function runBulk(action: BulkListingAction, price?: { mode: 'PERCENT' | 'AMOUNT'; value: number }) {
    if (action === 'DELETE') {
      const ok = await confirm({
        title: t('confirm.deleteListing.title'),
        message: T('dash.bulk.deleteConfirm', { count: String(selectedCars.length) }),
        confirmLabel: t('action.delete'),
        cancelLabel: t('action.cancel'),
        variant: 'danger',
      });
      if (!ok) return;
    }
    setBulkBusy(true);
    setBulkFailures([]);
    try {
      const result: BulkListingResult = await dashboardApi.bulkListings({
        action, ids: selectedCars.map((c) => c.id), price,
      });
      if (result.okCount > 0) toast.success(T('dash.bulk.done', { ok: String(result.okCount) }));
      const byId = new Map(pageCars.map((c) => [c.id, `${c.make} ${c.model} ${c.year}`]));
      setBulkFailures(result.results.filter((r) => !r.ok).map((r) => {
        const reason = getApiErrorMessage({ response: { data: { code: r.errorCode, params: r.params } } }, r.errorCode ?? '', t);
        return `${byId.get(r.id) ?? `#${r.id}`}: ${reason}`;
      }));
      setPriceOpen(false);
      setSelected(new Set());
      load();
    } catch (err: unknown) {
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    } finally {
      setBulkBusy(false);
    }
  }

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

      {errorMessage && <ListingsLoadError message={errorMessage} onRetry={load} />}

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
          {bulkFailures.length > 0 && (
            <div className="border-b border-gray-100 p-4">
              <Alert variant="warning">
                <p>{T('dash.bulk.failed', { failed: String(bulkFailures.length) })}</p>
                <ul className="mt-1 list-disc pl-5" data-testid="bulk-failures">
                  {bulkFailures.map((f) => <li key={f}>{f}</li>)}
                </ul>
              </Alert>
            </div>
          )}
          {bulkAllowed && <div className="flex items-center gap-3 border-b border-gray-100 px-4 py-2.5">
            <Checkbox
              checked={allSelected}
              indeterminate={selectedCars.length > 0 && !allSelected}
              onChange={() => setSelected(allSelected ? new Set() : new Set(pageCars.map((c) => c.id)))}
              label={<span className="text-sm text-gray-600">{t('dash.bulk.selectAll')}</span>}
            />
          </div>}
          <ul className="divide-y divide-gray-50">
            {page.content.map((car) => (
              <li key={car.id} className="relative flex flex-wrap items-start gap-4 p-4" data-testid={`listing-row-${car.id}`}>
                {bulkAllowed && <div className="relative z-20 pt-5">
                  <Checkbox
                    checked={selected.has(car.id)}
                    onChange={() => toggle(car.id)}
                    aria-label={`${t('dash.bulk.select')}: ${car.make} ${car.model} ${car.year}`}
                  />
                </div>}
                <Link
                  href={car.status === 'DRAFT' ? `/dashboard/listings/${car.id}/edit` : `/elanlar/${carListingSlug(car)}`}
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
                      href={car.status === 'DRAFT' ? `/dashboard/listings/${car.id}/edit` : `/elanlar/${carListingSlug(car)}`}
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
                  <MarketPriceBadge carId={car.id} marketPrice={car.marketPrice} />
                  {car.createdByName && (
                    <p className="mt-0.5 text-xs text-gray-400" data-testid={`created-by-${car.id}`}>
                      {T('dash.listing.createdBy', { name: car.createdByName })}
                    </p>
                  )}
                  {car.status === 'DRAFT' && (
                    <div className="relative z-20 mt-2 flex flex-wrap items-center gap-3">
                      <span className="text-xs text-gray-500">{t('dash.listing.draftHint')}</span>
                      <Link href={`/dashboard/listings/${car.id}/edit`}>
                        <Button size="sm">{t('dash.listing.publishDraft')}</Button>
                      </Link>
                    </div>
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

      {bulkAllowed && selectedCars.length > 0 && (
        <div
          className="sticky bottom-4 z-30 flex flex-wrap items-center gap-2 rounded-xl border border-gray-200 bg-white p-3 shadow-lg"
          role="toolbar"
          aria-label={T('dash.bulk.selected', { count: String(selectedCars.length) })}
          data-testid="bulk-bar"
        >
          <span className="mr-auto text-sm font-medium text-gray-900">
            {T('dash.bulk.selected', { count: String(selectedCars.length) })}
          </span>
          <Button size="sm" variant="secondary" disabled={bulkBusy} onClick={() => runBulk('MARK_SOLD')}>{t('dash.bulk.markSold')}</Button>
          <Button size="sm" variant="secondary" disabled={bulkBusy} onClick={() => runBulk('BUMP')}>{t('dash.bulk.bump')}</Button>
          <Button size="sm" variant="secondary" disabled={bulkBusy} onClick={() => setPriceOpen(true)}>{t('dash.bulk.changePrice')}</Button>
          <Button size="sm" variant="danger" disabled={bulkBusy} onClick={() => runBulk('DELETE')}>{t('dash.bulk.delete')}</Button>
          <Button size="sm" variant="ghost" disabled={bulkBusy} onClick={() => setSelected(new Set())}>{t('dash.bulk.clear')}</Button>
        </div>
      )}

      <BulkPriceModal
        open={priceOpen}
        cars={selectedCars}
        busy={bulkBusy}
        onClose={() => setPriceOpen(false)}
        onApply={(price) => runBulk('CHANGE_PRICE', price)}
      />
    </div>
  );
}
