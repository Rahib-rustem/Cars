'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { AuthGuard } from '@/shared/components/guards/AuthGuard';
import { DashboardSidebar } from '@/modules/dashboard/components/DashboardSidebar';
import { Breadcrumbs } from '@/shared/components/Breadcrumbs';
import { Button } from '@/design-system';
import { MenuIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';

// Routes that render full-width, without the dashboard sidebar (e.g. a live-page preview).
const FULL_BLEED_ROUTES = ['/dashboard/verification/preview'];

// Breadcrumb trail per dashboard route — kept here (not on each page) so it renders once,
// above the sidebar split, flush at the true top-left of the section instead of indented
// next to the sidebar. Routes not listed simply get no breadcrumb.
const BREADCRUMB_LABEL_KEYS: Record<string, 'dash.overview'> = {
  '/dashboard': 'dash.overview',
};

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

  const breadcrumbKey = BREADCRUMB_LABEL_KEYS[pathname];

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      {breadcrumbKey && (
        <Breadcrumbs
          items={[{ label: t('nav.home'), href: '/' }, { label: t(breadcrumbKey) }]}
          ariaLabel={t('nav.breadcrumb')}
          moreLabel={t('nav.breadcrumbMore')}
          className="mb-4"
        />
      )}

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
        {/* Nested inside layout <main> — use section, not a second main. min-h reserves
         * space so a short skeleton→loaded swap doesn't shrink the page below the viewport
         * and yank the site footer up, then back down on the next tab (real CLS bug). */}
        <section className="min-h-[70vh] min-w-0 flex-1" aria-label={t('nav.dashboard')}>
          {children}
        </section>
      </div>
    </div>
  );
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard roles={['DEALER']}>
      <DashboardLayoutShell>{children}</DashboardLayoutShell>
    </AuthGuard>
  );
}
