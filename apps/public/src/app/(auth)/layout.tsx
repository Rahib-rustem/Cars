'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/shared/contexts/AuthContext';
import { PageLoader } from '@cars/ui/components';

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

  if (isLoading) return <PageLoader />;

  // While redirecting, render nothing instead of flashing the form
  if (user) return <PageLoader />;

  return (
    <div className="min-h-screen bg-gray-50">
      {children}
    </div>
  );
}
