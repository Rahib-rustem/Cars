'use client';

import { useAuth } from '@/shared/contexts/AuthContext';
import { BuyerAccountView } from '@/modules/account/views/BuyerAccountView';
import { DealerAccountView } from '@/modules/account/views/DealerAccountView';
import { PageLoader } from '@/design-system';

export function AccountView() {
  const { user, isLoading } = useAuth();

  if (isLoading) return <PageLoader />;
  if (user?.role === 'BUYER') return <BuyerAccountView />;
  return <DealerAccountView />;
}
