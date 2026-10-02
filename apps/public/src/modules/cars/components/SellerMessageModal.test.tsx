import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { SellerMessageModal } from './SellerMessageModal';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/',
}));

const authState: { isAuthenticated: boolean } = { isAuthenticated: true };
const login = vi.fn();
vi.mock('@/shared/contexts/AuthContext', () => ({
  useAuth: () => ({ isAuthenticated: authState.isAuthenticated, login }),
}));

const createInquiry = vi.fn();
vi.mock('@/modules/account/services/inquiriesApi', () => ({
  inquiriesApi: { createInquiry: (...args: unknown[]) => createInquiry(...args) },
}));

vi.mock('@/modules/auth/components/OtpAuthFlow', () => ({
  OtpAuthFlow: ({ onSuccess }: { onSuccess: (r: unknown) => void }) => (
    <button type="button" onClick={() => onSuccess({ userId: 7 })}>
      mock-verify
    </button>
  ),
}));

function renderModal(onClose = vi.fn()) {
  return render(
    <I18nProvider initialDictionary={az}>
      <SellerMessageModal
        open
        onClose={onClose}
        carId={10679}
        listingTitle="2026 BYD Destroyer 05"
        sellerName="Əli"
      />
    </I18nProvider>,
  );
}

describe('SellerMessageModal', () => {
  beforeEach(() => {
    authState.isAuthenticated = true;
    createInquiry.mockReset().mockResolvedValue({ id: 1 });
    login.mockReset();
  });

  it('pre-fills the template with the listing title interpolated', () => {
    renderModal();
    expect(screen.getByRole('textbox')).toHaveValue(
      az['car.contact.messageTemplate'].replace('{{title}}', '2026 BYD Destroyer 05'),
    );
  });

  it('sends the edited message for a signed-in user and shows the success step', async () => {
    const user = userEvent.setup();
    renderModal();
    const textbox = screen.getByRole('textbox');
    await user.clear(textbox);
    await user.type(textbox, 'Salam, hələ aktivdir?');
    await user.click(screen.getByRole('button', { name: az['car.contact.sendMessage'] }));

    await waitFor(() =>
      expect(createInquiry).toHaveBeenCalledWith(10679, 'Salam, hələ aktivdir?'),
    );
    expect(await screen.findByText(az['inquiry.success.title'])).toBeInTheDocument();
  });

  it('blocks an empty message from being sent', async () => {
    const user = userEvent.setup();
    renderModal();
    await user.clear(screen.getByRole('textbox'));
    expect(screen.getByRole('button', { name: az['car.contact.sendMessage'] })).toBeDisabled();
  });

  it('routes an anonymous sender through OTP, then sends once verified', async () => {
    authState.isAuthenticated = false;
    const user = userEvent.setup();
    renderModal();
    await user.click(screen.getByRole('button', { name: az['car.contact.sendMessage'] }));

    expect(createInquiry).not.toHaveBeenCalled();
    await user.click(await screen.findByRole('button', { name: 'mock-verify' }));

    expect(login).toHaveBeenCalledWith({ userId: 7 });
    await waitFor(() => expect(createInquiry).toHaveBeenCalled());
    expect(await screen.findByText(az['inquiry.success.title'])).toBeInTheDocument();
  });

  it('surfaces an API error without losing the draft', async () => {
    createInquiry.mockRejectedValueOnce(Object.assign(new Error('boom'), { response: {} }));
    const user = userEvent.setup();
    renderModal();
    await user.click(screen.getByRole('button', { name: az['car.contact.sendMessage'] }));

    await waitFor(() => expect(screen.getByText(az['common.error'])).toBeInTheDocument());
    expect(screen.getByRole('textbox')).not.toHaveValue('');
  });

  it('re-templates the draft when reopened for a different listing', () => {
    const { rerender } = render(
      <I18nProvider initialDictionary={az}>
        <SellerMessageModal
          open
          onClose={vi.fn()}
          carId={1}
          listingTitle="Toyota Prius"
          sellerName="Əli"
        />
      </I18nProvider>,
    );
    rerender(
      <I18nProvider initialDictionary={az}>
        <SellerMessageModal
          open
          onClose={vi.fn()}
          carId={2}
          listingTitle="BMW X5"
          sellerName="Əli"
        />
      </I18nProvider>,
    );
    expect(screen.getByRole('textbox')).toHaveValue(
      az['car.contact.messageTemplate'].replace('{{title}}', 'BMW X5'),
    );
  });
});
