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

// SellerMessageModal has its own full test suite — here we only need to know the
// section opened it, not re-test its internals (same pattern as SellerContactBar.test.tsx).
vi.mock('./SellerMessageModal', () => ({
  SellerMessageModal: ({ open }: { open: boolean }) => (open ? <div>mock-message-modal</div> : null),
}));

const realPhone = '+994551112233';
const maskedPhone = '+994 •••••• 233';

function renderSection(sellerPhone: string | null = maskedPhone) {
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
    vi.mocked(apiClient.get).mockReset().mockResolvedValue({ data: { phone: realPhone } } as never);
    vi.stubGlobal('location', { ...window.location, href: '' });
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn(() => ({ matches: true })),
    });
  });

  it('Mesaj is a direct action — opens the message modal with no WhatsApp button on screen', () => {
    // WhatsApp is no longer a direct desktop button (istifadəçi: "desktopda da whatsap
    // buttonu bir başa göstərməyək") — it only surfaces inside the identity row's
    // SellerInfoSheet, same split as the mobile fixed bar.
    renderSection();
    expect(screen.getByRole('button', { name: az['car.contact.message'] })).toBeInTheDocument();
    expect(screen.queryByText(az['car.contact.whatsappWrite'])).not.toBeInTheDocument();
  });

  it('clicking Mesaj opens the message modal directly — no sheet opens', async () => {
    const user = userEvent.setup();
    renderSection();
    await user.click(screen.getByRole('button', { name: az['car.contact.message'] }));

    expect(await screen.findByText('mock-message-modal')).toBeInTheDocument();
    expect(screen.queryByText(az['car.seller.info'])).not.toBeInTheDocument();
  });

  it('clicking the identity row opens the seller-info sheet, not a direct action', async () => {
    const user = userEvent.setup();
    renderSection();
    await user.click(screen.getByText('Əli'));

    expect(await screen.findByText(az['car.seller.info'])).toBeInTheDocument();
    expect(apiClient.get).not.toHaveBeenCalled();
  });

  it('reveals the masked number into a tel: link on desktop', async () => {
    renderSection();
    // The button's own label IS the (masked) phone — not a fixed "Nömrəni göstər" string
    // (istifadəçi: "zəng et button ayrı və nömrə ayrı göstərilməsin, ona kliklədikdə həmin
    // buttonda nömrə görünməlidir").
    expect(screen.getByRole('button', { name: maskedPhone })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: maskedPhone }));
    await waitFor(() =>
      expect(screen.getByRole('link', { name: realPhone })).toHaveAttribute('href', `tel:${realPhone}`),
    );
    expect(apiClient.get).toHaveBeenCalledWith('/cars/10679/contact-phone');
  });
});
