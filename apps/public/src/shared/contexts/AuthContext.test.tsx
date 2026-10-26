import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from './AuthContext';

vi.mock('@/shared/libs/api', () => ({
  apiClient: { get: vi.fn(), post: vi.fn() },
  ensureCsrf: vi.fn().mockResolvedValue(undefined),
}));

import { apiClient } from '@/shared/libs/api';

/** Shape returned over the wire by /auth/me (AuthResponse — userId, not id). */
const AUTH_ME_RESPONSE = {
  userId: 42,
  email: 'buyer@example.com',
  firstName: 'Ali',
  lastName: 'Aliyev',
  phone: '+994501234567',
  role: 'BUYER',
  dealerId: null,
};

/** Shape AuthProvider itself writes to localStorage (AuthUser — id, not userId) —
 * distinct from AUTH_ME_RESPONSE on purpose, this is what a *cached* profile looks
 * like, not what the API returns. */
const CACHED_AUTH_USER = {
  id: 42,
  email: 'buyer@example.com',
  firstName: 'Ali',
  lastName: 'Aliyev',
  phone: '+994501234567',
  role: 'BUYER',
  dealerId: null,
};

function Probe() {
  const { user, isLoading, authHint, isAuthenticated, isSessionReady } = useAuth();
  return (
    <div>
      <span data-testid="isAuthenticated">{String(isAuthenticated)}</span>
      <span data-testid="isSessionReady">{String(isSessionReady)}</span>
      <span data-testid="isLoading">{String(isLoading)}</span>
      <span data-testid="authHint">{String(authHint)}</span>
      <span data-testid="user">{user ? user.email : 'none'}</span>
    </div>
  );
}

function renderProvider() {
  return render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );
}

describe('AuthProvider', () => {
  beforeEach(() => {
    localStorage.clear();
    document.cookie = 'cars_auth=; path=/; max-age=0';
    vi.mocked(apiClient.get).mockReset();
  });

  it('a true guest (no cached profile, no hint cookie) settles to logged-out fast, without ever calling /auth/me', async () => {
    renderProvider();

    await waitFor(() => expect(screen.getByTestId('isLoading').textContent).toBe('false'));

    expect(screen.getByTestId('authHint').textContent).toBe('false');
    expect(screen.getByTestId('user').textContent).toBe('none');
    expect(apiClient.get).not.toHaveBeenCalled();
  });

  it(
    'a returning visitor with a cached profile in localStorage is restored synchronously ' +
      '(useLayoutEffect, before the network call resolves) and then confirmed via /auth/me — ' +
      'this is what replaces the old server-cookie hint that used to force dynamic rendering',
    async () => {
      localStorage.setItem('auth_user', JSON.stringify(CACHED_AUTH_USER));
      vi.mocked(apiClient.get).mockResolvedValue({ data: AUTH_ME_RESPONSE } as never);

      renderProvider();

      // Restored from localStorage before the network call resolves — authHint/user flip
      // as soon as render() returns (useLayoutEffect ran), well before isLoading clears.
      expect(screen.getByTestId('authHint').textContent).toBe('true');
      expect(screen.getByTestId('user').textContent).toBe('buyer@example.com');

      await waitFor(() => expect(screen.getByTestId('isLoading').textContent).toBe('false'));
      expect(apiClient.get).toHaveBeenCalledWith('/auth/me');
      expect(screen.getByTestId('user').textContent).toBe('buyer@example.com');
    },
  );

  it('a stale cached profile is cleared when /auth/me confirms the session is actually gone (401)', async () => {
    localStorage.setItem('auth_user', JSON.stringify(CACHED_AUTH_USER));
    const error = Object.assign(new Error('Unauthorized'), {
      isAxiosError: true,
      response: { status: 401 },
    });
    vi.mocked(apiClient.get).mockRejectedValue(error);

    renderProvider();

    await waitFor(() => expect(screen.getByTestId('isLoading').textContent).toBe('false'));

    expect(screen.getByTestId('user').textContent).toBe('none');
    expect(screen.getByTestId('authHint').textContent).toBe('false');
    expect(localStorage.getItem('auth_user')).toBeNull();
  });

  it('an inconclusive /auth/me failure (network error, not a confirmed 401/403) leaves the cached session alone', async () => {
    localStorage.setItem('auth_user', JSON.stringify(CACHED_AUTH_USER));
    vi.mocked(apiClient.get).mockRejectedValue(new Error('network down'));

    renderProvider();

    await waitFor(() => expect(screen.getByTestId('isLoading').textContent).toBe('false'));

    expect(screen.getByTestId('user').textContent).toBe('buyer@example.com');
    expect(localStorage.getItem('auth_user')).not.toBeNull();
  });

  it('a hint cookie without a cached profile (e.g. cleared localStorage, cookie survived) still triggers /auth/me', async () => {
    document.cookie = 'cars_auth=1; path=/';
    vi.mocked(apiClient.get).mockResolvedValue({ data: AUTH_ME_RESPONSE } as never);

    renderProvider();

    await waitFor(() => expect(screen.getByTestId('isLoading').textContent).toBe('false'));

    expect(apiClient.get).toHaveBeenCalledWith('/auth/me');
    expect(screen.getByTestId('user').textContent).toBe('buyer@example.com');
  });

  /** 2026-10-23 audit: providers fetched on the cached user before the session was confirmed —
   * with an expired access token every first request was a 401 + retry. */
  it('isSessionReady stays false until /auth/me (incl. a silent refresh) confirms the cached session', async () => {
    localStorage.setItem('auth_user', JSON.stringify(CACHED_AUTH_USER));
    let resolveMe: (v: unknown) => void = () => {};
    vi.mocked(apiClient.get).mockReturnValue(new Promise((r) => { resolveMe = r; }) as never);

    renderProvider();

    expect(screen.getByTestId('isAuthenticated').textContent).toBe('true'); // UI may show the cached user
    expect(screen.getByTestId('isSessionReady').textContent).toBe('false'); // but nobody fetches yet
    resolveMe({ data: AUTH_ME_RESPONSE });
    await waitFor(() => expect(screen.getByTestId('isSessionReady').textContent).toBe('true'));
  });

  it('a session that turns out gone never becomes ready', async () => {
    localStorage.setItem('auth_user', JSON.stringify(CACHED_AUTH_USER));
    vi.mocked(apiClient.get).mockRejectedValue(Object.assign(new Error('401'), { isAxiosError: true, response: { status: 401 } }));
    renderProvider();
    await waitFor(() => expect(screen.getByTestId('isLoading').textContent).toBe('false'));
    expect(screen.getByTestId('isSessionReady').textContent).toBe('false');
  });

  it('bootstrap does not fetch a CSRF token for its GET /auth/me', async () => {
    localStorage.setItem('auth_user', JSON.stringify(CACHED_AUTH_USER));
    vi.mocked(apiClient.get).mockResolvedValue({ data: AUTH_ME_RESPONSE } as never);
    renderProvider();
    await waitFor(() => expect(screen.getByTestId('isLoading').textContent).toBe('false'));
    expect(vi.mocked(apiClient.get).mock.calls.map((c) => c[0])).toEqual(['/auth/me']);
  });
});

describe('AuthProvider.logoutAll', () => {
  function LogoutAllProbe({ onError }: { onError: (e: unknown) => void }) {
    const { user, logoutAll } = useAuth();
    return (
      <div>
        <span data-testid="user">{user ? user.email : 'none'}</span>
        <button type="button" onClick={() => logoutAll().catch(onError)}>all</button>
      </div>
    );
  }

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('auth_user', JSON.stringify(CACHED_AUTH_USER));
    vi.mocked(apiClient.get).mockReset().mockResolvedValue({ data: AUTH_ME_RESPONSE } as never);
    vi.mocked(apiClient.post).mockReset();
  });

  it('asks the server to end every session, then signs this browser out', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: {} } as never);
    const onError = vi.fn();
    render(<AuthProvider><LogoutAllProbe onError={onError} /></AuthProvider>);
    await waitFor(() => expect(screen.getByTestId('user').textContent).toBe('buyer@example.com'));

    screen.getByRole('button', { name: 'all' }).click();

    await waitFor(() => expect(screen.getByTestId('user').textContent).toBe('none'));
    expect(apiClient.post).toHaveBeenCalledWith('/auth/logout-all');
    expect(localStorage.getItem('auth_user')).toBeNull();
    expect(onError).not.toHaveBeenCalled();
  });

  it('when the server does not confirm, the user stays signed in and the caller gets the error', async () => {
    const failure = new Error('503');
    vi.mocked(apiClient.post).mockRejectedValue(failure);
    const onError = vi.fn();
    render(<AuthProvider><LogoutAllProbe onError={onError} /></AuthProvider>);
    await waitFor(() => expect(screen.getByTestId('user').textContent).toBe('buyer@example.com'));

    screen.getByRole('button', { name: 'all' }).click();

    await waitFor(() => expect(onError).toHaveBeenCalledWith(failure));
    expect(screen.getByTestId('user').textContent).toBe('buyer@example.com');
    expect(localStorage.getItem('auth_user')).not.toBeNull();
  });
});
