'use client';

import { AuthGuard } from '@/shared/components/guards/AuthGuard';
import { DashboardSidebar } from '@/modules/dashboard/components/DashboardSidebar';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard roles={['DEALER', 'ADMIN']}>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="flex gap-8">
          <DashboardSidebar />
          <main className="min-w-0 flex-1">{children}</main>
        </div>
      </div>
    </AuthGuard>
  );
}
