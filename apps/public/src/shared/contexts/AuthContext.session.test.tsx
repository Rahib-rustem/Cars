import { act, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, useAuth } from './AuthContext';

/** AuthContext session edges not in AuthContext.test.tsx (CASES.md AUTH-WEB-07x). */
vi.mock('@/shared/libs/api', () => ({
  apiClient: { get: vi.fn(), post: vi.fn() },
  ensureCsrf: vi.fn().mockResolvedValue(undefined),
}));

import { apiClient, ensureCsrf } from '@/shared/libs/api';

const CACHED = { id: 42, email: 'b@example.com', firstName: '', lastName: '', phone: '+994501234567', role: 'BUYER', dealerId: null };
const ME = { userId: 42, email: 'b@example.com', firstName: '', lastName: '', phone: '+994501234567', role: 'BUYER', dealerId: null };

function Probe() {
  const { user, isLoading, logout, login } = useAuth();
  return (
    <div>
      <span data-testid="user">{user ? user.email : 'none'}</span>
      <span data-testid="loading">{String(isLoading)}</span>
      <button type="button" onClick={() => logout()}>out</button>
      <button type="button" onClick={() => login({ ...ME, userId: 7, email: 'new@example.com' } as never)}>in</button>
    </div>
  );
}

beforeEach(() => {
  localStorage.clear();
  document.cookie = 'cars_auth=; path=/; max-age=0';
  vi.mocked(apiClient.get).mockReset();
  vi.mocked(apiClient.post).mockReset();
  vi.mocked(ensureCsrf).mockClear();
});

afterEach(() => vi.useRealTimers());

describe('AuthContext — logout', () => {
  it('takes a CSRF token, posts /auth/logout, then clears the cached user and the hint cookie', async () => {
    localStorage.setItem('auth_user', JSON.stringify(CACHED));
    vi.mocked(apiClient.get).mockResolvedValue({ data: ME } as never);
    vi.mocked(apiClient.post).mockResolvedValue({ data: {} } as never);
    render(<AuthProvider><Probe /></AuthProvider>);
    await waitFor(() => expect(screen.getByTestId('loading').textContent).toBe('false'));

    screen.getByRole('button', { name: 'out' }).click();

    await waitFor(() => expect(screen.getByTestId('user').textContent).toBe('none'));
    expect(ensureCsrf).toHaveBeenCalled();
    expect(apiClient.post).toHaveBeenCalledWith('/auth/logout');
    expect(localStorage.getItem('auth_user')).toBeNull();
    expect(document.cookie).not.toContain('cars_auth=1');
  });

  it('a failed logout request still signs this browser out locally', async () => {
    localStorage.setItem('auth_user', JSON.stringify(CACHED));
    vi.mocked(apiClient.get).mockResolvedValue({ data: ME } as never);
    vi.mocked(apiClient.post).mockRejectedValue(new Error('offline'));
    render(<AuthProvider><Probe /></AuthProvider>);
    await waitFor(() => expect(screen.getByTestId('loading').textContent).toBe('false'));

    screen.getByRole('button', { name: 'out' }).click();

    await waitFor(() => expect(screen.getByTestId('user').textContent).toBe('none'));
    expect(localStorage.getItem('auth_user')).toBeNull();
  });
});

describe('AuthContext — bootstrap', () => {
  it('a 403 from /auth/me also counts as signed out', async () => {
    localStorage.setItem('auth_user', JSON.stringify(CACHED));
    vi.mocked(apiClient.get).mockRejectedValue(Object.assign(new Error('403'), { isAxiosError: true, response: { status: 403 } }));
    render(<AuthProvider><Probe /></AuthProvider>);
    await waitFor(() => expect(screen.getByTestId('user').textContent).toBe('none'));
  });

  it('a /auth/me slower than 4 s stops the loading state but keeps the cached user', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: false });
    localStorage.setItem('auth_user', JSON.stringify(CACHED));
    vi.mocked(apiClient.get).mockReturnValue(new Promise(() => {}) as never);
    render(<AuthProvider><Probe /></AuthProvider>);
    expect(screen.getByTestId('loading').textContent).toBe('true');

    await act(async () => { vi.advanceTimersByTime(4_000); });

    expect(screen.getByTestId('loading').textContent).toBe('false');
    expect(screen.getByTestId('user').textContent).toBe('b@example.com');
  });

  it('a corrupt cached user is dropped and treated as a guest', async () => {
    localStorage.setItem('auth_user', '{not json');
    render(<AuthProvider><Probe /></AuthProvider>);
    await waitFor(() => expect(screen.getByTestId('loading').textContent).toBe('false'));
    expect(screen.getByTestId('user').textContent).toBe('none');
    expect(localStorage.getItem('auth_user')).toBeNull();
    expect(apiClient.get).not.toHaveBeenCalled();
  });

  it('login(response) stores the user, sets the hint cookie and ends loading at once', async () => {
    render(<AuthProvider><Probe /></AuthProvider>);
    await waitFor(() => expect(screen.getByTestId('loading').textContent).toBe('false'));
    screen.getByRole('button', { name: 'in' }).click();
    await waitFor(() => expect(screen.getByTestId('user').textContent).toBe('new@example.com'));
    expect(JSON.parse(localStorage.getItem('auth_user') ?? '{}').id).toBe(7);
    expect(document.cookie).toContain('cars_auth=1');
  });
});
