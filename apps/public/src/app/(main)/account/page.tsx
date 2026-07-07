'use client';

import { AuthGuard } from '@/shared/components/guards/AuthGuard';
import { AccountView } from '@/modules/dashboard/views/AccountView';

export default function AccountPage() {
  return (
    <AuthGuard roles={['DEALER', 'ADMIN', 'BUYER']}>
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        <AccountView />
      </div>
    </AuthGuard>
  );
}
