import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { BusinessApplicationView } from './BusinessApplicationView';

// The interactive specs live in sibling files, one concern each:
//   .validation.test.tsx  — required fields, Distributor→make
//   .submit.test.tsx      — authed submit, optional "Ətraflı məlumat" section
//   .guest.test.tsx       — guest → OTP wizard (portal-heavy Modal)
// This file keeps the static-render and locked-state checks.
// (The split originally worked around a render loop that exhausted a worker's
//  heap — fixed at source in BusinessApplicationView's bootstrap effect + the
//  memoised AuthContext value; the files can be recombined if ever convenient.)

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
}));

vi.mock('next/link', () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock('@/shared/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { firstName: '', lastName: '', phone: '+994501112233', role: 'BUYER' },
    isLoading: false,
    login: vi.fn(),
    patchUser: vi.fn(),
  }),
}));

vi.mock('@/modules/auth/services/authApi', () => ({
  authApi: { me: vi.fn(), sendOtp: vi.fn(), verifyOtp: vi.fn() },
}));

const getBusinessApplication = vi.fn();
vi.mock('../services/dashboardApi', () => ({
  dashboardApi: {
    getBusinessApplication: (...args: unknown[]) => getBusinessApplication(...args),
    submitBusinessApplication: vi.fn(),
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

describe('BusinessApplicationView', () => {
  beforeEach(() => {
    getBusinessApplication.mockReset();
    getBusinessApplication.mockResolvedValue(null);
  });

  it('renders a sectioned form: static Avtosalon type (no dropdown), '
    + 'no personal-mobile field, and the Distributor checkbox near the top', async () => {
    renderView();

    expect(await screen.findByText(az['business.title'])).toBeInTheDocument();
    expect(screen.getByText(az['business.section.applicant'])).toBeInTheDocument();
    expect(screen.getByText(az['business.section.business'])).toBeInTheDocument();
    expect(screen.getByText(az['business.type.showroom'])).toBeInTheDocument();
    expect(screen.queryByText(az['business.publish.guestHint'])).not.toBeInTheDocument();
    // The applicant's personal number is no longer a form field.
    expect(screen.queryByLabelText(az['business.mobile'], { exact: false })).not.toBeInTheDocument();
    expect(screen.getByLabelText(az['business.official.checkbox'], { exact: false })).toBeInTheDocument();
    // Optional profile is collapsed by default.
    expect(screen.queryByLabelText(az['dealer.about'], { exact: false })).not.toBeInTheDocument();
  });

  it('hides the tagline for official representatives and restores it when unchecked', async () => {
    renderView();
    const checkbox = await screen.findByLabelText(az['business.official.checkbox'], { exact: false });
    const tagline = screen.getByLabelText(az['business.tagline'], { exact: false });
    fireEvent.change(tagline, { target: { value: 'Avtomobil idxalı' } });
    fireEvent.click(checkbox);
    expect(screen.queryByLabelText(az['business.tagline'], { exact: false })).not.toBeInTheDocument();
    fireEvent.click(checkbox);
    expect(screen.getByLabelText(az['business.tagline'], { exact: false })).toHaveValue('Avtomobil idxalı');
  });

  it('a PENDING application locks the form and shows the status panel', async () => {
    getBusinessApplication.mockResolvedValue({
      status: 'PENDING', businessType: 'SHOWROOM', officialRequested: false, makes: [],
      companyName: 'Pending MMC', tagline: null, taxId: null, address: null, addresses: null,
      website: null, contactEmail: null, phone: null, city: null, workingHours: null, notes: null,
      logoUrl: null, coverPhotoUrls: null, whatsapp: null,
      offersFinancing: false, offersTradeIn: false, offersWarranty: false, offersTestDrive: false,
    });
    renderView();

    expect(await screen.findByText(az['business.status.pending.title'])).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: az['business.submit'] })).not.toBeInTheDocument();
  });
});
