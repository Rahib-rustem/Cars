import { describe, expect, it, vi } from 'vitest';
import { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios';
import { createApiClient } from '@cars/api-client';

/** Every request answers 401 and is recorded, so we can see whether a refresh was attempted. */
function unauthorizedAdapter(seen: string[]): AxiosAdapter {
  return async (config: InternalAxiosRequestConfig) => {
    seen.push(`${config.method?.toUpperCase()} ${config.url}`);
    const response = { data: { code: 'auth.unauthorized' }, status: 401, statusText: 'Unauthorized', headers: {}, config };
    throw new AxiosError('401', AxiosError.ERR_BAD_REQUEST, config, null, response);
  };
}

describe('createApiClient — skipAuthRedirect', () => {
  it('a public call that gets 401 just fails: no refresh, no redirect to login', async () => {
    const onUnauthorized = vi.fn();
    const seen: string[] = [];
    const client = createApiClient({ baseURL: '/api', onUnauthorized });

    await expect(
      client.post('/customs/calculate', {}, { skipAuthRedirect: true, adapter: unauthorizedAdapter(seen) }),
    ).rejects.toMatchObject({ response: { status: 401 } });

    expect(onUnauthorized).not.toHaveBeenCalled();
    expect(seen).toEqual(['POST /customs/calculate']);
  });

  it('ordinary authenticated calls keep refresh-then-redirect behaviour', async () => {
    const onUnauthorized = vi.fn();
    const seen: string[] = [];
    const client = createApiClient({ baseURL: '/api', onUnauthorized });
    client.defaults.adapter = unauthorizedAdapter(seen);

    await expect(client.get('/account/me')).rejects.toBeTruthy();

    // Silent refresh starts with GET /auth/csrf; it fails here, so the client gives up and redirects.
    expect(seen).toEqual(['GET /account/me', 'GET /auth/csrf']);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });
});
