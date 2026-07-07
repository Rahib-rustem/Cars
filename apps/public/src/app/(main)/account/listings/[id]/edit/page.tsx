'use client';

import { use } from 'react';
import { AuthGuard } from '@/shared/components/guards/AuthGuard';
import { EditListingView } from '@/modules/dashboard/views/EditListingView';

interface Props {
  params: Promise<{ id: string }>;
}

export default function AccountEditListingPage({ params }: Props) {
  const { id } = use(params);
  return (
    <AuthGuard roles={['BUYER', 'DEALER', 'ADMIN']}>
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        <EditListingView listingId={Number(id)} successPath="/account" />
      </div>
    </AuthGuard>
  );
}
