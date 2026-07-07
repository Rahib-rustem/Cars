'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { AuthResponse, Role } from '@cars/types';
import { storage } from '@cars/shared';

interface AuthUser {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  role: Role;
  dealerId: number | null;
  token: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (response: AuthResponse) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const TOKEN_KEY = 'auth_token';
const USER_KEY  = 'auth_user';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const stored = storage.get(USER_KEY);
    const token  = storage.get(TOKEN_KEY);
    if (stored && token) {
      try { setUser({ ...JSON.parse(stored), token }); }
      catch { storage.remove(USER_KEY); storage.remove(TOKEN_KEY); }
    }
    setIsLoading(false);
  }, []);

  const login = useCallback((response: AuthResponse) => {
    const authUser: AuthUser = {
      id: response.userId, email: response.email,
      firstName: response.firstName, lastName: response.lastName,
      role: response.role, dealerId: response.dealerId, token: response.token,
    };
    storage.set(TOKEN_KEY, response.token);
    storage.set(USER_KEY, JSON.stringify(authUser));
    setUser(authUser);
  }, []);

  const logout = useCallback(() => {
    storage.remove(TOKEN_KEY); storage.remove(USER_KEY); setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoading, isAuthenticated: !!user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
