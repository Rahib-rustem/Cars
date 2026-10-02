import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { SellerContactBar } from './SellerContactBar';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/',
}));

const authUser: { id: number | null } = { id: null };
vi.mock('@/shared/contexts/AuthContext', () => ({
  useAuth: () => ({ user: authUser.id ? { id: authUser.id } : null, isAuthenticated: false, login: vi.fn() }),
}));

vi.mock('@/shared/libs/api', () => ({
  apiClient: { get: vi.fn() },
}));
import { apiClient } from '@/shared/libs/api';

// SellerMessageModal/SellerInfoSheet have their own full test suites — here we only need
// to know the bar opened the right one, not re-test their internals.
vi.mock('./SellerMessageModal', () => ({
  SellerMessageModal: ({ open }: { open: boolean }) => (open ? <div>mock-message-modal</div> : null),
}));

const realPhone = '+994551112233';

function renderBar(props: Partial<React.ComponentProps<typeof SellerContactBar>> = {}) {
  return render(
    <I18nProvider initialDictionary={az}>
      <SellerContactBar
        listingId={10679}
        listingTitle="2026 BYD Destroyer 05"
        sellerName="Anar Məmmədov"
        ownerId={211}
        location="Bakı, Nərimanov r."
        memberSince="2019-03-01T00:00:00"
        activeListingCount={3}
        {...props}
      />
    </I18nProvider>,
  );
}

describe('SellerContactBar', () => {
  beforeEach(() => {
    authUser.id = null;
    vi.mocked(apiClient.get).mockReset().mockResolvedValue({ data: { phone: realPhone } } as never);
    vi.stubGlobal('location', { ...window.location, href: '' });
  });

  it('renders the identity row and both direct-action buttons', () => {
    renderBar();
    expect(screen.getByText('Anar Məmmədov')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: az['car.contact.call'] })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: az['car.contact.message'] })).toBeInTheDocument();
  });

  it('tapping the identity row opens the seller-info sheet, not a direct action', async () => {
    const user = userEvent.setup();
    renderBar();
    await user.click(screen.getByText('Anar Məmmədov'));
    expect(await screen.findByText(az['car.seller.info'])).toBeInTheDocument();
    expect(apiClient.get).not.toHaveBeenCalled();
  });

  it('tapping Zəng et reveals the phone and dials directly — no sheet opens', async () => {
    const user = userEvent.setup();
    renderBar();
    await user.click(screen.getByRole('button', { name: az['car.contact.call'] }));

    await waitFor(() => expect(window.location.href).toBe(`tel:${realPhone}`));
    expect(apiClient.get).toHaveBeenCalledWith('/cars/10679/contact-phone');
    expect(screen.queryByText(az['car.seller.info'])).not.toBeInTheDocument();
  });

  it('tapping Mesaj opens the message modal directly — no sheet opens', async () => {
    const user = userEvent.setup();
    renderBar();
    await user.click(screen.getByRole('button', { name: az['car.contact.message'] }));

    expect(await screen.findByText('mock-message-modal')).toBeInTheDocument();
    expect(screen.queryByText(az['car.seller.info'])).not.toBeInTheDocument();
  });

  it('renders nothing for the listing owner viewing their own ad', () => {
    authUser.id = 211;
    const { container } = renderBar();
    expect(container).toBeEmptyDOMElement();
  });
});
