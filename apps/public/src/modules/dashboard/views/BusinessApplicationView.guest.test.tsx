import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { BusinessApplicationView } from './BusinessApplicationView';

// The guest → OTP wizard flow lives in its own file: it mounts the portal-based
// Modal + OtpInput on top of the full form, and bundling it with the authed-flow
// tests pushes a single jsdom worker past its heap ceiling (all cases pass in
// isolation). Splitting keeps every assertion, one fresh worker per file.

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
}));

vi.mock('next/link', () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

const patchUser = vi.fn();
const login = vi.fn();
vi.mock('@/shared/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: null,
    isLoading: false,
    login: (...args: unknown[]) => login(...args),
    patchUser: (...args: unknown[]) => patchUser(...args),
  }),
}));

const sendOtp = vi.fn();
const verifyOtp = vi.fn();
vi.mock('@/modules/auth/services/authApi', () => ({
  authApi: {
    me: vi.fn(),
    sendOtp: (...args: unknown[]) => sendOtp(...args),
    verifyOtp: (...args: unknown[]) => verifyOtp(...args),
  },
}));

const getBusinessApplication = vi.fn();
const submitBusinessApplication = vi.fn();
vi.mock('../services/dashboardApi', () => ({
  dashboardApi: {
    getBusinessApplication: (...args: unknown[]) => getBusinessApplication(...args),
    submitBusinessApplication: (...args: unknown[]) => submitBusinessApplication(...args),
  },
}));

vi.mock('../services/vehicleCatalogApi', () => ({
  vehicleCatalogApi: {
    groupedMakes: vi.fn().mockResolvedValue({ data: { popular: [], other: [] } }),
  },
}));

function renderView() {
  return render(
    <I18nProvider initialDictionary={az}>
      <BusinessApplicationView />
    </I18nProvider>,
  );
}

describe('BusinessApplicationView — guest OTP wizard', () => {
  beforeEach(() => {
    patchUser.mockReset();
    login.mockReset();
    sendOtp.mockReset();
    verifyOtp.mockReset();
    getBusinessApplication.mockReset();
    getBusinessApplication.mockResolvedValue(null);
    submitBusinessApplication.mockReset();
    submitBusinessApplication.mockResolvedValue({
      status: 'PENDING',
      businessType: 'SHOWROOM',
      officialRequested: false,
      makes: [],
      whatsapp: null,
      companyName: 'Test Salon MMC',
    });
  });

  it('a guest completes one modal: phone → code → success, and the application posts only after the code verifies', async () => {
    const user = userEvent.setup();
    sendOtp.mockResolvedValue({ data: { code: '123456' } });
    verifyOtp.mockResolvedValue({
      data: { userId: 7, email: '', firstName: '', lastName: '', phone: '+994505556677', role: 'BUYER', dealerId: null },
    });
    renderView();
    await screen.findByText(az['business.title']);

    await user.type(screen.getByLabelText(az['business.applicantName'], { exact: false }), 'Rəşad Məmmədov');
    await user.type(screen.getByLabelText(az['business.companyName'], { exact: false }), 'Test Salon MMC');
    await user.click(screen.getByRole('button', { name: az['business.submit'] }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(az['business.otp.phoneStep'])).toBeInTheDocument();
    expect(submitBusinessApplication).not.toHaveBeenCalled();

    await user.type(within(dialog).getByLabelText(az['auth.phone'], { exact: false }), '505556677');
    await user.click(within(dialog).getByRole('button', { name: az['auth.otp.send'] }));

    // Same modal — phone input gone, code input shown.
    expect(await within(dialog).findByText(az['business.otp.sent'])).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: az['auth.otp.confirm'] }));

    await waitFor(() => {
      expect(login).toHaveBeenCalled();
      expect(submitBusinessApplication).toHaveBeenCalledWith(
        expect.objectContaining({ applicantName: 'Rəşad Məmmədov', companyName: 'Test Salon MMC' }),
      );
    });
    // Success step + a single close button.
    expect(await within(dialog).findByText(az['business.otp.success'])).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: az['business.otp.close'] })).toBeInTheDocument();
  });

  it('keeps a failed send-OTP on the phone step, logs the real cause, and never posts', async () => {
    const user = userEvent.setup();
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const cause = new Error('SMS gateway down');
    sendOtp.mockRejectedValue(cause);
    renderView();
    await screen.findByText(az['business.title']);

    await user.type(screen.getByLabelText(az['business.applicantName'], { exact: false }), 'Aygün Hüseynli');
    await user.type(screen.getByLabelText(az['business.companyName'], { exact: false }), 'Prime Auto MMC');
    await user.click(screen.getByRole('button', { name: az['business.submit'] }));

    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(az['auth.phone'], { exact: false }), '505556677');
    await user.click(within(dialog).getByRole('button', { name: az['auth.otp.send'] }));

    // A meaningful message is shown, still on the phone step, POST never fired…
    expect(await within(dialog).findByText(az['auth.error.otp.send'])).toBeInTheDocument();
    expect(within(dialog).queryByText(az['business.otp.sent'])).not.toBeInTheDocument();
    expect(submitBusinessApplication).not.toHaveBeenCalled();
    // …and the real cause is not swallowed.
    expect(consoleError).toHaveBeenCalledWith(expect.stringContaining('sendOtp failed'), cause);
    consoleError.mockRestore();
  });
});
