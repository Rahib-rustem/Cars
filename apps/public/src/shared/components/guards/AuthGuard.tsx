'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { PageLoader } from '@cars/ui/components';
import { useAuth } from '@/shared/contexts/AuthContext';
import type { Role } from '@cars/types';

interface AuthGuardProps {
  children: React.ReactNode;
  /** Allowed roles — if omitted, any authenticated user passes */
  roles?: Role[];
  /** Where to redirect unauthenticated users (default: /login with return URL) */
  redirectTo?: string;
}

/**
 * Client-side auth guard. Wraps a page/layout to protect it.
 */
export function AuthGuard({ children, roles, redirectTo }: AuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoading } = useAuth();

  const loginUrl =
    redirectTo ??
    `/login?redirect=${encodeURIComponent(pathname)}`;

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
    return <PageLoader />;
  }

  if (!user) return null;
  if (roles && !roles.includes(user.role)) return null;

  return <>{children}</>;
}
