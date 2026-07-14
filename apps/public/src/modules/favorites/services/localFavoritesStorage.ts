import { storage } from '@cars/shared';

const STORAGE_KEY = 'cars_favorites_local';
export const LOCAL_FAVORITES_MAX = 50;

export class LocalFavoritesLimitError extends Error {
  readonly code = 'favorite.limit_reached';

  constructor() {
    super('Local favorites limit reached');
    this.name = 'LocalFavoritesLimitError';
  }
}

function parseIds(raw: string | null): number[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is number => typeof id === 'number' && Number.isInteger(id) && id > 0);
  } catch {
    return [];
  }
}

export const localFavoritesStorage = {
  getIds(): number[] {
    return parseIds(storage.get(STORAGE_KEY));
  },

  setIds(ids: number[]): void {
    const unique = [...new Set(ids)].slice(0, LOCAL_FAVORITES_MAX);
    storage.set(STORAGE_KEY, JSON.stringify(unique));
  },

  add(carId: number): void {
    const ids = parseIds(storage.get(STORAGE_KEY));
    if (ids.includes(carId)) return;
    if (ids.length >= LOCAL_FAVORITES_MAX) {
      throw new LocalFavoritesLimitError();
    }
    localFavoritesStorage.setIds([carId, ...ids]);
  },

  remove(carId: number): void {
    localFavoritesStorage.setIds(parseIds(storage.get(STORAGE_KEY)).filter((id) => id !== carId));
  },

  clear(): void {
    storage.remove(STORAGE_KEY);
  },
};
