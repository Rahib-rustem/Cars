'use client';

import { AuthGuard } from '@/shared/components/guards/AuthGuard';
import { AccountView } from '@/modules/dashboard/views/AccountView';

export default function AccountPage() {
  return (
    <AuthGuard roles={['BUYER', 'DEALER', 'ADMIN']}>
      <AccountView />
    </AuthGuard>
  );
}
