import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { SellerInfoSheet } from './SellerInfoSheet';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/',
}));

function renderSheet(props: Partial<React.ComponentProps<typeof SellerInfoSheet>> = {}) {
  const onCall = vi.fn();
  const onWhatsApp = vi.fn();
  const onClose = vi.fn();
  render(
    <I18nProvider initialDictionary={az}>
      <SellerInfoSheet
        open
        onClose={onClose}
        sellerName="Anar Məmmədov"
        location="Bakı, Nərimanov r."
        memberSince="2019-03-01T00:00:00"
        activeListingCount={3}
        onCall={onCall}
        onWhatsApp={onWhatsApp}
        {...props}
      />
    </I18nProvider>,
  );
  return { onCall, onWhatsApp, onClose };
}

describe('SellerInfoSheet', () => {
  it('shows the seller identity, location and stats', () => {
    renderSheet();
    expect(screen.getByText('Anar Məmmədov')).toBeInTheDocument();
    expect(screen.getByText('Bakı, Nərimanov r.')).toBeInTheDocument();
    expect(screen.getByText(az['car.seller.memberSinceLabel'])).toBeInTheDocument();
    expect(screen.getByText(az['car.seller.memberSinceValue'].replace('{{year}}', '2019'))).toBeInTheDocument();
    expect(screen.getByText(az['car.seller.activeListingsLabel'])).toBeInTheDocument();
    expect(screen.getByText(az['car.seller.activeListingsValue'].replace('{{count}}', '3'))).toBeInTheDocument();
  });

  it('omits the stats row entirely when neither stat is available', () => {
    renderSheet({ memberSince: null, activeListingCount: null });
    expect(screen.queryByText(az['car.seller.memberSinceLabel'])).not.toBeInTheDocument();
  });

  it('has no "send a message from the app" option — Mesaj is already a direct button on the contact bar', () => {
    renderSheet();
    expect(screen.queryByText('Tətbiqdən mesaj göndər')).not.toBeInTheDocument();
  });

  it('calling each contact button fires its callback and closes the sheet', async () => {
    const user = userEvent.setup();
    const { onCall, onWhatsApp, onClose } = renderSheet();

    await user.click(screen.getByRole('button', { name: az['car.contact.call'] }));
    expect(onCall).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: az['car.contact.whatsappWrite'] }));
    expect(onWhatsApp).toHaveBeenCalledTimes(1);
  });
});
