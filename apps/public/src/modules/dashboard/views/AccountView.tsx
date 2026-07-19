'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/shared/contexts/AuthContext';
import { BuyerAccountView } from '@/modules/account/views/BuyerAccountView';

export function AccountView() {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading || !user) return;
    if (user.role === 'DEALER' || user.role === 'ADMIN') {
      router.replace('/dashboard/account');
    }
  }, [isLoading, user, router]);

  // Auth loading UI is handled by AuthGuard fallback — avoid a second skeleton.
  if (isLoading || !user) return null;
  if (user.role === 'BUYER') return <BuyerAccountView />;
  return null;
}
