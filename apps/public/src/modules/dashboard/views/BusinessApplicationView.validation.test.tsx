import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { BusinessApplicationView } from './BusinessApplicationView';

// Split from BusinessApplicationView.test.tsx: each spec mounts the full form (icons,
// InfoTooltips, chip picker), and running every mount in one jsdom worker outgrows its
// heap. Grouping ~2 heavy mounts per file keeps them green. Scaffold mirrors the sibling.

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

describe('BusinessApplicationView — validation', () => {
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

  it('blocks submit until the applicant name and company name are present', async () => {
    const user = userEvent.setup();
    renderView();
    await screen.findByText(az['business.title']);

    await user.click(screen.getByRole('button', { name: az['business.submit'] }));

    expect(await screen.findAllByText(az['common.fieldRequired'])).toHaveLength(2);
    expect(submitBusinessApplication).not.toHaveBeenCalled();
  });

  it('requires at least one make once "Distributor" is ticked', async () => {
    const user = userEvent.setup();
    renderView();
    await screen.findByText(az['business.title']);

    await user.type(screen.getByLabelText(az['business.applicantName'], { exact: false }), 'Rəşad Məmmədov');
    await user.type(screen.getByLabelText(az['business.companyName'], { exact: false }), 'Test Salon MMC');
    await user.click(screen.getByLabelText(az['business.official.checkbox'], { exact: false }));
    await user.click(screen.getByRole('button', { name: az['business.submit'] }));

    expect(await screen.findByText(az['common.fieldRequired'])).toBeInTheDocument();
    expect(submitBusinessApplication).not.toHaveBeenCalled();
  });
});
