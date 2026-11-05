'use client';

import React, {
  createContext,
  useContext,
  useMemo,
  useState,
  useLayoutEffect,
  useCallback,
  useEffect,
  useRef,
} from 'react';
import axios from 'axios';
import type { AuthResponse, Role } from '@cars/types';
import { getCookie, storage } from '@cars/shared';
import { AUTH_HINT_COOKIE, AUTH_USER_KEY } from '@/shared/auth/constants';
import { apiClient, ensureCsrf } from '@/shared/libs/api';

interface AuthUser {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  role: Role;
  dealerId: number | null;
}

interface AuthContextValue {
  user: AuthUser | null;
  /** False until session bootstrap finished (or skipped when no session hint). */
  isLoading: boolean;
  isAuthenticated: boolean;
  /**
   * A logged-in session the server has confirmed (bootstrap /auth/me, incl. a silent refresh,
   * finished). Gate background fetches on this, not isAuthenticated: the cached user makes
   * isAuthenticated true at once, and with an expired access token every provider's first
   * request then hit 401 and was retried after the refresh (~15 requests per reload, 2026-10-23).
   */
  isSessionReady: boolean;
  /** True when a logged-in session is expected (cookie and/or user) — avoids avatar flash */
  authHint: boolean;
  login: (response: AuthResponse) => void;
  logout: () => void;
  /**
   * Ends every session of this account on every device (web and app), this browser included.
   * Rejects when the server did not confirm — the caller shows why and the user stays signed in.
   */
  logoutAll: () => Promise<void>;
  /** Merge fields into the stored session user (e.g. after profile update). */
  patchUser: (partial: Partial<Pick<AuthUser, 'email' | 'firstName' | 'lastName' | 'phone'>>) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const BOOTSTRAP_TIMEOUT_MS = 4_000;

function setAuthHintCookie(on: boolean) {
  if (typeof document === 'undefined') return;
  const secure =
    typeof window !== 'undefined' && window.location.protocol === 'https:' ? '; Secure' : '';
  if (on) {
    document.cookie = `${AUTH_HINT_COOKIE}=1; path=/; max-age=${60 * 60 * 24 * 30}; SameSite=Lax${secure}`;
  } else {
    document.cookie = `${AUTH_HINT_COOKIE}=; path=/; max-age=0; SameSite=Lax${secure}`;
  }
}

function normalizeStoredUser(raw: unknown): AuthUser | null {
  if (!raw || typeof raw !== 'object') return null;
  const u = raw as Partial<AuthUser> & { id?: number };
  if (u.id == null || !u.email || !u.role) return null;
  return {
    id: u.id,
    email: u.email,
    firstName: u.firstName ?? '',
    lastName: u.lastName ?? '',
    phone: u.phone ?? null,
    role: u.role,
    dealerId: u.dealerId ?? null,
  };
}

function toAuthUser(response: AuthResponse): AuthUser {
  return {
    id: response.userId,
    email: response.email,
    firstName: response.firstName,
    lastName: response.lastName,
    phone: response.phone ?? null,
    role: response.role,
    dealerId: response.dealerId,
  };
}

function readStoredUser(): AuthUser | null {
  const stored = storage.get(AUTH_USER_KEY);
  if (!stored) return null;
  try {
    return normalizeStoredUser(JSON.parse(stored));
  } catch {
    storage.remove(AUTH_USER_KEY);
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // No server-cookie hint is read here on purpose (see docs/SEO_TODO.md — a cookies() read
  // in the root layout forced the whole site into dynamic rendering, killing TTFB/caching).
  // SSR and the client's first paint must produce identical output to avoid a hydration
  // mismatch, so every visitor's very first render starts "unknown, checking" — isLoading
  // true, authHint false — and only useLayoutEffect (client-only, fires before the browser
  // paints the mounted tree) resolves the real state from localStorage/the client-readable
  // hint cookie. Net effect: guests (the majority of traffic) resolve to the correct "guest"
  // state essentially immediately; a returning logged-in visitor may see the logged-out
  // Navbar state for one very brief frame before it flips — an accepted, deliberate
  // trade-off for a statically cacheable shell.
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authHint, setAuthHint] = useState(false);
  const bootGen = useRef(0);

  // Restore cached profile after mount; validate HttpOnly session via /auth/me
  useLayoutEffect(() => {
    const restored = readStoredUser();
    if (restored) {
      setUser(restored);
      setAuthHint(true);
      setAuthHintCookie(true);
    } else if (getCookie(AUTH_HINT_COOKIE)) {
      // No cached profile, but a prior session hint cookie survived (e.g. cleared
      // localStorage, new device with a shared cookie) — let bootstrap's /auth/me decide.
      setAuthHint(true);
    } else {
      setUser(null);
      setAuthHint(false);
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const gen = ++bootGen.current;
    let cancelled = false;

    async function bootstrap() {
      const hasHint = !!readStoredUser() || !!getCookie(AUTH_HINT_COOKIE);
      if (!hasHint) {
        if (!cancelled && bootGen.current === gen) {
          setIsLoading(false);
          setAuthHint(false);
          setAuthHintCookie(false);
        }
        return;
      }

      try {
        const data = await Promise.race([
          (async () => {
            // GET needs no CSRF token — fetching one here added a serial round trip before
            // /auth/me on every page load; mutating calls get it on demand (api-client).
            const res = await apiClient.get<AuthResponse>('/auth/me');
            return res.data;
          })(),
          new Promise<never>((_, reject) => {
            window.setTimeout(
              () => reject(new Error('auth-bootstrap-timeout')),
              BOOTSTRAP_TIMEOUT_MS,
            );
          }),
        ]);
        if (cancelled || bootGen.current !== gen) return;
        const authUser = toAuthUser(data);
        storage.set(AUTH_USER_KEY, JSON.stringify(authUser));
        setUser(authUser);
        setAuthHint(true);
        setAuthHintCookie(true);
      } catch (err: unknown) {
        if (cancelled || bootGen.current !== gen) return;
        // Only a confirmed 401/403 means the session is actually gone. A timeout, network
        // error, or 5xx is inconclusive — the HttpOnly cookie may well still be valid (the
        // backend could just be briefly slow/unreachable) — so leave the cached session
        // alone rather than flashing the header to "logged out" while API calls the user
        // makes on this same page keep succeeding against the real cookie underneath.
        const status = axios.isAxiosError(err) ? err.response?.status : undefined;
        if (status === 401 || status === 403) {
          storage.remove(AUTH_USER_KEY);
          setUser(null);
          setAuthHint(false);
          setAuthHintCookie(false);
        }
      } finally {
        if (!cancelled && bootGen.current === gen) {
          setIsLoading(false);
        }
      }
    }

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback((response: AuthResponse) => {
    const authUser = toAuthUser(response);
    storage.set(AUTH_USER_KEY, JSON.stringify(authUser));
    setAuthHintCookie(true);
    setAuthHint(true);
    setUser(authUser);
    setIsLoading(false);
  }, []);

  const clearLocalSession = useCallback(() => {
    storage.remove(AUTH_USER_KEY);
    try {
      localStorage.removeItem('auth_token');
    } catch {
      /* noop */
    }
    setAuthHintCookie(false);
    setAuthHint(false);
    setUser(null);
    setIsLoading(false);
  }, []);

  const logout = useCallback(() => {
    void (async () => {
      try {
        await ensureCsrf();
        await apiClient.post('/auth/logout');
      } catch {
        /* clear local state anyway */
      } finally {
        clearLocalSession();
      }
    })();
  }, [clearLocalSession]);

  const logoutAll = useCallback(async () => {
    await ensureCsrf();
    await apiClient.post('/auth/logout-all');
    clearLocalSession();
  }, [clearLocalSession]);

  const patchUser = useCallback(
    (partial: Partial<Pick<AuthUser, 'email' | 'firstName' | 'lastName' | 'phone'>>) => {
      setUser((current) => {
        if (!current) return current;
        const next = { ...current, ...partial };
        storage.set(AUTH_USER_KEY, JSON.stringify(next));
        return next;
      });
    },
    [],
  );

  // Memoised so consumers (and their effect dep arrays) only see a new value
  // when something actually changed — an unstable object here re-runs every
  // `useAuth()` consumer's effects on every provider render.
  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated: !!user,
      isSessionReady: !!user && !isLoading,
      authHint: authHint || !!user,
      login,
      logout,
      logoutAll,
      patchUser,
    }),
    [user, isLoading, authHint, login, logout, logoutAll, patchUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
