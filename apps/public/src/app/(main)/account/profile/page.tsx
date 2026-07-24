'use client';

import { AuthGuard } from '@/shared/components/guards/AuthGuard';
import { BuyerProfileView } from '@/modules/account/views/BuyerProfileView';
import { AccountFormSkeleton } from '@/design-system';

export default function AccountProfilePage() {
  return (
    <AuthGuard roles={['BUYER', 'DEALER', 'ADMIN']} fallback={<AccountFormSkeleton />}>
      <BuyerProfileView />
    </AuthGuard>
  );
}
