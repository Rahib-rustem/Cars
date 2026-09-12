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

function renderDealerSection(sellerPhone = '+994 •••••• 233') {
  return render(
    <I18nProvider initialDictionary={az}>
      <ContactSellerSection
        listingId={10679}
        listingTitle="2026 BYD Destroyer 05"
        sellerName="Turbo Cars"
        sellerPhone={sellerPhone}
        dealerId={7}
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

  it('replaces internal messaging with branded WhatsApp actions', () => {
    renderSection();
    expect(screen.getAllByRole('button', { name: 'WhatsApp' })).toHaveLength(2);
    expect(screen.queryByText(az['inquiry.message'])).not.toBeInTheDocument();
  });

  it('keeps desktop show-number and mobile call actions', () => {
    renderSection();
    expect(screen.getByRole('button', { name: az['car.contact.showPhone'] })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: az['car.contact.call'] })).toBeInTheDocument();
  });

  it(
    'always shows the seller\'s name and avatar next to the sticky mobile ' +
      'call/WhatsApp bar — the "who am I contacting" context stays right ' +
      'next to the actions no matter how far the page is scrolled',
    () => {
      renderSection();
      // The identity block above the fold hides its own name/avatar on
      // mobile specifically so this is the only mobile copy — desktop
      // (which has no sticky bar) keeps its own, so the text still exists
      // twice in the DOM overall.
      expect(screen.getAllByText('Əli')).toHaveLength(2);
      // Icon-only in the sticky bar (no room for name + avatar + two full
      // labelled buttons on one row) — still reachable by accessible name.
      expect(screen.getByRole('button', { name: az['car.contact.call'] })).toBeInTheDocument();
      expect(screen.getAllByRole('button', { name: 'WhatsApp' })).toHaveLength(2);
    },
  );

  it(
    'a dealer listing keeps the original full-width labelled sticky bar — ' +
      'this component never renders a dealer\'s name at all (that lives in ' +
      'its own card elsewhere on the page), so there is nothing to echo ' +
      'into the sticky bar the way a private seller\'s name is',
    () => {
      renderDealerSection();
      expect(screen.queryByText('Turbo Cars')).not.toBeInTheDocument();
      // Original labelled buttons — visible text, not just an aria-label.
      expect(screen.getByText(az['car.contact.call'])).toBeInTheDocument();
      expect(screen.getAllByRole('button', { name: 'WhatsApp' })).toHaveLength(2);
    },
  );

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
