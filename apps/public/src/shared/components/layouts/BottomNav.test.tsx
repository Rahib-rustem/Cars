import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { BottomNav, BottomNavSpacer, hasOwnBottomBar } from './BottomNav';

let mockPathname = '/';
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => mockPathname,
}));

vi.mock('next/link', () => ({
  default: ({ children, href, ...props }: { children: ReactNode; href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

let mockUser: { role?: string } | null = null;
vi.mock('@/shared/contexts/AuthContext', () => ({
  useAuth: () => ({ user: mockUser }),
}));

vi.mock('@/shared/hooks/useHideOnScroll', () => ({
  useHideOnScroll: () => false,
}));

function renderNav() {
  return render(
    <I18nProvider initialDictionary={az}>
      <BottomNav />
    </I18nProvider>,
  );
}

function renderSpacer() {
  return render(
    <I18nProvider initialDictionary={az}>
      <BottomNavSpacer />
    </I18nProvider>,
  );
}

describe('hasOwnBottomBar', () => {
  it('excludes car detail pages (own call/WhatsApp bar)', () => {
    expect(hasOwnBottomBar('/elanlar/10748-toyota-prius-2026')).toBe(true);
  });

  it('excludes the create-listing wizard (own step bar)', () => {
    expect(hasOwnBottomBar('/elanlar/yarat')).toBe(true);
  });

  it('excludes dealer and salon detail pages (own contact bar)', () => {
    expect(hasOwnBottomBar('/dealers/some-dealer')).toBe(true);
    expect(hasOwnBottomBar('/avtosalonlar/some-salon')).toBe(true);
  });

  it('excludes the dealer back-office (its own hamburger nav)', () => {
    expect(hasOwnBottomBar('/dashboard')).toBe(true);
    expect(hasOwnBottomBar('/dashboard/listings')).toBe(true);
  });

  it('does not exclude the catalog index, make/city hubs, or the home page', () => {
    expect(hasOwnBottomBar('/')).toBe(false);
    expect(hasOwnBottomBar('/elanlar')).toBe(false);
    expect(hasOwnBottomBar('/elanlar/marka/bmw')).toBe(false);
    expect(hasOwnBottomBar('/elanlar/sheher/baku')).toBe(false);
    expect(hasOwnBottomBar('/dealers')).toBe(false);
  });
});

describe('BottomNav', () => {
  beforeEach(() => {
    mockPathname = '/';
    mockUser = null;
  });

  it('renders all five tabs, always, regardless of auth state — no Saxlanılanlar tab, that stays header-only', () => {
    renderNav();
    expect(screen.getByText('Əsas')).toBeInTheDocument();
    expect(screen.queryByText('Saxlanılanlar')).not.toBeInTheDocument();
    expect(screen.getByText('Axtarış')).toBeInTheDocument();
    expect(screen.getByText('Yeni elan')).toBeInTheDocument();
    expect(screen.getByText('Mesajlar')).toBeInTheDocument();
    expect(screen.getByText('Kabinet')).toBeInTheDocument();
  });

  it('links Axtarış to the search page', () => {
    renderNav();
    expect(screen.getByText('Axtarış').closest('a')).toHaveAttribute('href', '/axtaris');
  });

  it('marks Axtarış active on the search page', () => {
    mockPathname = '/axtaris';
    renderNav();
    expect(screen.getByText('Axtarış').closest('a')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByText('Əsas').closest('a')).not.toHaveAttribute('aria-current');
  });

  it('links Mesajlar straight to the gated route — middleware handles the login redirect', () => {
    renderNav();
    expect(screen.getByText('Mesajlar').closest('a')).toHaveAttribute(
      'href',
      '/account/inquiries',
    );
  });

  it('sends a dealer\'s Mesajlar to the dashboard inbox — one inbox per role, like the app', () => {
    mockUser = { role: 'DEALER' };
    renderNav();
    expect(screen.getByText('Mesajlar').closest('a')).toHaveAttribute('href', '/dashboard/inquiries');
  });

  it('keeps a buyer\'s Mesajlar on /account/inquiries', () => {
    mockUser = { role: 'BUYER' };
    renderNav();
    expect(screen.getByText('Mesajlar').closest('a')).toHaveAttribute('href', '/account/inquiries');
  });

  it('points Kabinet at /account for an anonymous visitor', () => {
    mockUser = null;
    renderNav();
    expect(screen.getByText('Kabinet').closest('a')).toHaveAttribute('href', '/account');
  });

  it('points Kabinet at /account for a buyer', () => {
    mockUser = { role: 'BUYER' };
    renderNav();
    expect(screen.getByText('Kabinet').closest('a')).toHaveAttribute('href', '/account');
  });

  it('points Kabinet at /dashboard for a dealer', () => {
    mockUser = { role: 'DEALER' };
    renderNav();
    expect(screen.getByText('Kabinet').closest('a')).toHaveAttribute('href', '/dashboard');
  });

  it('marks Əsas active on the home page', () => {
    mockPathname = '/';
    renderNav();
    expect(screen.getByText('Əsas').closest('a')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByText('Kabinet').closest('a')).not.toHaveAttribute('aria-current');
  });

  it('marks Kabinet active under /account/favorites — no tab of its own since saved stays header-only, Kabinet is the closest remaining destination', () => {
    mockPathname = '/account/favorites';
    renderNav();
    expect(screen.getByText('Kabinet').closest('a')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByText('Əsas').closest('a')).not.toHaveAttribute('aria-current');
  });

  it('marks Mesajlar active under /account/inquiries, not Kabinet', () => {
    mockPathname = '/account/inquiries';
    renderNav();
    expect(screen.getByText('Mesajlar').closest('a')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByText('Kabinet').closest('a')).not.toHaveAttribute('aria-current');
  });

  it('marks Kabinet active on other /account pages', () => {
    mockPathname = '/account/profile';
    renderNav();
    expect(screen.getByText('Kabinet').closest('a')).toHaveAttribute('aria-current', 'page');
  });

  it('renders nothing on a route with its own bottom bar', () => {
    mockPathname = '/elanlar/10748-toyota-prius-2026';
    const { container } = renderNav();
    expect(container).toBeEmptyDOMElement();
  });
});

describe('BottomNavSpacer', () => {
  it('reserves space on a normal route', () => {
    mockPathname = '/';
    const { container } = renderSpacer();
    expect(container.firstChild).not.toBeNull();
  });

  it('renders nothing where BottomNav itself renders nothing', () => {
    mockPathname = '/dashboard';
    const { container } = renderSpacer();
    expect(container).toBeEmptyDOMElement();
  });
});
