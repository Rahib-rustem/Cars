'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/shared/contexts/AuthContext';
import { BuyerAccountView } from '@/modules/account/views/BuyerAccountView';
import { AccountFormSkeleton } from '@/design-system';

export function AccountView() {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading || !user) return;
    // Only dealers have a dashboard (its guard and API are DEALER-only). Admins used to be sent
    // there too, and the dashboard guard sent them back here — a redirect loop (2026-10-23).
    if (user.role === 'DEALER') {
      router.replace('/dashboard/account');
    }
  }, [isLoading, user, router]);

  // Auth loading UI is handled by AuthGuard fallback — avoid a second skeleton.
  if (isLoading || !user) return null;
  // A dealer is on the way to /dashboard/account — show that page's skeleton, not a blank page.
  if (user.role === 'DEALER') return <AccountFormSkeleton />;
  return <BuyerAccountView />;
}
