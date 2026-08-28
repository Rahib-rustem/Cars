'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { PageSkeleton } from '@/design-system';
import { safeInternalPath } from '@cars/shared/security';
import { useAuth } from '@/shared/contexts/AuthContext';
import { authApi } from '@/modules/auth/services/authApi';
import type { Role } from '@cars/types';

interface AuthGuardProps {
  children: ReactNode;
  /** Allowed roles — if omitted, any authenticated user passes */
  roles?: Role[];
  /** Where to redirect unauthenticated users (default: /login with return URL) */
  redirectTo?: string;
  /** Loading placeholder — defaults to generic PageSkeleton */
  fallback?: ReactNode;
}

/**
 * Client-side auth guard. Wraps a page/layout to protect it.
 * Middleware already soft-gates /account and /dashboard; this enforces roles + refresh.
 * After admin approves a business application the DB role becomes DEALER while this tab
 * may still hold a BUYER cache — /auth/me is retried once before bouncing home.
 */
export function AuthGuard({ children, roles, redirectTo, fallback }: AuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoading, login } = useAuth();
  const [refreshingRole, setRefreshingRole] = useState(false);

  const loginUrl =
    redirectTo ??
    `/login?redirect=${encodeURIComponent(safeInternalPath(pathname, '/'))}`;
  const rolesKey = roles?.join(',') ?? '';

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace(loginUrl);
      return;
    }
    if (roles && !roles.includes(user.role)) {
      let cancelled = false;
      setRefreshingRole(true);
      authApi.me()
        .then((me) => {
          if (cancelled) return;
          if (me.userId) login(me);
          if (roles && !roles.includes(me.role)) {
            router.replace('/');
          }
        })
        .catch(() => {
          if (!cancelled) router.replace('/');
        })
        .finally(() => {
          if (!cancelled) setRefreshingRole(false);
        });
      return () => { cancelled = true; };
    }
  }, [isLoading, user, rolesKey, loginUrl, router, login, roles]);

  if (isLoading || refreshingRole) {
    return <>{fallback ?? <PageSkeleton />}</>;
  }

  if (!user) return null;
  if (roles && !roles.includes(user.role)) return null;

  return <>{children}</>;
}
