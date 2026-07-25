'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, AuthCardSkeleton } from '@/design-system';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useI18n } from '@/shared/contexts/I18nContext';
import { ArrowLeftIcon } from '@cars/ui/icons';
import { AvtolineLogo } from '@cars/ui/brand';

/**
 * Auth layout — light chrome (back + logo), no full Navbar/Footer.
 * Redirects already-authenticated users to their appropriate landing page.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { t } = useI18n();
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
      <header className="sticky top-0 z-20 border-b border-gray-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-lg items-center gap-3 px-4">
          <Button asChild variant="ghost" size="sm" className="-ml-2 shrink-0">
            <Link href="/" aria-label={t('nav.home')}>
              <ArrowLeftIcon size={16} />
              <span>{t('nav.home')}</span>
            </Link>
          </Button>
          <Link
            href="/"
            className="mx-auto inline-flex items-center"
            aria-label={t('nav.brand')}
          >
            <AvtolineLogo size="sm" />
          </Link>
          {/* Balance the back button so the logo stays visually centered */}
          <span className="w-[5.5rem] shrink-0" aria-hidden />
        </div>
      </header>
      <main id="main-content" className="flex-1" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
