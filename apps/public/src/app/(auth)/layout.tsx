'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/shared/contexts/AuthContext';
import { AuthCardSkeleton } from '@cars/ui/components';

/**
 * Auth layout — no Navbar/Footer.
 * Redirects already-authenticated users to their appropriate landing page.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading) return;
    if (!user) return;
    // Authenticated: send dealers/admins to dashboard, buyers to homepage
    const dest = user.role === 'BUYER' ? '/' : '/dashboard';
    router.replace(dest);
  }, [isLoading, user, router]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <AuthCardSkeleton />
      </div>
    );
  }

  // While redirecting, keep auth-shaped skeleton instead of flashing the form
  if (user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <AuthCardSkeleton />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {children}
    </div>
  );
}
