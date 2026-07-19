'use client';

import { AuthGuard } from '@/shared/components/guards/AuthGuard';
import { AccountView } from '@/modules/dashboard/views/AccountView';
import { BuyerAccountSkeleton } from '@/design-system';

export default function AccountPage() {
  return (
    <AuthGuard roles={['BUYER', 'DEALER', 'ADMIN']} fallback={<BuyerAccountSkeleton />}>
      <AccountView />
    </AuthGuard>
  );
}
