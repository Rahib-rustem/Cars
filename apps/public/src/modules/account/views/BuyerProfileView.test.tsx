import type { ReactNode } from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { ConfirmProvider, ToastProvider } from '@cars/ui/overlays';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { BuyerProfileView } from './BuyerProfileView';

const push = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, replace: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/account/profile',
}));

vi.mock('next/link', () => ({
  default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a>,
}));

// the account tabs need the inquiries badge provider; the page body is what's tested here
vi.mock('../components/AccountShell', () => ({
  AccountShell: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

const logoutAll = vi.fn();
vi.mock('@/shared/contexts/AuthContext', () => ({
  useAuth: () => ({ patchUser: vi.fn(), logout: vi.fn(), logoutAll: () => logoutAll() }),
}));

vi.mock('../services/accountApi', () => ({
  accountApi: {
    getSummary: vi.fn().mockResolvedValue({
      firstName: 'Rəşad', lastName: 'Məmmədov', email: null, emailVerified: false,
      phone: '+994551233456', canDeleteAccount: true, activeListings: 0, pendingListings: 0,
    }),
    getTelegramStatus: vi.fn().mockResolvedValue({ enabled: false, linked: false, linkUrl: '' }),
  },
}));

function renderView() {
  return render(
    <I18nProvider initialDictionary={az}>
      <ToastProvider>
        <ConfirmProvider>
          <BuyerProfileView />
        </ConfirmProvider>
      </ToastProvider>
    </I18nProvider>,
  );
}

async function clickLogoutAllAndConfirm() {
  const user = userEvent.setup();
  await user.click(await screen.findByRole('button', { name: az['account.security.logoutAll.button'] }));
  const dialog = await screen.findByRole('dialog');
  expect(within(dialog).getByText(az['account.security.logoutAll.confirmTitle'])).toBeInTheDocument();
  await user.click(within(dialog).getByRole('button', { name: az['account.security.logoutAll.button'] }));
}

describe('BuyerProfileView — Security: sign out of all devices', () => {
  beforeEach(() => {
    logoutAll.mockReset();
    push.mockReset();
  });

  it('asks first, then signs out everywhere and goes to the login page', async () => {
    logoutAll.mockResolvedValue(undefined);
    renderView();

    expect(await screen.findByText(az['account.security.title'])).toBeInTheDocument();
    await clickLogoutAllAndConfirm();

    await waitFor(() => expect(logoutAll).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(push).toHaveBeenCalledWith('/login'));
  });

  it('cancelling the question signs out nowhere', async () => {
    renderView();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: az['account.security.logoutAll.button'] }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: az['action.cancel'] }));

    expect(logoutAll).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });

  it('a failed request says why and keeps the user here, signed in', async () => {
    logoutAll.mockRejectedValue({
      isAxiosError: true,
      response: { status: 503, data: { code: 'common.service_unavailable', message: 'Servis əlçatmazdır' } },
    });
    renderView();

    await clickLogoutAllAndConfirm();

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });
});
