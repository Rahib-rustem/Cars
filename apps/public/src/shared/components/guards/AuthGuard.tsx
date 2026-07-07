'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { PageLoader } from '@cars/ui/components';
import { useAuth } from '@/shared/contexts/AuthContext';
import type { Role } from '@cars/types';

interface AuthGuardProps {
  children: React.ReactNode;
  /** Allowed roles — if omitted, any authenticated user passes */
  roles?: Role[];
  /** Where to redirect unauthenticated users (default: /login) */
  redirectTo?: string;
}

/**
 * Client-side auth guard. Wraps a page/layout to protect it.
 * Usage: wrap the `DashboardView` or a Next.js page component with this.
 */
export function AuthGuard({ children, roles, redirectTo = '/login' }: AuthGuardProps) {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading) return;
    if (!user) { router.replace(redirectTo); return; }
    if (roles && !roles.includes(user.role)) { router.replace('/'); }
  }, [isLoading, user, roles, redirectTo, router]);

  if (isLoading) {
    return <PageLoader />;
  }

  if (!user) return null;
  if (roles && !roles.includes(user.role)) return null;

  return <>{children}</>;
}
