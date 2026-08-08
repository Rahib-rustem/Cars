'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { AuthGuard } from '@/shared/components/guards/AuthGuard';
import { DashboardSidebar } from '@/modules/dashboard/components/DashboardSidebar';
import { Button } from '@/design-system';
import { MenuIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';

// Routes that render full-width, without the dashboard sidebar (e.g. a live-page preview).
const FULL_BLEED_ROUTES = ['/dashboard/verification/preview'];

function DashboardLayoutShell({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  if (FULL_BLEED_ROUTES.includes(pathname)) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-4 flex items-center justify-between lg:hidden">
        <p className="text-sm font-medium text-gray-600">{t('nav.dashboard')}</p>
        <Button
          variant="secondary"
          size="sm"
          leftIcon={<MenuIcon size={16} />}
          onClick={() => setMobileNavOpen(true)}
        >
          {t('nav.menu')}
        </Button>
      </div>

      <div className="flex gap-6 lg:gap-8">
        <DashboardSidebar
          mobileOpen={mobileNavOpen}
          onMobileClose={() => setMobileNavOpen(false)}
        />
        {/* Nested inside layout <main> — use section, not a second main */}
        <section className="min-w-0 flex-1" aria-label={t('nav.dashboard')}>
          {children}
        </section>
      </div>
    </div>
  );
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard roles={['DEALER', 'ADMIN']}>
      <DashboardLayoutShell>{children}</DashboardLayoutShell>
    </AuthGuard>
  );
}
