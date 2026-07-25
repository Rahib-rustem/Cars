'use client';

import { useState } from 'react';
import { AuthGuard } from '@/shared/components/guards/AuthGuard';
import { DashboardSidebar } from '@/modules/dashboard/components/DashboardSidebar';
import { Button } from '@/design-system';
import { MenuIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';

function DashboardLayoutShell({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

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
