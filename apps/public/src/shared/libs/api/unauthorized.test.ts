import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios';
import { createApiClient } from '@cars/api-client';

/**
 * 401 handling of the shared client (CASES.md AUTH-CLIENT-*): which 401s trigger the one silent
 * refresh, which never do (credential attempts), what happens when the refresh itself fails, and
 * that a retried request that 401s again goes to onUnauthorized without a second refresh.
 */
type Reply = { status: number; data?: unknown };

function adapter(seen: string[], reply: (c: InternalAxiosRequestConfig) => Reply): AxiosAdapter {
  return async (config) => {
    seen.push(`${config.method?.toUpperCase()} ${config.url}`);
    const r = reply(config);
    if (config.url === '/auth/csrf') document.cookie = 'XSRF-TOKEN=t; path=/';
    const response = { data: r.data ?? {}, status: r.status, statusText: String(r.status), headers: {}, config };
    if (r.status >= 400) throw new AxiosError(String(r.status), AxiosError.ERR_BAD_REQUEST, config, null, response);
    return response;
  };
}

beforeEach(() => {
  document.cookie = 'XSRF-TOKEN=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
});

describe('api-client — 401', () => {
  it.each(['/auth/otp/verify', '/auth/otp/send', '/auth/login', '/auth/refresh', '/auth/reset-password'])(
    'a credential attempt that answers 401 (%s) is returned as is: no refresh, no redirect',
    async (url) => {
      const seen: string[] = [];
      const onUnauthorized = vi.fn();
      const client = createApiClient({ baseURL: '/api', onUnauthorized });
      client.defaults.adapter = adapter(seen, (c) => (c.url === '/auth/csrf' ? { status: 200 } : { status: 401 }));
      await expect(client.post(url, {})).rejects.toMatchObject({ response: { status: 401 } });
      expect(seen.filter((s) => s.includes('/auth/refresh') && url !== '/auth/refresh')).toEqual([]);
      expect(onUnauthorized).not.toHaveBeenCalled();
    },
  );

  it('refresh rejected (session ended elsewhere): onUnauthorized once, the call fails', async () => {
    const seen: string[] = [];
    const onUnauthorized = vi.fn();
    const client = createApiClient({ baseURL: '/api', onUnauthorized });
    client.defaults.adapter = adapter(seen, (c) => (c.url === '/auth/csrf' ? { status: 200 } : { status: 401 }));
    await expect(client.get('/account/summary')).rejects.toBeTruthy();
    expect(seen).toEqual(['GET /account/summary', 'GET /auth/csrf', 'POST /auth/refresh']);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('refreshed but the retried call 401s again: onUnauthorized, no second refresh', async () => {
    const seen: string[] = [];
    const onUnauthorized = vi.fn();
    const client = createApiClient({ baseURL: '/api', onUnauthorized });
    client.defaults.adapter = adapter(seen, (c) =>
      c.url === '/auth/csrf' || c.url === '/auth/refresh' ? { status: 200 } : { status: 401 });
    await expect(client.get('/account/summary')).rejects.toBeTruthy();
    expect(seen.filter((s) => s === 'POST /auth/refresh')).toHaveLength(1);
    expect(seen.filter((s) => s === 'GET /account/summary')).toHaveLength(2);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('5xx and network errors are never treated as signed-out', async () => {
    const onUnauthorized = vi.fn();
    const client = createApiClient({ baseURL: '/api', onUnauthorized });
    client.defaults.adapter = adapter([], () => ({ status: 503 }));
    await expect(client.get('/auth/me')).rejects.toMatchObject({ response: { status: 503 } });
    client.defaults.adapter = async () => {
      throw new AxiosError('Network Error', AxiosError.ERR_NETWORK);
    };
    await expect(client.get('/auth/me')).rejects.toBeTruthy();
    expect(onUnauthorized).not.toHaveBeenCalled();
  });
});

describe('public app onUnauthorized', () => {
  const realLocation = window.location;

  function stubLocation(pathname: string) {
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { pathname, href: `http://localhost${pathname}`, protocol: 'http:' },
    });
  }

  afterEach(() => {
    Object.defineProperty(window, 'location', { configurable: true, value: realLocation });
    vi.resetModules();
  });

  async function publicClientAllUnauthorized() {
    const { apiClient } = await import('./index');
    apiClient.defaults.adapter = adapter([], (c) => (c.url === '/auth/csrf' ? { status: 200 } : { status: 401 }));
    return apiClient;
  }

  it('on a protected page: drops the cached user and goes to /login', async () => {
    stubLocation('/account/profile');
    localStorage.setItem('auth_user', '{"id":1}');
    const apiClient = await publicClientAllUnauthorized();
    await expect(apiClient.get('/account/summary')).rejects.toBeTruthy();
    expect(window.location.href).toBe('/login');
    expect(localStorage.getItem('auth_user')).toBeNull();
  });

  it.each(['/login', '/forgot-password', '/reset-password'])('on %s: no redirect loop', async (path) => {
    stubLocation(path);
    const apiClient = await publicClientAllUnauthorized();
    await expect(apiClient.get('/auth/me')).rejects.toBeTruthy();
    expect(window.location.href).toBe(`http://localhost${path}`);
  });

  /** 🐞 AUTH-WEB-061: a visitor whose session ended (refresh expired, or "sign out of all devices"
   * elsewhere) but whose browser still has the cached user is thrown off a PUBLIC page to /login by
   * the bootstrap GET /auth/me → failed refresh → onUnauthorized. Expected: stay on the page as a
   * guest. Verified in a real browser too: e2e auth-session-ui.spec.ts. */
  it.fails('on a public page the bootstrap /auth/me 401 does not force /login (🐞 AUTH-WEB-061)', async () => {
    stubLocation('/elanlar');
    const apiClient = await publicClientAllUnauthorized();
    await expect(apiClient.get('/auth/me')).rejects.toBeTruthy();
    expect(window.location.href).toBe('http://localhost/elanlar');
  });
});
