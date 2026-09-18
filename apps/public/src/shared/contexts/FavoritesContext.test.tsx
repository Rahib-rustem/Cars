import { act, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FavoritesProvider, useFavorites } from './FavoritesContext';

let mockAuth = { isAuthenticated: false, isLoading: true };
vi.mock('@/shared/contexts/AuthContext', () => ({
  useAuth: () => mockAuth,
}));

// Stable references — a fresh object/function per render (as an inline mock factory
// would produce) never settles, and FavoritesProvider's effect depends on [t, toast],
// so an unstable mock here causes an infinite render loop, not just a flaky test.
const stableT = (key: string) => key;
const stableToast = { success: vi.fn(), error: vi.fn() };

vi.mock('@/shared/contexts/I18nContext', () => ({
  useI18n: () => ({ t: stableT }),
}));

vi.mock('@cars/ui/overlays', () => ({
  useToast: () => stableToast,
}));

vi.mock('@/modules/favorites/services/favoritesApi', () => ({
  favoritesApi: { getIds: vi.fn(), add: vi.fn(), remove: vi.fn() },
}));

import { favoritesApi } from '@/modules/favorites/services/favoritesApi';

const LOCAL_KEY = 'cars_favorites_local';

function Probe() {
  const { loaded, mode, favoriteIds } = useFavorites();
  return (
    <div>
      <span data-testid="loaded">{String(loaded)}</span>
      <span data-testid="mode">{mode}</span>
      <span data-testid="ids">{favoriteIds.join(',')}</span>
    </div>
  );
}

function renderProvider() {
  return render(
    <FavoritesProvider>
      <Probe />
    </FavoritesProvider>,
  );
}

describe('FavoritesProvider', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.mocked(favoritesApi.getIds).mockReset();
  });

  it(
    'a guest sees their local favorites on the very first effect pass, without waiting for ' +
      'the auth bootstrap to resolve — AuthContext now briefly starts isLoading=true for ' +
      'every visitor (no server cookie hint any more), so gating this on isLoading used to ' +
      'show every card as unfavorited for a beat, then "pop" once auth settled ' +
      '(istifadəçi, 2026-09-18: "sanki iki dəfə load olur")',
    async () => {
      localStorage.setItem(LOCAL_KEY, JSON.stringify([5, 9]));
      mockAuth = { isAuthenticated: false, isLoading: true }; // still "checking" auth

      renderProvider();

      // Must already be correct on the very first pass — not after isLoading resolves.
      await waitFor(() => expect(screen.getByTestId('loaded').textContent).toBe('true'));
      expect(screen.getByTestId('mode').textContent).toBe('local');
      expect(screen.getByTestId('ids').textContent.split(',').sort()).toEqual(['5', '9']);
      expect(favoritesApi.getIds).not.toHaveBeenCalled();
    },
  );

  it('an authenticated session (already resolved) loads favorites from the server', async () => {
    vi.mocked(favoritesApi.getIds).mockResolvedValue([1, 2, 3]);
    mockAuth = { isAuthenticated: true, isLoading: false };

    renderProvider();

    await waitFor(() => expect(screen.getByTestId('mode').textContent).toBe('server'));
    expect(screen.getByTestId('ids').textContent.split(',').sort()).toEqual(['1', '2', '3']);
  });

  it('while auth is still resolving but ends up authenticated, local favorites show first and are replaced once confirmed', async () => {
    localStorage.setItem(LOCAL_KEY, JSON.stringify([7]));
    vi.mocked(favoritesApi.getIds).mockResolvedValue([1, 2]);
    mockAuth = { isAuthenticated: false, isLoading: true };

    const { rerender } = renderProvider();

    await waitFor(() => expect(screen.getByTestId('mode').textContent).toBe('local'));
    expect(screen.getByTestId('ids').textContent).toBe('7');

    // Auth resolves: a cached profile was restored (see AuthContext.test.tsx) and confirmed.
    mockAuth = { isAuthenticated: true, isLoading: false };
    await act(async () => {
      rerender(
        <FavoritesProvider>
          <Probe />
        </FavoritesProvider>,
      );
    });

    await waitFor(() => expect(screen.getByTestId('mode').textContent).toBe('server'));
    expect(screen.getByTestId('ids').textContent.split(',').sort()).toEqual(['1', '2']);
  });
});
