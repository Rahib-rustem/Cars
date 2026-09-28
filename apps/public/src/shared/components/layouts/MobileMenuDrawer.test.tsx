import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi, beforeEach } from 'vitest';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
}));

vi.mock('next/link', () => ({
  default: ({ children, href, ...props }: { children: ReactNode; href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

let mockUser: { role?: string } | null = null;
let mockIsLoading = false;
let mockAuthHint = false;
vi.mock('@/shared/contexts/AuthContext', () => ({
  useAuth: () => ({ user: mockUser, isLoading: mockIsLoading, authHint: mockAuthHint }),
}));

import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { MobileMenuTrigger } from './MobileMenuDrawer';

function renderTrigger() {
  return render(
    <I18nProvider initialDictionary={az}>
      <MobileMenuTrigger />
    </I18nProvider>,
  );
}

describe('MobileMenuTrigger', () => {
  beforeEach(() => {
    mockUser = null;
    mockIsLoading = false;
    mockAuthHint = false;
  });

  it('shows only the trigger button until opened — no drawer content in the DOM yet', () => {
    renderTrigger();
    expect(screen.getByRole('button', { name: 'Menyu' })).toBeInTheDocument();
    expect(screen.queryByText('Avtosalonlar')).not.toBeInTheDocument();
  });

  it('opens the drawer with Elan yerləşdir/Avtosalonlar always present, and Daxil ol for an anonymous visitor', async () => {
    const user = userEvent.setup();
    renderTrigger();

    await user.click(screen.getByRole('button', { name: 'Menyu' }));

    expect(screen.getByText('Elan yerləşdir').closest('a')).toHaveAttribute(
      'href',
      '/elanlar/yarat',
    );
    expect(screen.getByText('Avtosalonlar').closest('a')).toHaveAttribute('href', '/avtosalonlar');
    expect(screen.getByText('Daxil ol').closest('a')).toHaveAttribute('href', '/login');
    expect(screen.queryByText('Elanlarım')).not.toBeInTheDocument();
  });

  it('shows a loading skeleton instead of Daxil ol while the session is still resolving', async () => {
    mockAuthHint = true;
    mockIsLoading = true;
    const user = userEvent.setup();
    renderTrigger();

    await user.click(screen.getByRole('button', { name: 'Menyu' }));

    expect(screen.queryByText('Daxil ol')).not.toBeInTheDocument();
  });

  it('shows Elanlarım/Profil for a signed-in buyer, pointing at the buyer account pages', async () => {
    mockUser = { role: 'BUYER' };
    const user = userEvent.setup();
    renderTrigger();

    await user.click(screen.getByRole('button', { name: 'Menyu' }));

    expect(screen.getByText('Elanlarım').closest('a')).toHaveAttribute(
      'href',
      '/account/listings',
    );
    expect(screen.getByText('Profil').closest('a')).toHaveAttribute('href', '/account/profile');
    expect(screen.queryByText('Daxil ol')).not.toBeInTheDocument();
  });

  it("routes a dealer's Elanlarım to the dashboard listings page instead", async () => {
    mockUser = { role: 'DEALER' };
    const user = userEvent.setup();
    renderTrigger();

    await user.click(screen.getByRole('button', { name: 'Menyu' }));

    expect(screen.getByText('Elanlarım').closest('a')).toHaveAttribute(
      'href',
      '/dashboard/listings',
    );
  });

  it('always shows the Məxfilik link at the bottom', async () => {
    const user = userEvent.setup();
    renderTrigger();

    await user.click(screen.getByRole('button', { name: 'Menyu' }));

    expect(screen.getByText('Məxfilik').closest('a')).toHaveAttribute(
      'href',
      '/sehifeler/mexfilik',
    );
  });

  it('closes when the scrim is clicked, removing the drawer content again', async () => {
    const user = userEvent.setup();
    renderTrigger();

    await user.click(screen.getByRole('button', { name: 'Menyu' }));
    expect(screen.getByText('Avtosalonlar')).toBeInTheDocument();

    // The overlay portals to document.body, outside RTL's own container.
    const scrim = document.body.querySelector('[role="presentation"]');
    expect(scrim).not.toBeNull();
    await user.click(scrim as Element);

    expect(screen.queryByText('Avtosalonlar')).not.toBeInTheDocument();
  });

  it('closes when a tile is navigated to', async () => {
    const user = userEvent.setup();
    renderTrigger();

    await user.click(screen.getByRole('button', { name: 'Menyu' }));
    await user.click(screen.getByText('Avtosalonlar'));

    expect(screen.queryByText('Avtosalonlar')).not.toBeInTheDocument();
  });
});
