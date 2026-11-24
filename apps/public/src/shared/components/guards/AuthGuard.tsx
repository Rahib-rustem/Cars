'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { PageSkeleton } from '@/design-system';
import { safeInternalPath } from '@cars/shared/security';
import { useAuth } from '@/shared/contexts/AuthContext';
import { authApi } from '@/modules/auth/services/authApi';
import type { Role } from '@cars/types';
import { accountHref } from '@/shared/utils/accountHref';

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
  // One /auth/me retry per user+role. login(me) always stores a new user object, and callers
  // pass roles inline (a new array every render) — with either in the deps the retry used to
  // re-run forever: a buyer on /dashboard fired ~3 /auth/me + 3 redirects per second (2026-10-21).
  const refreshedFor = useRef<string | null>(null);

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace(loginUrl);
      return;
    }
    const allowed = rolesKey ? rolesKey.split(',') : null;
    // login(me) below changes `user`, which cancels the in-flight effect before its finally —
    // so the "refreshing" flag is cleared here too, or an upgraded dealer sat on a skeleton.
    if (!allowed || allowed.includes(user.role)) {
      setRefreshingRole(false);
      return;
    }

    // Only a buyer can turn into a dealer behind this tab's back (business application approved)
    // — anyone else is sent straight to their own cabinet, without a skeleton and a re-fetch.
    const attempt = `${user.id}:${user.role}`;
    if (user.role !== 'BUYER' || refreshedFor.current === attempt) {
      setRefreshingRole(false);
      router.replace(accountHref(user.role));
      return;
    }
    refreshedFor.current = attempt;
    let cancelled = false;
    setRefreshingRole(true);
    authApi.me()
      .then((me) => {
        if (cancelled) return;
        if (me.userId) login(me);
        if (!allowed.includes(me.role)) {
          router.replace(accountHref(me.role));
        }
      })
      .catch(() => {
        if (!cancelled) router.replace(accountHref(user.role));
      })
      .finally(() => {
        if (!cancelled) setRefreshingRole(false);
      });
    return () => { cancelled = true; };
  }, [isLoading, user, rolesKey, loginUrl, router, login]);

  // A missing user or a wrong role means the effect above is already redirecting — keep the
  // placeholder up until the new page paints. These returned null before 2026-11-23, which left
  // a blank page between "session checked" and "redirect landed" (mobile audit).
  if (isLoading || refreshingRole || !user || (roles && !roles.includes(user.role))) {
    return <>{fallback ?? <PageSkeleton />}</>;
  }

  return <>{children}</>;
}
