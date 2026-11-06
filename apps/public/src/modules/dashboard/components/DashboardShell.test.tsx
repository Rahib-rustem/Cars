import type { ReactNode } from 'react';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { DashboardShell } from './DashboardShell';

// The breadcrumb lives here (not on each dashboard page) so it renders once, above the
// sidebar split, flush at the true top-left of the section — see DashboardShell.tsx.

let mockPathname = '/dashboard';
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => mockPathname,
}));

vi.mock('next/link', () => ({
  default: ({ children, href }: { children: ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock('@/shared/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { firstName: 'Rəşad', lastName: 'Məmmədov', role: 'DEALER' },
    isLoading: false,
    isAuthenticated: true,
    login: vi.fn(),
  }),
}));

vi.mock('../services/dashboardApi', () => ({
  invalidateSalonCache: vi.fn(),
  dashboardApi: {
    getSalon: vi.fn().mockResolvedValue({ published: null, pending: null }),
  },
}));

const dealerRole = { current: 'OWNER' as 'OWNER' | 'MANAGER' | 'STAFF' | null };
vi.mock('../hooks/useDealerRole', () => ({
  useDealerRole: () => dealerRole.current,
  canManage: (r: string | null) => r === 'OWNER' || r === 'MANAGER',
  invalidateDealerRole: () => undefined,
}));

function renderShell() {
  return render(
    <I18nProvider initialDictionary={az}>
      <DashboardShell>
        <div>page content</div>
      </DashboardShell>
    </I18nProvider>,
  );
}

describe('DashboardShell breadcrumb', () => {
  beforeEach(() => {
    mockPathname = '/dashboard';
  });

  it('renders a top-of-section breadcrumb (above the sidebar split) on /dashboard', async () => {
    renderShell();

    const nav = await screen.findByRole('navigation', { name: az['nav.breadcrumb'] });
    expect(within(nav).getAllByText(az['nav.home']).length).toBeGreaterThan(0);
    expect(within(nav).getAllByText(az['dash.overview']).length).toBeGreaterThan(0);
  });

  it('renders no breadcrumb on a route with no configured trail', async () => {
    mockPathname = '/dashboard/account';
    renderShell();

    await screen.findByText('page content');
    expect(screen.queryByRole('navigation', { name: az['nav.breadcrumb'] })).not.toBeInTheDocument();
  });
});
