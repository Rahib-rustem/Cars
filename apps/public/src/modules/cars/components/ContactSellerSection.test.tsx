import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ComponentProps } from 'react';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { ContactSellerSection } from './ContactSellerSection';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
}));

vi.mock('@/shared/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: null,
    isAuthenticated: false,
    authHint: false,
    login: vi.fn(),
  }),
}));

vi.mock('@/shared/libs/api', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
}));

import { apiClient } from '@/shared/libs/api';

const REAL_PHONE = '+994551112233';

function renderSection(props: Partial<ComponentProps<typeof ContactSellerSection>> = {}) {
  return render(
    <I18nProvider initialDictionary={az}>
      <ContactSellerSection listingId={10679} sellerName="Əli" {...props} />
    </I18nProvider>,
  );
}

describe('ContactSellerSection', () => {
  beforeEach(() => {
    vi.mocked(apiClient.get).mockImplementation(async (url: string) => {
      if (String(url).includes('contact-phone')) {
        return { status: 200, data: { phone: REAL_PHONE } } as never;
      }
      return { status: 204, data: null } as never;
    });
  });

  it('lets the buyer close the message composer and return to the Mesaj button', async () => {
    const user = userEvent.setup();
    renderSection();

    const openButtons = screen.getAllByRole('button', { name: az['inquiry.message'] });
    expect(openButtons.length).toBeGreaterThan(0);
    await user.click(openButtons[0]);

    expect(screen.getByRole('button', { name: az['action.close'] })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: az['action.close'] }));

    expect(screen.queryByRole('button', { name: az['action.close'] })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: az['inquiry.message'] }).length).toBeGreaterThan(0);
  });

  it('keeps Nömrəni göstər on desktop and uses Zəng et on mobile', () => {
    renderSection({ sellerPhone: '+994 •••••• 834' });
    expect(screen.getByRole('button', { name: az['car.contact.showPhone'] })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: az['car.contact.call'] })).toBeInTheDocument();
  });

  it('reveals the real number then offers a tel: link when Zəng et is pressed', async () => {
    const user = userEvent.setup();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { href: 'http://localhost/' },
    });
    renderSection({ sellerPhone: '+994 •••••• 834' });

    await user.click(screen.getByRole('button', { name: az['car.contact.call'] }));

    expect(apiClient.get).toHaveBeenCalledWith('/cars/10679/contact-phone');
    const callLinks = await screen.findAllByRole('link', { name: az['car.contact.call'] });
    expect(callLinks.some((link) => link.getAttribute('href') === `tel:${REAL_PHONE}`)).toBe(true);
  });

  it('keeps Zəng et on the listing bar, not inside the message composer', async () => {
    const user = userEvent.setup();
    renderSection({ sellerPhone: '+994 •••••• 834' });

    await user.click(screen.getAllByRole('button', { name: az['inquiry.message'] })[0]);

    expect(screen.getByRole('heading', { name: 'Əli' })).toBeInTheDocument();
    expect(screen.queryByText(az['inquiry.startTitle'])).not.toBeInTheDocument();
    const callButton = screen.getByRole('button', { name: az['car.contact.call'] });
    expect(callButton.closest('.fixed')).not.toBeNull();
    expect(screen.getByRole('heading', { name: 'Əli' }).closest('.max-lg\\:fixed')).not.toBeNull();
  });

  it('shows the official seal in the composer for an official dealer listing', async () => {
    const user = userEvent.setup();
    renderSection({ isOfficial: true, dealerSlug: 'changan-az', sellerName: 'Changan Azerbaijan' });

    await user.click(screen.getAllByRole('button', { name: az['inquiry.message'] })[0]);

    expect(screen.getByLabelText(az['car.dealer.officialDistributor'])).toBeInTheDocument();
  });

  it('hides the official seal in the composer for a regular salon', async () => {
    const user = userEvent.setup();
    renderSection({ isOfficial: false, dealerSlug: 'salon', sellerName: 'Şəhər Avtosalon' });

    await user.click(screen.getAllByRole('button', { name: az['inquiry.message'] })[0]);

    expect(screen.queryByLabelText(az['car.dealer.officialDistributor'])).not.toBeInTheDocument();
  });
});
