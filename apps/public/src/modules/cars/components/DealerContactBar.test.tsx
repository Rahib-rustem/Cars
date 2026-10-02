import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { DealerContactBar } from './DealerContactBar';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/',
}));

const authUser: { dealerId: number | null } = { dealerId: null };
vi.mock('@/shared/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: authUser.dealerId ? { dealerId: authUser.dealerId } : null,
    isAuthenticated: false,
    login: vi.fn(),
  }),
}));

vi.mock('@/shared/libs/api', () => ({
  apiClient: { get: vi.fn() },
}));
import { apiClient } from '@/shared/libs/api';

vi.mock('./SellerMessageModal', () => ({
  SellerMessageModal: ({ open }: { open: boolean }) => (open ? <div>mock-message-modal</div> : null),
}));

vi.mock('next/link', () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => <a href={href}>{children}</a>,
}));

const realPhone = '+994551112233';

function renderBar(props: Partial<React.ComponentProps<typeof DealerContactBar>> = {}) {
  return render(
    <I18nProvider initialDictionary={az}>
      <DealerContactBar
        listingId={10679}
        listingTitle="2026 BYD Destroyer 05"
        dealerId={1417}
        dealerSlug="bmw-baku"
        dealerName="BMW Baku"
        dealerLogoUrl={null}
        {...props}
      />
    </I18nProvider>,
  );
}

describe('DealerContactBar', () => {
  beforeEach(() => {
    authUser.dealerId = null;
    vi.mocked(apiClient.get).mockReset().mockResolvedValue({ data: { phone: realPhone } } as never);
    vi.stubGlobal('location', { ...window.location, href: '' });
  });

  it('the identity area links straight to the dealer’s own page', () => {
    renderBar();
    expect(screen.getByRole('link', { name: /BMW Baku/ })).toHaveAttribute(
      'href',
      '/avtosalonlar/bmw-baku',
    );
  });

  it('Zəng et reveals the phone and dials directly', async () => {
    const user = userEvent.setup();
    renderBar();
    await user.click(screen.getByRole('button', { name: az['car.contact.call'] }));

    await waitFor(() => expect(window.location.href).toBe(`tel:${realPhone}`));
    expect(apiClient.get).toHaveBeenCalledWith('/cars/10679/contact-phone');
  });

  it('Mesaj opens the message modal directly, addressed to the dealer', async () => {
    const user = userEvent.setup();
    renderBar();
    await user.click(screen.getByRole('button', { name: az['car.contact.message'] }));
    expect(await screen.findByText('mock-message-modal')).toBeInTheDocument();
  });

  it('renders nothing for the dealer viewing their own listing', () => {
    authUser.dealerId = 1417;
    const { container } = renderBar();
    expect(container).toBeEmptyDOMElement();
  });
});
