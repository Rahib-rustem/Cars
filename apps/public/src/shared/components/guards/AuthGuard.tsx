'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { PageSkeleton } from '@/design-system';
import { safeInternalPath } from '@cars/shared/security';
import { useAuth } from '@/shared/contexts/AuthContext';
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
 */
export function AuthGuard({ children, roles, redirectTo, fallback }: AuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoading } = useAuth();

  const loginUrl =
    redirectTo ??
    `/login?redirect=${encodeURIComponent(safeInternalPath(pathname, '/'))}`;

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace(loginUrl);
      return;
    }
    if (roles && !roles.includes(user.role)) {
      router.replace('/');
    }
  }, [isLoading, user, roles, loginUrl, router]);

  if (isLoading) {
    return <>{fallback ?? <PageSkeleton />}</>;
  }

  if (!user) return null;
  if (roles && !roles.includes(user.role)) return null;

  return <>{children}</>;
}
