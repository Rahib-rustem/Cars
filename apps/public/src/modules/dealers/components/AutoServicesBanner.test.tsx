import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { AutoServicesBanner } from './AutoServicesBanner';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/avtosalonlar',
}));

vi.mock('next/link', () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a>,
}));

const authState: { user: { role: string } | null } = { user: null };
vi.mock('@/shared/contexts/AuthContext', () => ({
  useAuth: () => ({ user: authState.user }),
}));

function renderBanner() {
  return render(
    <I18nProvider initialDictionary={az}>
      <AutoServicesBanner />
    </I18nProvider>,
  );
}

describe('AutoServicesBanner', () => {
  it('leads with the concrete Avtosalon offer, notes the other categories as "coming soon", and a "create showroom" CTA for a guest', () => {
    authState.user = null;
    renderBanner();

    expect(screen.getByText(az['autoServices.banner.title'])).toBeInTheDocument();
    expect(screen.getByText(az['autoServices.banner.desc'])).toBeInTheDocument();
    expect(screen.getByText(az['autoServices.banner.soon'])).toBeInTheDocument();

    const cta = screen.getByRole('link', { name: new RegExp(az['autoServices.banner.cta']) });
    expect(cta).toHaveAttribute('href', '/avtosalonlar/qosul');
  });

  it('sends a signed-in dealer to the dashboard instead', () => {
    authState.user = { role: 'DEALER' };
    renderBanner();

    const cta = screen.getByRole('link', { name: new RegExp(az['autoServices.cta.dashboard']) });
    expect(cta).toHaveAttribute('href', '/dashboard');
  });
});
