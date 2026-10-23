import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios';
import { createApiClient } from '@cars/api-client';

/**
 * CSRF on demand (2026-10-23 API audit): the XSRF-TOKEN cookie used to be fetched on every page
 * load and before every refresh. Now only a mutating call without the cookie fetches it, and a
 * 403 (stale cookie) takes a fresh one and retries once. Shared by the public and admin apps.
 */
type Reply = { status: number; data?: unknown; setCsrf?: string };

function adapter(seen: string[], reply: (c: InternalAxiosRequestConfig) => Reply): AxiosAdapter {
  return async (config) => {
    const header = (config.headers?.['X-XSRF-TOKEN'] as string | undefined) ?? '-';
    seen.push(`${config.method?.toUpperCase()} ${config.url} csrf=${header}`);
    const r = reply(config);
    if (r.setCsrf) document.cookie = `XSRF-TOKEN=${r.setCsrf}; path=/`;
    const response = { data: r.data ?? {}, status: r.status, statusText: String(r.status), headers: {}, config };
    if (r.status >= 400) throw new AxiosError(String(r.status), AxiosError.ERR_BAD_REQUEST, config, null, response);
    return response;
  };
}

function clearCsrfCookie() {
  document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
}

describe('api-client CSRF on demand', () => {
  beforeEach(clearCsrfCookie);
  afterEach(clearCsrfCookie);

  it('GET requests never fetch a CSRF token', async () => {
    const seen: string[] = [];
    const client = createApiClient({ baseURL: '/api' });
    client.defaults.adapter = adapter(seen, () => ({ status: 200 }));
    await client.get('/vehicle/meta');
    await client.get('/auth/me');
    expect(seen).toEqual(['GET /vehicle/meta csrf=-', 'GET /auth/me csrf=-']);
  });

  it('a mutating call without the cookie fetches it once, then sends it', async () => {
    const seen: string[] = [];
    const client = createApiClient({ baseURL: '/api' });
    client.defaults.adapter = adapter(seen, (c) => (c.url === '/auth/csrf' ? { status: 200, setCsrf: 'tok1' } : { status: 200 }));
    await Promise.all([client.post('/account/favorites/1'), client.post('/account/favorites/2')]);
    expect(seen.filter((s) => s.startsWith('GET /auth/csrf'))).toHaveLength(1); // shared, not one per call
    expect(seen).toContain('POST /account/favorites/1 csrf=tok1');
    expect(seen).toContain('POST /account/favorites/2 csrf=tok1');
  });

  it('with the cookie already present, no token request at all', async () => {
    document.cookie = 'XSRF-TOKEN=present; path=/';
    const seen: string[] = [];
    const client = createApiClient({ baseURL: '/api' });
    client.defaults.adapter = adapter(seen, () => ({ status: 200 }));
    await client.put('/account/profile', {});
    expect(seen).toEqual(['PUT /account/profile csrf=present']);
  });

  it('a stale cookie (403) takes a fresh token and retries the call once', async () => {
    document.cookie = 'XSRF-TOKEN=stale; path=/';
    const seen: string[] = [];
    const client = createApiClient({ baseURL: '/api' });
    client.defaults.adapter = adapter(seen, (c) => {
      if (c.url === '/auth/csrf') return { status: 200, setCsrf: 'fresh' };
      return c.headers?.['X-XSRF-TOKEN'] === 'fresh' ? { status: 200, data: { ok: true } } : { status: 403 };
    });
    const res = await client.post('/account/favorites/1');
    expect(res.data).toEqual({ ok: true });
    expect(seen).toEqual([
      'POST /account/favorites/1 csrf=stale',
      'GET /auth/csrf csrf=-',
      'POST /account/favorites/1 csrf=fresh',
    ]);
  });

  it('a real 403 (forbidden) is retried only once, then surfaces', async () => {
    document.cookie = 'XSRF-TOKEN=ok; path=/';
    const seen: string[] = [];
    const client = createApiClient({ baseURL: '/api' });
    client.defaults.adapter = adapter(seen, (c) => (c.url === '/auth/csrf' ? { status: 200, setCsrf: 'ok' } : { status: 403 }));
    await expect(client.delete('/admin/thing')).rejects.toMatchObject({ response: { status: 403 } });
    expect(seen.filter((s) => s.startsWith('DELETE'))).toHaveLength(2);
  });

  it('expired access token: one refresh (with its token fetched on demand), then the call succeeds', async () => {
    const seen: string[] = [];
    let refreshed = false;
    const onUnauthorized = vi.fn();
    const client = createApiClient({ baseURL: '/api', onUnauthorized });
    client.defaults.adapter = adapter(seen, (c) => {
      if (c.url === '/auth/csrf') return { status: 200, setCsrf: 't' };
      if (c.url === '/auth/refresh') {
        refreshed = true;
        return { status: 200 };
      }
      return refreshed ? { status: 200, data: { id: 1 } } : { status: 401 };
    });
    const [a, b] = await Promise.all([client.get('/auth/me'), client.get('/account/favorites/ids')]);
    expect(a.data).toEqual({ id: 1 });
    expect(b.data).toEqual({ id: 1 });
    expect(seen.filter((s) => s.startsWith('POST /auth/refresh'))).toHaveLength(1);
    expect(onUnauthorized).not.toHaveBeenCalled();
  });
});
