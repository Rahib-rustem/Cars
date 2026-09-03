import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { BusinessApplicationView } from './BusinessApplicationView';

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
type MockUser = { firstName: string; lastName: string; phone: string; role: string } | null;
let mockAuth: { user: MockUser; isLoading: boolean } = {
  user: { firstName: '', lastName: '', phone: '+994501112233', role: 'BUYER' },
  isLoading: false,
};
vi.mock('@/shared/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: mockAuth.user,
    isLoading: mockAuth.isLoading,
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
    groupedMakes: vi.fn().mockResolvedValue({
      data: { popular: [{ id: 1, name: 'Changan', logoUrl: null }], other: [] },
    }),
  },
}));

function renderView() {
  return render(
    <I18nProvider initialDictionary={az}>
      <BusinessApplicationView />
    </I18nProvider>,
  );
}

describe('BusinessApplicationView', () => {
  beforeEach(() => {
    patchUser.mockReset();
    login.mockReset();
    sendOtp.mockReset();
    verifyOtp.mockReset();
    mockAuth = {
      user: { firstName: '', lastName: '', phone: '+994501112233', role: 'BUYER' },
      isLoading: false,
    };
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

  it('shows the short Avtosalon form — activity select, name, read-only mobile, company, no notes/identity fields', async () => {
    renderView();

    expect(await screen.findByText(az['business.title'])).toBeInTheDocument();
    expect(screen.getByLabelText(az['business.activity.label'], { exact: false })).toBeDisabled();
    expect(screen.getByLabelText(az['business.applicantName'], { exact: false })).toBeInTheDocument();
    expect(screen.getByLabelText(az['business.mobile'], { exact: false })).toHaveValue('050 111 22 33');
    expect(screen.getByLabelText(az['business.mobile'], { exact: false })).toHaveAttribute('readonly');
    expect(screen.getByLabelText(az['business.tagline'], { exact: false })).toBeInTheDocument();
    expect(screen.getByLabelText(az['business.official.checkbox'], { exact: false })).toBeInTheDocument();
    // removed fields
    expect(screen.queryByLabelText(/Şirkət haqqında/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(az['business.activity.salon'], { exact: false })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/E-poçt/)).not.toBeInTheDocument();
    expect(screen.queryByText(az['business.official.makes'])).not.toBeInTheDocument();
  });

  it('blocks submit until the applicant name and company name are present', async () => {
    const user = userEvent.setup();
    renderView();

    await screen.findByText(az['business.title']);
    await user.click(screen.getByRole('button', { name: az['business.submit'] }));

    expect(await screen.findAllByText(az['common.fieldRequired'])).toHaveLength(2);
    expect(submitBusinessApplication).not.toHaveBeenCalled();
  });

  it('treats whitespace-only required fields as empty', async () => {
    const user = userEvent.setup();
    renderView();

    await screen.findByText(az['business.title']);
    await user.type(screen.getByLabelText(az['business.applicantName'], { exact: false }), '   ');
    await user.type(screen.getByLabelText(az['business.companyName'], { exact: false }), '   ');
    await user.click(screen.getByRole('button', { name: az['business.submit'] }));

    expect(await screen.findAllByText(az['common.fieldRequired'])).toHaveLength(2);
    expect(submitBusinessApplication).not.toHaveBeenCalled();
  });

  it('blocks submit when a filled WhatsApp number is not a valid mobile', async () => {
    const user = userEvent.setup();
    renderView();

    await screen.findByText(az['business.title']);
    await user.type(screen.getByLabelText(az['business.applicantName'], { exact: false }), 'Rauf Əliyev');
    await user.type(screen.getByLabelText(az['business.companyName'], { exact: false }), 'Nərgiz Motors MMC');
    await user.type(screen.getByLabelText(az['business.whatsapp'], { exact: false }), '123');
    await user.click(screen.getByRole('button', { name: az['business.submit'] }));

    expect(await screen.findByText(az['listing.validation.contactPhone'])).toBeInTheDocument();
    expect(submitBusinessApplication).not.toHaveBeenCalled();
  });

  it('submits a Diler application (no official box) with only the essentials + writes the name to the account', async () => {
    const user = userEvent.setup();
    renderView();

    await screen.findByText(az['business.title']);
    await user.type(screen.getByLabelText(az['business.applicantName'], { exact: false }), 'Rəşad Məmmədov');
    await user.type(screen.getByLabelText(az['business.companyName'], { exact: false }), 'Test Salon MMC');
    await user.type(screen.getByLabelText(az['business.tagline'], { exact: false }), 'Avtomobillərin xaricdən gətirilməsi');
    await user.click(screen.getByRole('button', { name: az['business.submit'] }));

    await waitFor(() => {
      expect(submitBusinessApplication).toHaveBeenCalledWith({
        applicantName: 'Rəşad Məmmədov',
        companyName: 'Test Salon MMC',
        tagline: 'Avtomobillərin xaricdən gətirilməsi',
        taxId: undefined,
        address: undefined,
        officialRequested: false,
        makes: [],
        whatsapp: undefined,
      });
    });
    expect(patchUser).toHaveBeenCalledWith({ firstName: 'Rəşad', lastName: 'Məmmədov' });
  });

  it('ticking "Rəsmi nümayəndəyik" (Distributor) reveals the brand picker and sets officialRequested', async () => {
    const user = userEvent.setup();
    submitBusinessApplication.mockResolvedValue({
      status: 'PENDING', businessType: 'SHOWROOM', officialRequested: true,
      makes: [], whatsapp: null, companyName: 'Nərgiz Motors MMC',
    });
    renderView();

    await screen.findByText(az['business.title']);
    await user.type(screen.getByLabelText(az['business.applicantName'], { exact: false }), 'Rauf Əliyev');
    await user.type(screen.getByLabelText(az['business.companyName'], { exact: false }), 'Nərgiz Motors MMC');

    expect(screen.queryByText(az['business.official.makes'])).not.toBeInTheDocument();
    await user.click(screen.getByLabelText(az['business.official.checkbox'], { exact: false }));
    expect(await screen.findByText(az['business.official.makes'])).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: az['business.submit'] }));
    await waitFor(() => {
      expect(submitBusinessApplication).toHaveBeenCalledWith(
        expect.objectContaining({ officialRequested: true, makes: [] }),
      );
    });
  });

  it('unticking the official box hides the picker and clears makes', async () => {
    const user = userEvent.setup();
    renderView();

    await screen.findByText(az['business.title']);
    await user.type(screen.getByLabelText(az['business.applicantName'], { exact: false }), 'Rauf Əliyev');
    await user.type(screen.getByLabelText(az['business.companyName'], { exact: false }), 'Nərgiz Motors MMC');
    await user.click(screen.getByLabelText(az['business.official.checkbox'], { exact: false }));
    await screen.findByText(az['business.official.makes']);
    await user.click(screen.getByLabelText(az['business.official.checkbox'], { exact: false }));
    expect(screen.queryByText(az['business.official.makes'])).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: az['business.submit'] }));
    await waitFor(() => {
      expect(submitBusinessApplication).toHaveBeenCalledWith(
        expect.objectContaining({ officialRequested: false, makes: [] }),
      );
    });
  });

  it('a PENDING application locks the form and shows the status panel', async () => {
    getBusinessApplication.mockResolvedValue({
      status: 'PENDING', businessType: 'SHOWROOM', officialRequested: false,
      makes: [], companyName: 'Pending MMC', tagline: null, taxId: null, address: null, whatsapp: null,
    });
    renderView();

    expect(await screen.findByText(az['business.status.pending.title'])).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: az['business.submit'] })).not.toBeInTheDocument();
  });

  it('a REJECTED application shows the review note and keeps the form open', async () => {
    getBusinessApplication.mockResolvedValue({
      status: 'REJECTED', businessType: 'SHOWROOM', officialRequested: false, makes: [],
      companyName: 'Rejected MMC', tagline: null, taxId: null, address: null, whatsapp: null,
      reviewNote: 'VÖEN uyğun deyil',
    });
    renderView();

    expect(await screen.findByText('VÖEN uyğun deyil')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: az['business.submit'] })).toBeInTheDocument();
  });

  describe('guest (no account yet)', () => {
    beforeEach(() => {
      mockAuth = { user: null, isLoading: false };
    });

    it('opens the form directly — no login redirect — with a guest hint and no account fetch', async () => {
      renderView();

      expect(await screen.findByText(az['business.title'])).toBeInTheDocument();
      expect(screen.getByText(az['business.publish.guestHint'])).toBeInTheDocument();
      expect(screen.getByRole('button', { name: az['business.submit'] })).toBeInTheDocument();
      // A guest has no /dealers/me record — the 403-prone fetch must be skipped.
      expect(getBusinessApplication).not.toHaveBeenCalled();
    });

    it('submit opens the OTP gate instead of posting; the application posts only after OTP verifies', async () => {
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

      // Gate is up, nothing posted yet.
      const dialog = await screen.findByRole('dialog');
      expect(within(dialog).getByText(az['business.otp.title'])).toBeInTheDocument();
      expect(submitBusinessApplication).not.toHaveBeenCalled();

      await user.type(within(dialog).getByLabelText(az['auth.phone'], { exact: false }), '505556677');
      await user.click(within(dialog).getByRole('button', { name: az['auth.otp.send'] }));
      await user.click(await within(dialog).findByRole('button', { name: az['auth.otp.confirm'] }));

      await waitFor(() => {
        expect(login).toHaveBeenCalled();
        expect(submitBusinessApplication).toHaveBeenCalledWith(
          expect.objectContaining({ applicantName: 'Rəşad Məmmədov', companyName: 'Test Salon MMC' }),
        );
      });
    });
  });
});
