import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { ContactSellerSection } from './ContactSellerSection';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
}));

vi.mock('@/shared/contexts/AuthContext', () => ({
  useAuth: () => ({ user: null }),
}));

vi.mock('@/shared/libs/api', () => ({
  apiClient: { get: vi.fn() },
}));

import { apiClient } from '@/shared/libs/api';

const realPhone = '+994551112233';

function renderSection(sellerPhone = '+994 •••••• 233') {
  return render(
    <I18nProvider initialDictionary={az}>
      <ContactSellerSection
        listingId={10679}
        listingTitle="2026 BYD Destroyer 05"
        sellerName="Əli"
        sellerPhone={sellerPhone}
      />
    </I18nProvider>,
  );
}

describe('ContactSellerSection', () => {
  beforeEach(() => {
    vi.mocked(apiClient.get).mockResolvedValue({ data: { phone: realPhone } } as never);
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn(() => ({ matches: true })),
    });
  });

  it('replaces internal messaging with a branded WhatsApp action', () => {
    // Desktop-only now (see component doc) — the mobile fixed bar moved to
    // SellerContactBar/DealerContactBar, covered by their own test files.
    renderSection();
    expect(screen.getAllByRole('button', { name: 'WhatsApp' })).toHaveLength(1);
    expect(screen.queryByText(az['inquiry.message'])).not.toBeInTheDocument();
  });

  it('reveals the number into a call link on desktop', async () => {
    renderSection();
    expect(screen.getByRole('button', { name: az['car.contact.showPhone'] })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: az['car.contact.showPhone'] }));
    await waitFor(() =>
      expect(screen.getByRole('link', { name: az['car.contact.call'] })).toHaveAttribute(
        'href',
        `tel:${realPhone}`,
      ),
    );
  });

  it('reveals the protected phone and opens a prefilled WhatsApp URL', async () => {
    const pendingTab = { location: { href: '' }, close: vi.fn() };
    vi.spyOn(window, 'open').mockReturnValue(pendingTab as unknown as Window);
    renderSection();

    await userEvent.click(screen.getAllByRole('button', { name: 'WhatsApp' })[0]);

    await waitFor(() => expect(pendingTab.location.href).toContain('https://wa.me/994551112233'));
    expect(decodeURIComponent(pendingTab.location.href)).toContain('2026 BYD Destroyer 05');
    expect(apiClient.get).toHaveBeenCalledWith('/cars/10679/contact-phone');
  });
});
