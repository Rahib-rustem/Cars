import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { EMPTY_FORM, type ListingFormState } from './listingFormSchema';
import { ListingOrderCostsField } from './ListingOrderCostsField';

vi.mock('@/shared/libs/api', () => ({
  apiClient: { get: vi.fn(), post: vi.fn() },
}));

import { apiClient } from '@/shared/libs/api';

// I18nProvider reads the router (locale switching); not exercised here.
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/',
}));

const byOrder: ListingFormState = {
  ...EMPTY_FORM,
  availableByOrder: true,
  fuelType: 'GASOLINE',
  engineSize: '2.0',
  year: '2020',
  price: '20000',
  priceCurrency: 'USD',
};

/** Switch on, origin picked — the state in which a real estimate is fetched. */
const ready: ListingFormState = { ...byOrder, costsEnabled: true, customsOrigin: 'OTHER' };

const ESTIMATE = {
  totalAzn: 7478.8,
  customsValueAzn: 34000,
  usdCourse: 1.7,
  lineItems: [
    { code: '32', name: 'ƏDV', value: 6233.4 },
    { code: '30', name: 'Aksiz', value: 600 },
  ],
  calculatedAt: '2026-10-17T10:00:00',
  approximateYear: true,
};

const nbsp = (s: string | null | undefined) => (s ?? '').replace(/ /g, ' ');

function renderField(form: ListingFormState, errors: string[] = [], onChange = vi.fn()) {
  render(
    <I18nProvider initialDictionary={az}>
      <ListingOrderCostsField form={form} errors={errors} onChange={onChange} />
    </I18nProvider>,
  );
  return onChange;
}

async function settle() {
  await act(async () => {
    vi.advanceTimersByTime(450);
  });
}

describe('ListingOrderCostsField', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(apiClient.post).mockReset();
  });
  afterEach(() => vi.useRealTimers());

  it('renders nothing and calls nothing for an in-stock listing', () => {
    renderField({ ...ready, availableByOrder: false });
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.queryByText(az['listing.orderCosts.question'])).not.toBeInTheDocument();
    expect(apiClient.post).not.toHaveBeenCalled();
  });

  it('ticking Sifarişlə shows only the question switch — off by default, no process yet', () => {
    const onChange = renderField(byOrder);
    act(() => vi.advanceTimersByTime(1000));
    const question = screen.getByRole('switch', { name: az['listing.orderCosts.question'] });
    expect(question).not.toBeChecked();
    expect(screen.getByTestId('order-costs-off')).toHaveTextContent(az['listing.orderCosts.offNote']);
    expect(screen.queryByText(az['listing.orderCosts.origin.label'])).not.toBeInTheDocument();
    expect(screen.queryByTestId('order-cost-customs')).not.toBeInTheDocument();
    expect(apiClient.post).not.toHaveBeenCalled();

    fireEvent.click(question);
    expect(onChange).toHaveBeenCalledWith({ costsEnabled: true });
  });

  it('switch on: "other countries" is pre-selected and the estimate is fetched right away', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: ESTIMATE } as never);
    renderField({ ...byOrder, costsEnabled: true });
    expect(screen.getByRole('radio', { name: az['customs.form.origin.other'] })).toBeChecked();
    expect(screen.getByRole('radio', { name: az['customs.form.origin.freeTrade'] })).not.toBeChecked();
    await settle();
    expect(apiClient.post).toHaveBeenCalledWith('/customs/preview', expect.objectContaining({ origin: 'OTHER' }));
  });

  it('a cleared origin (defensive) asks for it instead of guessing', () => {
    renderField({ ...byOrder, costsEnabled: true, customsOrigin: '' });
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByText(az['listing.orderCosts.origin.needed'])).toBeInTheDocument();
    expect(apiClient.post).not.toHaveBeenCalled();
  });

  it('picking an origin reports it', () => {
    const onChange = renderField({ ...byOrder, costsEnabled: true });
    fireEvent.click(screen.getByRole('radio', { name: az['customs.form.origin.freeTrade'] }));
    expect(onChange).toHaveBeenCalledWith({ customsOrigin: 'FREE_TRADE' });
  });

  it('shows the missing-origin validation error', () => {
    renderField({ ...byOrder, costsEnabled: true }, ['customsOrigin']);
    expect(screen.getByText(az['listing.validation.customsOrigin'])).toBeInTheDocument();
  });

  it('with an origin: customs computed automatically for that origin, with the full breakdown', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: ESTIMATE } as never);
    renderField({ ...ready, customsOrigin: 'FREE_TRADE' });
    expect(screen.getByText(az['listing.customs.estimate.loading'])).toBeInTheDocument();
    await settle();

    expect(apiClient.post).toHaveBeenCalledWith(
      '/customs/preview',
      expect.objectContaining({ engineSize: 2000, origin: 'FREE_TRADE' }),
    );
    expect(nbsp(screen.getByTestId('order-cost-customs-amount').textContent)).toBe('≈ 7 478,80 AZN');
    const bubble = screen.getAllByRole('tooltip').find((el) => el.textContent?.includes('ƏDV'));
    expect(bubble).toBeDefined();
    expect(bubble).toHaveTextContent('Aksiz');
  });

  it('customs has no switch of its own — only the question and shipping are switches', () => {
    renderField(ready);
    expect(screen.queryByRole('switch', { name: az['listing.orderCosts.customs.label'] })).not.toBeInTheDocument();
    expect(screen.getAllByRole('switch')).toHaveLength(2);
  });

  it('breakdown bubble is portalled out of the form section so it is never clipped', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: ESTIMATE } as never);
    renderField(ready);
    await settle();
    const section = screen.getByRole('region', { name: az['listing.orderCosts.question'] });
    for (const bubble of screen.getAllByRole('tooltip')) {
      expect(section.contains(bubble)).toBe(false);
    }
  });

  it('shipping is a plain "included in the price" switch — no amount input', () => {
    const onChange = renderField(ready);
    const shipping = screen.getByRole('switch', { name: az['listing.orderCosts.transport.label'] });
    expect(shipping).not.toBeChecked();
    expect(screen.getByText(az['listing.orderCosts.transport.offSub'])).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    fireEvent.click(shipping);
    expect(onChange).toHaveBeenCalledWith({ transportIncluded: true });
  });

  it('shipping switched on: explains what the buyer will see', () => {
    renderField({ ...ready, transportIncluded: true });
    expect(screen.getByRole('switch', { name: az['listing.orderCosts.transport.label'] })).toBeChecked();
    expect(screen.getByText(az['listing.orderCosts.transport.onSub'])).toBeInTheDocument();
    expect(screen.getByTestId('order-costs-summary')).toHaveTextContent(az['customs.extra.transportIncluded']);
  });

  it('summary is price + customs in AZN — what the buyer will read', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: ESTIMATE } as never);
    renderField(ready);
    await settle();
    // 20 000 USD → 34 000 AZN + 7 478,80 customs
    expect(nbsp(screen.getByTestId('order-costs-summary-total').textContent)).toBe('≈ 41 478,80 AZN');
    expect(screen.getByTestId('order-costs-summary')).toHaveTextContent('Qiymət + Gömrük rüsumu');
    expect(screen.getByTestId('order-costs-summary')).toHaveTextContent(az['customs.extra.transportNotIncluded']);
  });

  it('no total until the customs figure is known', () => {
    renderField(ready);
    expect(screen.getByTestId('order-costs-summary-total')).toHaveTextContent('—');
  });

  it('says the government is unavailable rather than showing a made-up figure', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(apiClient.post).mockRejectedValue(new Error('503'));
    renderField(ready);
    await settle();
    expect(screen.getByText(az['listing.customs.estimate.unavailable'])).toBeInTheDocument();
    expect(screen.queryByTestId('order-cost-customs-amount')).not.toBeInTheDocument();
    expect(errorSpy).toHaveBeenCalledWith('[customs preview] request failed', expect.any(Error));
    errorSpy.mockRestore();
  });

  it('asks for the missing specs if a field is cleared after ticking Sifarişlə', () => {
    renderField({ ...ready, engineSize: '' });
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByText(az['listing.customs.estimate.needsSpecs'])).toBeInTheDocument();
    expect(apiClient.post).not.toHaveBeenCalled();
  });
});
