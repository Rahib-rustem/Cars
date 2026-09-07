import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { BusinessApplicationView } from './BusinessApplicationView';

// Split from BusinessApplicationView.test.tsx — see the note there. These two exercise the
// authed happy path and the optional "Ətraflı məlumat" section (two FileUpload mounts).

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
    user: { firstName: '', lastName: '', phone: '+994501112233', role: 'BUYER' },
    isLoading: false,
    login: (...args: unknown[]) => login(...args),
    patchUser: (...args: unknown[]) => patchUser(...args),
  }),
}));

vi.mock('@/modules/auth/services/authApi', () => ({
  authApi: { me: vi.fn(), sendOtp: vi.fn(), verifyOtp: vi.fn() },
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

describe('BusinessApplicationView — submit paths', () => {
  beforeEach(() => {
    patchUser.mockReset();
    login.mockReset();
    getBusinessApplication.mockReset();
    getBusinessApplication.mockResolvedValue(null);
    submitBusinessApplication.mockReset();
    submitBusinessApplication.mockResolvedValue({
      status: 'PENDING', businessType: 'SHOWROOM', officialRequested: false, makes: [],
      whatsapp: null, companyName: 'Test Salon MMC',
    });
  });

  it('a logged-in user submits straight away — no OTP modal — with the full payload', async () => {
    const user = userEvent.setup();
    renderView();
    await screen.findByText(az['business.title']);

    await user.type(screen.getByLabelText(az['business.applicantName'], { exact: false }), 'Rəşad Məmmədov');
    await user.type(screen.getByLabelText(az['business.companyName'], { exact: false }), 'Test Salon MMC');
    await user.type(screen.getByLabelText(az['business.phone'], { exact: false }), '0559998877');
    await user.click(screen.getByRole('button', { name: az['business.submit'] }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => {
      expect(submitBusinessApplication).toHaveBeenCalledWith(
        expect.objectContaining({
          applicantName: 'Rəşad Məmmədov',
          companyName: 'Test Salon MMC',
          phone: '+994559998877',
          officialRequested: false,
          makes: [],
        }),
      );
    });
    expect(patchUser).toHaveBeenCalledWith({ firstName: 'Rəşad', lastName: 'Məmmədov' });
  });

  it('the optional "Ətraflı məlumat" section carries the salon profile into the payload when opened', async () => {
    const user = userEvent.setup();
    renderView();
    await screen.findByText(az['business.title']);

    await user.type(screen.getByLabelText(az['business.applicantName'], { exact: false }), 'Aygün Hüseynli');
    await user.type(screen.getByLabelText(az['business.companyName'], { exact: false }), 'Prime Auto MMC');
    await user.click(screen.getByRole('button', { name: new RegExp(az['business.section.details']) }));
    await user.type(screen.getByLabelText(az['dealer.about'], { exact: false }), 'Premium avtomobil salonu.');
    await user.click(screen.getByLabelText(az['dealer.finance'], { exact: false }));
    await user.click(screen.getByRole('button', { name: az['business.submit'] }));

    await waitFor(() => {
      expect(submitBusinessApplication).toHaveBeenCalledWith(
        expect.objectContaining({ notes: 'Premium avtomobil salonu.', offersFinancing: true, offersTradeIn: false }),
      );
    });
  });
});
