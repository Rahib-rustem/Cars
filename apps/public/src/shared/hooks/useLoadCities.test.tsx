import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const get = vi.fn();
vi.mock('@/shared/libs/api', () => ({ apiClient: { get: (...a: unknown[]) => get(...a) } }));

let locale = 'az';
vi.mock('@/shared/contexts/I18nContext', () => ({ useI18n: () => ({ locale }) }));

import { resetCitiesCache, useLoadCities } from './useLoadCities';

const BAKU = [{ id: 1, name: 'Bakı' }];

describe('useLoadCities', () => {
  beforeEach(() => {
    get.mockReset();
    resetCitiesCache();
    locale = 'az';
  });

  it('several pickers asking for the full list share ONE request', async () => {
    get.mockResolvedValue({ data: BAKU });
    const a = renderHook(() => useLoadCities()).result.current;
    const b = renderHook(() => useLoadCities()).result.current;
    const [x, y, z] = await Promise.all([a(''), b(''), a('  ')]);
    expect(x).toEqual(BAKU);
    expect(y).toBe(x);
    expect(z).toBe(x);
    expect(get).toHaveBeenCalledTimes(1);
  });

  it('each locale has its own list', async () => {
    get.mockResolvedValue({ data: BAKU });
    await renderHook(() => useLoadCities()).result.current('');
    locale = 'ru';
    await renderHook(() => useLoadCities()).result.current('');
    expect(get).toHaveBeenCalledTimes(2);
    expect(get.mock.calls[1][1].headers['Accept-Language']).toBe('ru');
  });

  it('a failed load is not cached — the next call retries', async () => {
    get.mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ data: BAKU });
    const load = renderHook(() => useLoadCities()).result.current;
    await expect(load('')).rejects.toThrow('offline');
    await expect(load('')).resolves.toEqual(BAKU);
    expect(get).toHaveBeenCalledTimes(2);
  });

  it('searches always go to the server', async () => {
    get.mockResolvedValue({ data: BAKU });
    const load = renderHook(() => useLoadCities()).result.current;
    await load('Bak');
    await load('Bak');
    expect(get).toHaveBeenCalledTimes(2);
    expect(get.mock.calls[0][1].params).toEqual({ search: 'Bak' });
  });
});
