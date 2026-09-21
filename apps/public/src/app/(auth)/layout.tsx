'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button, AuthCardSkeleton } from '@/design-system';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useLoginRedirect } from '@/shared/hooks/useLoginRedirect';
import { ArrowLeftIcon } from '@cars/ui/icons';
import { AvtolineLogo } from '@cars/ui/brand';

/** Isolates the useSearchParams() read behind its own Suspense boundary (Next.js
 * requirement) and picks the same ?redirect= target BuyerLoginForm/DealerLoginForm
 * already navigate to on successful login — sharing the same `useLoginRedirect` hook
 * is what keeps them in agreement instead of racing each other to two different
 * destinations (see AuthLayout's own comment below for what that race looked like). */
function AuthedRedirect({ fallback }: { fallback: string }) {
  const redirectTo = useLoginRedirect(fallback);
  useEffect(() => {
    window.location.replace(redirectTo);
  }, [redirectTo]);
  return null;
}

/**
 * Auth layout — light chrome (back + logo), no full Navbar/Footer.
 * Redirects already-authenticated users after mount (SSR/client HTML must match).
 *
 * Also fires the instant a fresh OTP login sets `user` — the login form itself already
 * does `window.location.assign(redirectTo)` on success, so without sharing the same
 * ?redirect= target here, this effect's own hardcoded role-based destination used to win
 * the race and silently bounce the user to home/dashboard instead of wherever they were
 * actually headed (e.g. back to /account/inquiries after tapping the bottom nav's
 * Mesajlar tab while signed out).
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  const { user, isLoading } = useAuth();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const authedFallback = user?.role === 'BUYER' ? '/' : '/dashboard';

  const shell = (
    <div className="min-h-dvh bg-gray-50">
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
          <span className="w-[5.5rem] shrink-0" aria-hidden />
        </div>
      </header>
      <main id="main-content" className="flex-1" tabIndex={-1}>
        {children}
      </main>
    </div>
  );

  // First paint (SSR + hydrate) always uses the same shell — avoids skeleton/extension mismatches.
  if (!mounted) {
    return shell;
  }

  if (isLoading || user) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-gray-50 px-4">
        {user && (
          <Suspense fallback={null}>
            <AuthedRedirect fallback={authedFallback} />
          </Suspense>
        )}
        <AuthCardSkeleton />
      </div>
    );
  }

  return shell;
}
