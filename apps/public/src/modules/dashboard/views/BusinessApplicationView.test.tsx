import { render, screen, waitFor } from '@testing-library/react';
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

vi.mock('@/shared/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { firstName: '', lastName: '', email: '', role: 'BUYER' },
    login: vi.fn(),
    patchUser: vi.fn(),
  }),
}));

vi.mock('@/modules/auth/services/authApi', () => ({
  authApi: { me: vi.fn() },
}));

const getImporterApplication = vi.fn();
const submitBusinessApplication = vi.fn();

vi.mock('../services/dashboardApi', () => ({
  dashboardApi: {
    getImporterApplication: (...args: unknown[]) => getImporterApplication(...args),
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

describe('BusinessApplicationView', () => {
  beforeEach(() => {
    getImporterApplication.mockResolvedValue(null);
    submitBusinessApplication.mockReset();
    submitBusinessApplication.mockResolvedValue({
      status: 'PENDING',
      businessType: 'SHOWROOM',
      officialRequested: false,
      makes: [],
      documents: [],
      whatsapp: '+994501234567',
      companyName: 'Test Salon MMC',
    });
  });

  it('is a single salon form — no importer tab — and hides makes until official is ticked', async () => {
    render(
      <I18nProvider initialDictionary={az}>
        <BusinessApplicationView />
      </I18nProvider>,
    );

    expect(await screen.findByText(az['business.title'])).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: az['business.type.importer'] })).not.toBeInTheDocument();
    expect(screen.getByLabelText(az['business.activity.salon'])).toBeInTheDocument();
    expect(screen.getByLabelText(az['business.activity.noSalon'])).toBeInTheDocument();
    expect(screen.getByLabelText(az['business.official.checkbox'])).toBeInTheDocument();
    expect(screen.getByLabelText(/WhatsApp/)).toBeInTheDocument();
    expect(screen.queryByText(az['importer.documents'])).not.toBeInTheDocument();
    expect(screen.queryByText(az['business.official.makes'])).not.toBeInTheDocument();

    await userEvent.click(screen.getByLabelText(az['business.official.checkbox']));

    expect(await screen.findByText(az['business.official.makes'])).toBeInTheDocument();
  });

  it('submits a regular salon application without official makes', async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider initialDictionary={az}>
        <BusinessApplicationView />
      </I18nProvider>,
    );

    await screen.findByText(az['business.title']);
    await user.click(screen.getByLabelText(az['business.activity.salon']));
    await user.type(screen.getByLabelText(/Şirkət adı/), 'Test Salon MMC');
    await user.type(screen.getByLabelText(/VÖEN/), '1234567890');
    await user.type(screen.getByLabelText(/Şirkət haqqında/), 'Bakıda avtomobil satışı.');
    await user.type(screen.getByLabelText(/WhatsApp/), '0501234567');
    await user.type(screen.getByLabelText(/^Ad\*?$/), 'Rauf');
    await user.type(screen.getByLabelText(/^Soyad\*?$/), 'Test');
    await user.type(screen.getByLabelText(/^E-poçt\*?$/), 'rauf@example.com');
    await user.click(screen.getByRole('button', { name: az['importer.submit'] }));

    await waitFor(() => {
      expect(submitBusinessApplication).toHaveBeenCalledWith(
        expect.objectContaining({
          businessType: 'SHOWROOM',
          officialRequested: false,
          operatesSalon: true,
          makes: [],
          companyName: 'Test Salon MMC',
          whatsapp: '+994501234567',
        }),
      );
    });
  });

  it('blocks submit until required fields and a WhatsApp number are present', async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider initialDictionary={az}>
        <BusinessApplicationView />
      </I18nProvider>,
    );

    await screen.findByText(az['business.title']);
    await user.click(screen.getByRole('button', { name: az['importer.submit'] }));

    expect(await screen.findAllByText(az['common.fieldRequired'])).not.toHaveLength(0);
    expect(submitBusinessApplication).not.toHaveBeenCalled();
  });

  it('requires makes only after official dealer is ticked', async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider initialDictionary={az}>
        <BusinessApplicationView />
      </I18nProvider>,
    );

    await screen.findByText(az['business.title']);
    await user.click(screen.getByLabelText(az['business.official.checkbox']));
    await user.click(screen.getByLabelText(az['business.activity.salon']));
    await user.type(screen.getByLabelText(/Şirkət adı/), 'Nərgiz Motors MMC');
    await user.type(screen.getByLabelText(/VÖEN/), '1401234561');
    await user.type(screen.getByLabelText(/Şirkət haqqında/), 'Bakıda avtomobil satışı.');
    await user.type(screen.getByLabelText(/WhatsApp/), '0501234567');
    await user.type(screen.getByLabelText(/^Ad\*?$/), 'Rauf');
    await user.type(screen.getByLabelText(/^Soyad\*?$/), 'Əliyev');
    await user.type(screen.getByLabelText(/^E-poçt\*?$/), 'rauf@nargiz-motors.az');
    await user.click(screen.getByRole('button', { name: az['importer.submit'] }));

    expect(await screen.findByText(az['common.fieldRequired'])).toBeInTheDocument();
    expect(submitBusinessApplication).not.toHaveBeenCalled();
  });

  it('treats whitespace-only required fields as empty', async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider initialDictionary={az}>
        <BusinessApplicationView />
      </I18nProvider>,
    );

    await screen.findByText(az['business.title']);
    await user.click(screen.getByLabelText(az['business.activity.salon']));
    await user.type(screen.getByLabelText(/Şirkət adı/), '   ');
    await user.type(screen.getByLabelText(/VÖEN/), '   ');
    await user.type(screen.getByLabelText(/Şirkət haqqında/), '   ');
    await user.type(screen.getByLabelText(/WhatsApp/), '0501234567');
    await user.type(screen.getByLabelText(/^Ad\*?$/), '   ');
    await user.type(screen.getByLabelText(/^Soyad\*?$/), '   ');
    await user.type(screen.getByLabelText(/^E-poçt\*?$/), '   ');
    await user.click(screen.getByRole('button', { name: az['importer.submit'] }));

    expect(await screen.findAllByText(az['common.fieldRequired'])).not.toHaveLength(0);
    expect(submitBusinessApplication).not.toHaveBeenCalled();
  });

  it('blocks submit when the email is not a valid address', async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider initialDictionary={az}>
        <BusinessApplicationView />
      </I18nProvider>,
    );

    await screen.findByText(az['business.title']);
    await user.click(screen.getByLabelText(az['business.activity.salon']));
    await user.type(screen.getByLabelText(/Şirkət adı/), 'Nərgiz Motors MMC');
    await user.type(screen.getByLabelText(/VÖEN/), '1401234561');
    await user.type(screen.getByLabelText(/Şirkət haqqında/), 'Bakıda avtomobil satışı.');
    await user.type(screen.getByLabelText(/WhatsApp/), '0501234567');
    await user.type(screen.getByLabelText(/^Ad\*?$/), 'Rauf');
    await user.type(screen.getByLabelText(/^Soyad\*?$/), 'Əliyev');
    await user.type(screen.getByLabelText(/^E-poçt\*?$/), 'rauf-not-an-email');
    await user.click(screen.getByRole('button', { name: az['importer.submit'] }));

    expect(await screen.findByText(az['error.validation.email'])).toBeInTheDocument();
    expect(submitBusinessApplication).not.toHaveBeenCalled();
  });

  it('blocks submit when the WhatsApp number is not a valid mobile', async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider initialDictionary={az}>
        <BusinessApplicationView />
      </I18nProvider>,
    );

    await screen.findByText(az['business.title']);
    await user.click(screen.getByLabelText(az['business.activity.salon']));
    await user.type(screen.getByLabelText(/Şirkət adı/), 'Nərgiz Motors MMC');
    await user.type(screen.getByLabelText(/VÖEN/), '1401234561');
    await user.type(screen.getByLabelText(/Şirkət haqqında/), 'Bakıda avtomobil satışı.');
    await user.type(screen.getByLabelText(/WhatsApp/), '123');
    await user.type(screen.getByLabelText(/^Ad\*?$/), 'Rauf');
    await user.type(screen.getByLabelText(/^Soyad\*?$/), 'Əliyev');
    await user.type(screen.getByLabelText(/^E-poçt\*?$/), 'rauf@nargiz-motors.az');
    await user.click(screen.getByRole('button', { name: az['importer.submit'] }));

    expect(await screen.findByText(az['listing.validation.contactPhone'])).toBeInTheDocument();
    expect(submitBusinessApplication).not.toHaveBeenCalled();
  });

  it('submits officialRequested with selected makes when the official box is ticked', async () => {
    const user = userEvent.setup();
    submitBusinessApplication.mockResolvedValue({
      status: 'PENDING',
      businessType: 'SHOWROOM',
      officialRequested: true,
      makes: ['Changan'],
      documents: [],
      whatsapp: '+994501234567',
      companyName: 'Nərgiz Motors MMC',
    });

    render(
      <I18nProvider initialDictionary={az}>
        <BusinessApplicationView />
      </I18nProvider>,
    );

    await screen.findByText(az['business.title']);
    await user.click(screen.getByLabelText(az['business.activity.salon']));
    await user.click(screen.getByLabelText(az['business.official.checkbox']));
    await user.type(screen.getByLabelText(/Şirkət adı/), 'Nərgiz Motors MMC');
    await user.type(screen.getByLabelText(/VÖEN/), '1401234561');
    await user.type(screen.getByLabelText(/Şirkət haqqında/), 'Bakıda Çin markalarının rəsmi satışı.');
    await user.type(screen.getByLabelText(/WhatsApp/), '0501234567');
    await user.type(screen.getByLabelText(/^Ad\*?$/), 'Rauf');
    await user.type(screen.getByLabelText(/^Soyad\*?$/), 'Əliyev');
    await user.type(screen.getByLabelText(/^E-poçt\*?$/), 'rauf.aliyev@nargiz-motors.az');
    await user.type(screen.getByPlaceholderText(az['importer.makesSearchPlaceholder']), 'Changan');
    await user.click(await screen.findByRole('button', { name: /^Changan$/ }));
    await user.click(screen.getByRole('button', { name: az['importer.submit'] }));

    await waitFor(() => {
      expect(submitBusinessApplication).toHaveBeenCalledWith(
        expect.objectContaining({
          businessType: 'SHOWROOM',
          officialRequested: true,
          operatesSalon: true,
          makes: ['Changan'],
          companyName: 'Nərgiz Motors MMC',
          website: undefined,
          whatsapp: '+994501234567',
        }),
      );
    });
  });

  it('submits operatesSalon false without forcing by-order or official makes', async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider initialDictionary={az}>
        <BusinessApplicationView />
      </I18nProvider>,
    );

    await screen.findByText(az['business.title']);
    await user.click(screen.getByLabelText(az['business.activity.noSalon']));
    await user.type(screen.getByLabelText(/Şirkət adı/), 'Gətirən MMC');
    await user.type(screen.getByLabelText(/VÖEN/), '1234567890');
    await user.type(screen.getByLabelText(/Şirkət haqqında/), 'Avtomobil gətirib satırıq.');
    await user.type(screen.getByLabelText(/WhatsApp/), '0501234567');
    await user.type(screen.getByLabelText(/^Ad\*?$/), 'Rauf');
    await user.type(screen.getByLabelText(/^Soyad\*?$/), 'Test');
    await user.type(screen.getByLabelText(/^E-poçt\*?$/), 'rauf@example.com');
    await user.click(screen.getByRole('button', { name: az['importer.submit'] }));

    await waitFor(() => {
      expect(submitBusinessApplication).toHaveBeenCalledWith(
        expect.objectContaining({
          businessType: 'SHOWROOM',
          officialRequested: false,
          operatesSalon: false,
          makes: [],
          companyName: 'Gətirən MMC',
          whatsapp: '+994501234567',
        }),
      );
    });
  });
});
