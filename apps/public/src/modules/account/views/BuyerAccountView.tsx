'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button, Badge, FilterPills, EmptyState, Alert, Card, CardBody, ListingRowsSkeleton, BuyerAccountSkeleton, Skeleton } from '@/design-system';
import { CarIcon, PlusIcon, PhoneIcon } from '@cars/ui/icons';
import { ListingImage } from '@/shared/components/ListingImage';
import { useI18n } from '@/shared/contexts/I18nContext';
import { formatPrice, formatMileage, formatShortDate } from '@cars/shared';
import { getApiErrorMessage } from '@cars/shared/errors';
import { accountApi, type AccountSummary } from '../services/accountApi';
import { ListingActionsMenu } from '@/modules/dashboard/components/ListingActionsMenu';
import { AccountTabs } from '../components/AccountTabs';
import { MyListingsFilter } from '@cars/types';
import type { Car, Page } from '@cars/types';
import type { FilterOption } from '@cars/ui/components';

const STATUS_COLOR = {
  PENDING_REVIEW: 'orange',
  ACTIVE: 'green',
  REJECTED: 'red',
  SOLD: 'blue',
  ARCHIVED: 'gray',
} as const;

const STATUS_I18N: Record<string, string> = {
  PENDING_REVIEW: 'pending',
  ACTIVE: 'active',
  REJECTED: 'rejected',
  SOLD: 'sold',
  ARCHIVED: 'archived',
};

export function BuyerAccountView() {
  const { t } = useI18n();
  const [summary, setSummary] = useState<AccountSummary | null>(null);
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
  ];

  const loadListings = useCallback(() => {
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
        setSummary(s);
        setPage(p);
      })
      .catch((err: unknown) => setErrorMessage(getApiErrorMessage(err, t('common.error'), t)))
      .finally(() => setLoading(false));
  }, [filter, pageNum, t]);

  useEffect(() => {
    setPageNum(0);
  }, [filter]);

  useEffect(() => {
    loadListings();
  }, [loadListings]);

  if (loading && !page) return <BuyerAccountSkeleton />;
  if (errorMessage && !page) return <Alert variant="error">{errorMessage}</Alert>;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t('account.title')}</h1>
          <p className="mt-1 text-sm text-gray-500">{t('account.subtitle')}</p>
        </div>
        <Link href="/cars/create">
          <Button leftIcon={<PlusIcon size={16} />}>{t('nav.post')}</Button>
        </Link>
      </div>

      <AccountTabs />

      {summary ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardBody className="py-4">
              <p className="text-xs text-gray-400">{t('account.stats.total')}</p>
              <p className="text-2xl font-bold text-gray-900">{summary.totalListings}</p>
            </CardBody>
          </Card>
          <Card>
            <CardBody className="py-4">
              <p className="text-xs text-gray-400">{t('status.active')}</p>
              <p className="text-2xl font-bold text-green-600">{summary.activeListings}</p>
            </CardBody>
          </Card>
          <Card>
            <CardBody className="py-4">
              <p className="text-xs text-gray-400">{t('status.pending')}</p>
              <p className="text-2xl font-bold text-orange-600">{summary.pendingListings}</p>
            </CardBody>
          </Card>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-3" aria-busy="true">
          {Array.from({ length: 3 }, (_, i) => (
            <Card key={i}>
              <CardBody className="py-4">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="mt-2 h-8 w-12" />
              </CardBody>
            </Card>
          ))}
        </div>
      )}

      <Card>
        <CardBody>
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-50 text-primary-600">
              <PhoneIcon size={18} />
            </span>
            <div>
              <p className="text-xs text-gray-400">{t('auth.phone')}</p>
              <p className="font-medium text-gray-900">{summary?.phone || '—'}</p>
            </div>
          </div>
        </CardBody>
      </Card>

      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-gray-900">{t('account.myListings')}</h2>

        <FilterPills
          options={FILTER_OPTIONS}
          value={filter}
          onChange={(v) => setFilter(v as MyListingsFilter)}
        />

        {loading ? (
          <ListingRowsSkeleton rows={5} />
        ) : !page || page.empty ? (
          <EmptyState
            icon="🚗"
            title={t('account.noListings.title')}
            description={t('account.noListings.desc')}
            action={
              <Link href="/cars/create">
                <Button size="sm">{t('nav.post')}</Button>
              </Link>
            }
          />
        ) : (
          <div className="rounded-xl border border-gray-100 bg-white shadow-card">
            <ul className="divide-y divide-gray-50">
              {page.content.map((car) => (
                <li key={car.id} className="relative flex flex-wrap items-start gap-4 p-4">
                  <Link
                    href={`/cars/${car.slug}`}
                    className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-gray-100"
                  >
                    {car.primaryImageUrl ? (
                      <ListingImage src={car.primaryImageUrl} alt="" fill className="object-cover" />
                    ) : (
                      <div className="flex h-full items-center justify-center text-gray-300">
                        <CarIcon size={24} />
                      </div>
                    )}
                  </Link>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/cars/${car.slug}`}
                        className="font-semibold text-gray-900 hover:text-primary-600"
                      >
                        {car.make} {car.model} {car.year}
                      </Link>
                      <Badge variant={STATUS_COLOR[car.status]}>
                        {t(`status.${STATUS_I18N[car.status]}` as Parameters<typeof t>[0])}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-sm text-gray-500">
                      {formatPrice(car.price)} · {formatMileage(car.mileage)} · {car.viewCount}{' '}
                      {t('car.views')} · {formatShortDate(car.createdAt)}
                    </p>
                    {car.status === 'REJECTED' && car.rejectionReason && (
                      <p className="mt-1 text-xs text-red-500">{car.rejectionReason}</p>
                    )}
                  <div className="mt-2 relative z-20">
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
    </div>
  );
}
