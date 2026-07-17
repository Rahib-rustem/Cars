'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/shared/contexts/AuthContext';
import { BuyerAccountView } from '@/modules/account/views/BuyerAccountView';
import { PageLoader } from '@/design-system';

export function AccountView() {
  const router = useRouter();
  const { user, isLoading } = useAuth();

  useEffect(() => {
    if (isLoading || !user) return;
    if (user.role === 'DEALER' || user.role === 'ADMIN') {
      router.replace('/dashboard/account');
    }
  }, [isLoading, user, router]);

  if (isLoading) return <PageLoader />;
  if (user?.role === 'BUYER') return <BuyerAccountView />;
  return <PageLoader />;
}
