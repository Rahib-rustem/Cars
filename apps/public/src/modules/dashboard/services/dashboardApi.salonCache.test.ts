import { beforeEach, describe, expect, it, vi } from 'vitest';

const get = vi.fn();
const put = vi.fn();
const post = vi.fn();
vi.mock('@/shared/libs/api', () => ({
  apiClient: { get: (...a: unknown[]) => get(...a), put: (...a: unknown[]) => put(...a), post: (...a: unknown[]) => post(...a) },
}));

import { dashboardApi, invalidateSalonCache } from './dashboardApi';

const SALON = { salonStatus: 'ACTIVE', published: { companyName: 'Gold Cars' } };

describe('dashboardApi.getSalon cache (2026-10-23 audit: navbar + sidebar asked twice)', () => {
  beforeEach(() => {
    get.mockReset();
    put.mockReset();
    post.mockReset();
    invalidateSalonCache();
    get.mockResolvedValue({ data: SALON });
  });

  it('two readers a moment apart share one request', async () => {
    await dashboardApi.getSalon();
    await dashboardApi.getSalon();
    expect(get).toHaveBeenCalledTimes(1);
  });

  it('concurrent readers share the in-flight request', async () => {
    await Promise.all([dashboardApi.getSalon(), dashboardApi.getSalon()]);
    expect(get).toHaveBeenCalledTimes(1);
  });

  it('a salon write drops the cache — the next read is fresh', async () => {
    await dashboardApi.getSalon();
    put.mockResolvedValue({ data: { ...SALON, published: { companyName: 'New' } } });
    await dashboardApi.saveSalonDraft({} as never);
    await dashboardApi.getSalon();
    expect(get).toHaveBeenCalledTimes(2);
  });

  it('submit / activate / deactivate / verification request all drop it', async () => {
    post.mockResolvedValue({ data: SALON });
    for (const write of [
      () => dashboardApi.submitSalon({} as never),
      () => dashboardApi.activateSalon(),
      () => dashboardApi.deactivateSalon(),
      () => dashboardApi.requestVerification({} as never),
    ]) {
      await dashboardApi.getSalon();
      const before = get.mock.calls.length;
      await write();
      await dashboardApi.getSalon();
      expect(get.mock.calls.length).toBe(before + 1);
    }
  });

  it('a failed read is not cached', async () => {
    get.mockRejectedValueOnce(new Error('offline'));
    await expect(dashboardApi.getSalon()).rejects.toThrow('offline');
    await dashboardApi.getSalon();
    expect(get).toHaveBeenCalledTimes(2);
  });

  it('the cache expires after 15 s', async () => {
    vi.useFakeTimers();
    try {
      await dashboardApi.getSalon();
      vi.advanceTimersByTime(15_001);
      await dashboardApi.getSalon();
      expect(get).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });
});
