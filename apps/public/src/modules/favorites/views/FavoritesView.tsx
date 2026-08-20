'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Button, PageSkeleton, EmptyState, Alert } from '@/design-system';
import { CarsListingSkeleton } from '@/modules/cars/components/CarsListingSkeleton';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useFavorites } from '@/shared/contexts/FavoritesContext';
import { getApiErrorMessage } from '@cars/shared/errors';
import { favoritesApi, fetchCarsByIds } from '@/modules/favorites/services/favoritesApi';
import { CarCard } from '@/modules/cars/components/CarCard';
import { AccountShell } from '@/modules/account/components/AccountShell';
import type { Car, Page } from '@cars/types';

const PAGE_SIZE = 12;

export function FavoritesView() {
  const { t } = useI18n();
  const { isAuthenticated } = useAuth();
  const { loaded, mode, favoriteIds } = useFavorites();
  const [page, setPage] = useState<Page<Car> | null>(null);
  const [localCars, setLocalCars] = useState<Car[]>([]);
  const [pageNum, setPageNum] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const loadServerPage = useCallback(() => {
    if (!loaded || mode !== 'server') return;

    setLoading(true);
    setErrorMessage('');
    favoritesApi
      .getList({ page: pageNum, size: PAGE_SIZE, sort: 'createdAt,desc' })
      .then(setPage)
      .catch((err: unknown) => setErrorMessage(getApiErrorMessage(err, t('common.error'), t)))
      .finally(() => setLoading(false));
  }, [loaded, mode, pageNum, t]);

  const loadLocalCars = useCallback(() => {
    if (!loaded || mode !== 'local') return;

    setLoading(true);
    setErrorMessage('');
    fetchCarsByIds(favoriteIds)
      .then(setLocalCars)
      .catch((err: unknown) => setErrorMessage(getApiErrorMessage(err, t('common.error'), t)))
      .finally(() => setLoading(false));
  }, [loaded, mode, favoriteIds, t]);

  useEffect(() => {
    setPageNum(0);
  }, [mode]);

  useEffect(() => {
    loadServerPage();
  }, [loadServerPage]);

  useEffect(() => {
    loadLocalCars();
  }, [loadLocalCars]);

  const localPage = useMemo(() => {
    const totalElements = localCars.length;
    const totalPages = Math.max(1, Math.ceil(totalElements / PAGE_SIZE));
    const number = Math.min(pageNum, totalPages - 1);
    const start = number * PAGE_SIZE;
    const content = localCars.slice(start, start + PAGE_SIZE);

    return {
      content,
      totalElements,
      totalPages,
      number,
      size: PAGE_SIZE,
      first: number === 0,
      last: number >= totalPages - 1,
      empty: content.length === 0,
    } satisfies Pick<Page<Car>, 'content' | 'totalElements' | 'totalPages' | 'number' | 'size' | 'first' | 'last' | 'empty'>;
  }, [localCars, pageNum]);

  const displayPage = mode === 'local' ? localPage : page;
  const isEmpty = !displayPage || displayPage.empty;

  if (!loaded && !displayPage) return <PageSkeleton />;
  if (errorMessage && !displayPage && localCars.length === 0) {
    return <Alert variant="error">{errorMessage}</Alert>;
  }

  function handleFavoriteRemoved() {
    if (mode === 'local') loadLocalCars();
    else loadServerPage();
  }

  const subtitle = mode === 'local' ? t('favorites.subtitleLocal') : t('favorites.subtitle');

  const body = (
    <>
      {!isAuthenticated && (
        <Alert variant="info">
          {t('favorites.guestHint')}{' '}
          <Link href="/login" className="font-medium text-primary-600 hover:underline">
            {t('nav.login')}
          </Link>
        </Alert>
      )}

      {loading ? (
        <CarsListingSkeleton count={8} />
      ) : isEmpty ? (
        <EmptyState
          icon="❤️"
          title={t('favorites.empty.title')}
          description={t('favorites.empty.desc')}
          action={
            <Link href="/elanlar">
              <Button size="sm">{t('nav.cars')}</Button>
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {displayPage.content.map((car, index) => (
              <CarCard
                key={car.id}
                car={car}
                priority={index < 4}
                onFavoriteChange={(favorited) => {
                  if (!favorited) handleFavoriteRemoved();
                }}
              />
            ))}
          </div>

          {displayPage.totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-gray-500">
              <span>{t('common.total', { count: String(displayPage.totalElements) })}</span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={displayPage.first}
                  onClick={() => setPageNum((p) => p - 1)}
                >
                  {t('common.previous')}
                </Button>
                <span>
                  {t('common.page')} {displayPage.number + 1} / {displayPage.totalPages}
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={displayPage.last}
                  onClick={() => setPageNum((p) => p + 1)}
                >
                  {t('common.next')}
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </>
  );

  if (isAuthenticated) {
    return (
      <AccountShell title={t('favorites.title')} subtitle={subtitle}>
        <div className="space-y-6">{body}</div>
      </AccountShell>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('favorites.title')}</h1>
        <p className="mt-1 text-sm text-gray-500">{subtitle}</p>
      </div>
      {body}
    </div>
  );
}
