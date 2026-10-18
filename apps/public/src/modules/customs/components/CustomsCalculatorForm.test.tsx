import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { CustomsCalculatorForm, toCustomsRequest } from './CustomsCalculatorForm';

vi.mock('@/shared/libs/api', () => ({
  apiClient: { get: vi.fn(), post: vi.fn() },
}));

import { apiClient } from '@/shared/libs/api';

// I18nProvider reads the router (locale switching); not exercised here.
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/',
}));


const base = { fuelType: 'GASOLINE' as const, engineLitres: '2.0', year: '2020', price: '20000', currency: 'USD' as const, origin: 'OTHER' as const };

describe('toCustomsRequest', () => {
  it('builds the cc/number request from what the visitor typed', () => {
    expect(toCustomsRequest(base, 2026)).toEqual({
      request: { fuelType: 'GASOLINE', engineSize: 2000, year: 2020, price: 20000, priceCurrency: 'USD', origin: 'OTHER' },
    });
    expect(toCustomsRequest({ ...base, engineLitres: '1,6', price: '18 500' }, 2026)).toEqual({
      request: { fuelType: 'GASOLINE', engineSize: 1600, year: 2020, price: 18500, priceCurrency: 'USD', origin: 'OTHER' },
    });
  });

  it('flags each bad field', () => {
    expect(toCustomsRequest({ ...base, fuelType: '' }, 2026)).toEqual({ errors: { fuelType: 'required' } });
    expect(toCustomsRequest({ ...base, year: '1800' }, 2026)).toEqual({ errors: { year: 'year' } });
    expect(toCustomsRequest({ ...base, year: '2030' }, 2026)).toEqual({ errors: { year: 'year' } });
    expect(toCustomsRequest({ ...base, price: '0' }, 2026)).toEqual({ errors: { price: 'positive' } });
    expect(toCustomsRequest({ ...base, engineLitres: '' }, 2026)).toEqual({ errors: { engineLitres: 'required' } });
    expect(toCustomsRequest({ ...base, engineLitres: '25' }, 2026)).toEqual({ errors: { engineLitres: 'engine' } });
    expect(toCustomsRequest({ ...base, origin: '' }, 2026)).toEqual({ errors: { origin: 'required' } });
  });

  it('does not require an engine size for an electric car', () => {
    expect(toCustomsRequest({ ...base, fuelType: 'ELECTRIC', engineLitres: '' }, 2026)).toEqual({
      request: { fuelType: 'ELECTRIC', engineSize: null, year: 2020, price: 20000, priceCurrency: 'USD', origin: 'OTHER' },
    });
  });
});

describe('CustomsCalculatorForm', () => {
  // Block body on purpose: a function returned from beforeEach is run by vitest as a
  // cleanup hook, and mockReset() returns the mock itself.
  beforeEach(() => {
    vi.mocked(apiClient.post).mockReset();
  });

  function renderForm() {
    return render(
      <I18nProvider initialDictionary={az}>
        <CustomsCalculatorForm />
      </I18nProvider>,
    );
  }

  async function fillAndSubmit(pickOrigin = true) {
    const user = userEvent.setup();
    await user.selectOptions(screen.getByLabelText(az['customs.form.fuelType']), 'DIESEL');
    await user.type(screen.getByLabelText(az['customs.form.engineSize']), '2.0');
    await user.type(screen.getByLabelText(az['customs.form.year']), '2020');
    await user.type(screen.getByLabelText(az['customs.form.price']), '20000');
    if (pickOrigin) await user.click(screen.getByRole('radio', { name: az['customs.form.origin.other'] }));
    await user.click(screen.getByRole('button', { name: az['customs.form.submit'] }));
  }

  it('shows an empty-state prompt before the first calculation', () => {
    renderForm();
    expect(screen.getByText(az['customs.result.empty'])).toBeInTheDocument();
  });

  it('validates before calling the API', async () => {
    renderForm();
    await userEvent.setup().click(screen.getByRole('button', { name: az['customs.form.submit'] }));
    expect(screen.getByText(az['listing.validation.fuelType'])).toBeInTheDocument();
    expect(apiClient.post).not.toHaveBeenCalled();
  });

  it('calls the public endpoint and renders total plus breakdown', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({
      data: {
        totalAzn: 7478.8,
        customsValueAzn: 34000,
        usdCourse: 1.7,
        lineItems: [{ code: '32', name: 'ƏDV', value: 6233.4 }],
        calculatedAt: '2026-10-17T10:00:00',
        approximateYear: true,
      },
    } as never);
    renderForm();

    await fillAndSubmit();

    expect(apiClient.post).toHaveBeenCalledWith(
      '/customs/calculate',
      { fuelType: 'DIESEL', engineSize: 2000, year: 2020, price: 20000, priceCurrency: 'USD', origin: 'OTHER' },
      { skipAuthRedirect: true },
    );
    await waitFor(() => expect(screen.getByText('ƏDV')).toBeInTheDocument());
    expect(screen.getByText(az['customs.breakdown.customsValue'])).toBeInTheDocument();
    expect(screen.getAllByText(/7 478,80 AZN/).length).toBeGreaterThan(0);
  });

  it('origin is required with no default, like the government form', async () => {
    renderForm();
    expect(screen.getByRole('radio', { name: az['customs.form.origin.other'] })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: az['customs.form.origin.freeTrade'] })).not.toBeChecked();

    await fillAndSubmit(false);

    expect(screen.getByText(az['customs.form.error.origin'])).toBeInTheDocument();
    expect(apiClient.post).not.toHaveBeenCalled();
  });

  it('sends the free-trade choice when picked', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({
      data: { totalAzn: 1, customsValueAzn: 1, usdCourse: 1.7, lineItems: [], calculatedAt: '2026-10-17T10:00:00', approximateYear: true },
    } as never);
    renderForm();
    await userEvent.setup().click(screen.getByRole('radio', { name: az['customs.form.origin.freeTrade'] }));

    await fillAndSubmit(false);

    expect(apiClient.post).toHaveBeenCalledWith(
      '/customs/calculate',
      expect.objectContaining({ origin: 'FREE_TRADE' }),
      { skipAuthRedirect: true },
    );
  });

  it.each([401, 403])('never asks the visitor to log in (backend answered %i)', async (status) => {
    vi.mocked(apiClient.post).mockRejectedValue(
      Object.assign(new Error('auth'), {
        isAxiosError: true,
        response: { status, data: { code: status === 401 ? 'auth.unauthorized' : 'auth.forbidden' } },
      }),
    );
    renderForm();

    await fillAndSubmit();

    await waitFor(() =>
      expect(screen.getByText(az['error.customs.calculator_unavailable'])).toBeInTheDocument(),
    );
    expect(screen.queryByText(az['error.auth.unauthorized'])).not.toBeInTheDocument();
    expect(screen.queryByText(az['error.auth.forbidden'])).not.toBeInTheDocument();
  });

  it('shows the translated reason when throttled', async () => {
    vi.mocked(apiClient.post).mockRejectedValue(
      Object.assign(new Error('Too Many Requests'), {
        isAxiosError: true,
        response: { status: 429, data: { code: 'customs.calculator_rate_limit' } },
      }),
    );
    renderForm();
    await fillAndSubmit();

    await waitFor(() =>
      expect(screen.getByText(az['error.customs.calculator_rate_limit'])).toBeInTheDocument(),
    );
  });
});
