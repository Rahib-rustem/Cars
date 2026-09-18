'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { extractApiErrorBody } from '@cars/shared/errors';
import { useToast } from '@cars/ui/overlays';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { favoritesApi } from '@/modules/favorites/services/favoritesApi';
import {
  localFavoritesStorage,
  LocalFavoritesLimitError,
} from '@/modules/favorites/services/localFavoritesStorage';

export type FavoritesMode = 'local' | 'server';

interface FavoritesContextValue {
  loaded: boolean;
  mode: FavoritesMode;
  favoriteIds: number[];
  isFavorited: (carId: number) => boolean;
  add: (carId: number) => Promise<void>;
  remove: (carId: number) => Promise<void>;
  refresh: () => Promise<void>;
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

async function mergeLocalFavoritesToServer(): Promise<number> {
  const localIds = localFavoritesStorage.getIds();
  if (localIds.length === 0) return 0;

  let synced = 0;
  for (const carId of localIds) {
    try {
      await favoritesApi.add(carId);
      synced++;
    } catch (err: unknown) {
      const body = extractApiErrorBody(err);
      if (body?.code === 'favorite.limit_reached') break;
    }
  }

  localFavoritesStorage.clear();
  return synced;
}

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  const toast = useToast();
  const { isAuthenticated, isLoading } = useAuth();
  const [ids, setIds] = useState<Set<number>>(new Set());
  const [loaded, setLoaded] = useState(false);
  const [mode, setMode] = useState<FavoritesMode>('local');
  const wasAuthenticatedRef = useRef(false);

  const refresh = useCallback(async () => {
    if (!isAuthenticated) {
      const localIds = localFavoritesStorage.getIds();
      setIds(new Set(localIds));
      setMode('local');
      setLoaded(true);
      return;
    }

    const list = await favoritesApi.getIds();
    setIds(new Set(list));
    setMode('server');
    setLoaded(true);
  }, [isAuthenticated]);

  useEffect(() => {
    let cancelled = false;

    // Local favorites are always synchronously knowable — a guest's own device storage,
    // not gated on anything server-side — so show them immediately on every pass,
    // including while auth is still resolving (isLoading=true). Only the *server* path
    // below actually needs to wait: AuthContext no longer has a server-cookie hint (see
    // its own comment), so isLoading now briefly starts true for every visitor, guest or
    // not — waiting on it here to render even local favorites used to show every card as
    // unfavorited for a beat, then "pop" to correct once isLoading resolved (istifadəçi,
    // 2026-09-18: "sanki iki dəfə load olur").
    if (isLoading || !isAuthenticated) {
      const localIds = localFavoritesStorage.getIds();
      if (!cancelled) {
        setIds(new Set(localIds));
        setMode('local');
        setLoaded(true);
      }
    }
    if (isLoading) return;

    async function load() {
      if (!isAuthenticated) {
        wasAuthenticatedRef.current = false;
        return; // Local favorites already set above — nothing further to do for a guest.
      }

      setLoaded(false);
      const justLoggedIn = !wasAuthenticatedRef.current;
      wasAuthenticatedRef.current = true;

      try {
        if (justLoggedIn) {
          const synced = await mergeLocalFavoritesToServer();
          if (synced > 0) {
            toast.success(t('favorites.synced', { count: String(synced) }));
          }
        }
        const list = await favoritesApi.getIds();
        if (!cancelled) {
          setIds(new Set(list));
          setMode('server');
          setLoaded(true);
        }
      } catch {
        if (!cancelled) setLoaded(true);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [isLoading, isAuthenticated, t, toast]);

  const add = useCallback(async (carId: number) => {
    if (!isAuthenticated) {
      localFavoritesStorage.add(carId);
      setIds((prev) => new Set(prev).add(carId));
      return;
    }
    await favoritesApi.add(carId);
    setIds((prev) => new Set(prev).add(carId));
  }, [isAuthenticated]);

  const remove = useCallback(async (carId: number) => {
    if (!isAuthenticated) {
      localFavoritesStorage.remove(carId);
      setIds((prev) => {
        const next = new Set(prev);
        next.delete(carId);
        return next;
      });
      return;
    }
    await favoritesApi.remove(carId);
    setIds((prev) => {
      const next = new Set(prev);
      next.delete(carId);
      return next;
    });
  }, [isAuthenticated]);

  const favoriteIds = useMemo(() => [...ids], [ids]);

  const value = useMemo<FavoritesContextValue>(
    () => ({
      loaded,
      mode,
      favoriteIds,
      isFavorited: (carId) => ids.has(carId),
      add,
      remove,
      refresh,
    }),
    [loaded, mode, favoriteIds, ids, add, remove, refresh],
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites() {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error('useFavorites must be used inside FavoritesProvider');
  return ctx;
}

export { LocalFavoritesLimitError };
