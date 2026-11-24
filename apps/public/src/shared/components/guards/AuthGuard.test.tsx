import { act, render, screen, waitFor } from '@testing-library/react';
import { useCallback, useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const replace = vi.fn();
const router = { replace, push: vi.fn() }; // stable, like Next's useRouter
vi.mock('next/navigation', () => ({
  useRouter: () => router,
  usePathname: () => '/dashboard/listings',
}));

const me = vi.fn();
vi.mock('@/modules/auth/services/authApi', () => ({ authApi: { me: () => me() } }));

vi.mock('@/design-system', () => ({ PageSkeleton: () => <div data-testid="skeleton" /> }));

type User = { id: number; role: string };
let setUserFromTest: (u: User | null) => void = () => {};

/** Mimics AuthProvider: login() always stores a NEW user object (the loop's trigger). */
function useFakeAuth() {
  const [user, setUser] = useState<User | null>({ id: 42, role: 'BUYER' });
  setUserFromTest = setUser;
  // stable, like AuthProvider's useCallback'd login
  const login = useCallback((r: { userId: number; role: string }) => setUser({ id: r.userId, role: r.role }), []);
  return { user, isLoading: false, login };
}
let authHook = useFakeAuth;
vi.mock('@/shared/contexts/AuthContext', () => ({ useAuth: () => authHook() }));

import { AuthGuard } from './AuthGuard';

describe('AuthGuard role check', () => {
  beforeEach(() => {
    replace.mockReset();
    me.mockReset();
    authHook = useFakeAuth;
  });

  it('a buyer on a dealer page: one /auth/me retry, then their account — no loop', async () => {
    me.mockResolvedValue({ userId: 42, role: 'BUYER' });
    render(
      // inline array: a new reference on every render, exactly as DashboardShell passes it
      <AuthGuard roles={['DEALER']}>
        <div data-testid="content" />
      </AuthGuard>,
    );
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/account'));
    await act(() => new Promise((r) => setTimeout(r, 50)));
    expect(me).toHaveBeenCalledTimes(1);
    expect(replace.mock.calls.length).toBeLessThanOrEqual(2);
    expect(screen.queryByTestId('content')).toBeNull();
  });

  it('role upgraded on the server (business application approved): retry lets the dealer in', async () => {
    me.mockResolvedValue({ userId: 42, role: 'DEALER' });
    render(
      <AuthGuard roles={['DEALER']}>
        <div data-testid="content" />
      </AuthGuard>,
    );
    await screen.findByTestId('content');
    expect(me).toHaveBeenCalledTimes(1);
    expect(replace).not.toHaveBeenCalled();
  });

  it('/auth/me failing sends the user to their account once, without retrying', async () => {
    me.mockRejectedValue(new Error('network'));
    render(
      <AuthGuard roles={['DEALER']}>
        <div data-testid="content" />
      </AuthGuard>,
    );
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/account'));
    await act(() => new Promise((r) => setTimeout(r, 50)));
    expect(me).toHaveBeenCalledTimes(1);
  });

  it('a different user later gets their own retry', async () => {
    me.mockResolvedValue({ userId: 42, role: 'BUYER' });
    render(
      <AuthGuard roles={['DEALER']}>
        <div data-testid="content" />
      </AuthGuard>,
    );
    await waitFor(() => expect(me).toHaveBeenCalledTimes(1));
    me.mockResolvedValue({ userId: 7, role: 'BUYER' });
    await act(async () => setUserFromTest({ id: 7, role: 'BUYER' }));
    await waitFor(() => expect(me).toHaveBeenCalledTimes(2));
  });

  it('an admin on a dealer page goes straight to /account — no /auth/me, placeholder (not blank) until it lands', async () => {
    authHook = () => ({ user: { id: 1, role: 'ADMIN' }, isLoading: false, login: vi.fn() }) as never;
    render(
      <AuthGuard roles={['DEALER']}>
        <div data-testid="content" />
      </AuthGuard>,
    );
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/account'));
    expect(me).not.toHaveBeenCalled();
    // Was null (a blank page) until 2026-11-23 — the placeholder stays up during the redirect.
    expect(screen.getByTestId('skeleton')).toBeTruthy();
    expect(screen.queryByTestId('content')).toBeNull();
  });

  it('no user → login page with the return path', async () => {
    authHook = () => ({ user: null, isLoading: false, login: vi.fn() }) as never;
    render(
      <AuthGuard roles={['DEALER']}>
        <div />
      </AuthGuard>,
    );
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/login?redirect=%2Fdashboard%2Flistings'));
    expect(me).not.toHaveBeenCalled();
    expect(screen.getByTestId('skeleton')).toBeTruthy();
  });

  it('uses the caller\'s own placeholder while the session is checked', () => {
    authHook = () => ({ user: null, isLoading: true, login: vi.fn() }) as never;
    render(
      <AuthGuard roles={['DEALER']} fallback={<div data-testid="shell-skeleton" />}>
        <div data-testid="content" />
      </AuthGuard>,
    );
    expect(screen.getByTestId('shell-skeleton')).toBeTruthy();
    expect(screen.queryByTestId('skeleton')).toBeNull();
    expect(screen.queryByTestId('content')).toBeNull();
  });
});
