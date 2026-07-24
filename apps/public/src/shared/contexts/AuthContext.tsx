'use client';

import React, {
  createContext,
  useContext,
  useState,
  useLayoutEffect,
  useCallback,
} from 'react';
import type { AuthResponse, Role } from '@cars/types';
import { storage } from '@cars/shared';
import {
  AUTH_HINT_COOKIE,
  AUTH_TOKEN_KEY,
  AUTH_USER_KEY,
} from '@/shared/auth/constants';

interface AuthUser {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  role: Role;
  dealerId: number | null;
  token: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  /** False until local session has been read (useLayoutEffect) */
  isLoading: boolean;
  isAuthenticated: boolean;
  /** True when a logged-in session is expected (cookie and/or user) — avoids avatar flash */
  authHint: boolean;
  login: (response: AuthResponse) => void;
  logout: () => void;
  /** Merge fields into the stored session user (e.g. after profile update). */
  patchUser: (partial: Partial<Pick<AuthUser, 'email' | 'firstName' | 'lastName' | 'phone'>>) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function setAuthHintCookie(on: boolean) {
  if (typeof document === 'undefined') return;
  if (on) {
    document.cookie = `${AUTH_HINT_COOKIE}=1; path=/; max-age=${60 * 60 * 24 * 30}; SameSite=Lax`;
  } else {
    document.cookie = `${AUTH_HINT_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
  }
}

function normalizeStoredUser(raw: unknown, token: string): AuthUser | null {
  if (!raw || typeof raw !== 'object') return null;
  const u = raw as Partial<AuthUser> & { id?: number };
  if (u.id == null || !u.email || !u.role || !token) return null;
  return {
    id: u.id,
    email: u.email,
    firstName: u.firstName ?? '',
    lastName: u.lastName ?? '',
    phone: u.phone ?? null,
    role: u.role,
    dealerId: u.dealerId ?? null,
    token,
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
    token: response.token,
  };
}

function readStoredUser(): AuthUser | null {
  const stored = storage.get(AUTH_USER_KEY);
  const token = storage.get(AUTH_TOKEN_KEY);
  if (!stored || !token) return null;
  try {
    return normalizeStoredUser(JSON.parse(stored), token);
  } catch {
    storage.remove(AUTH_USER_KEY);
    storage.remove(AUTH_TOKEN_KEY);
    return null;
  }
}

export function AuthProvider({
  children,
  initialAuthHint = false,
}: {
  children: React.ReactNode;
  /** From server cookie — keeps avatar visible on first paint */
  initialAuthHint?: boolean;
}) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [authHint, setAuthHint] = useState(initialAuthHint);

  // Restore session before browser paint → no avatar flash
  useLayoutEffect(() => {
    const restored = readStoredUser();
    if (restored) {
      setUser(restored);
      setAuthHint(true);
      setAuthHintCookie(true);
    } else {
      setUser(null);
      setAuthHint(false);
      setAuthHintCookie(false);
    }
    setIsLoading(false);
  }, []);

  const login = useCallback((response: AuthResponse) => {
    const authUser = toAuthUser(response);
    storage.set(AUTH_TOKEN_KEY, response.token);
    storage.set(AUTH_USER_KEY, JSON.stringify(authUser));
    setAuthHintCookie(true);
    setAuthHint(true);
    setUser(authUser);
    setIsLoading(false);
  }, []);

  const logout = useCallback(() => {
    storage.remove(AUTH_TOKEN_KEY);
    storage.remove(AUTH_USER_KEY);
    setAuthHintCookie(false);
    setAuthHint(false);
    setUser(null);
  }, []);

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

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        authHint: authHint || !!user,
        login,
        logout,
        patchUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
