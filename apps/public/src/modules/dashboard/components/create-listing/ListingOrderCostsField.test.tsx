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

describe('ListingOrderCostsField — by-order price, as on the source (2026-11-03)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(apiClient.post).mockReset();
  });
  afterEach(() => vi.useRealTimers());

  const customsBox = () => screen.getByRole('checkbox', { name: az['listing.orderPrice.customsIncluded'] });

  it('renders nothing and calls nothing for an in-stock listing', () => {
    renderField({ ...byOrder, availableByOrder: false });
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.queryByText(az['listing.orderPrice.title'])).not.toBeInTheDocument();
    expect(apiClient.post).not.toHaveBeenCalled();
  });

  it('one checkbox, ticked by default (a new form) — the price is the total; no shipping checkbox', () => {
    renderField(byOrder);
    act(() => vi.advanceTimersByTime(1000));
    expect(customsBox()).toBeChecked();
    expect(customsBox()).toHaveAccessibleDescription(az['listing.orderPrice.includedHint']);
    expect(screen.queryByRole('checkbox', { name: /karqo|Nəqliyyat/ })).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: az['listing.orderPrice.delivery.label'] })).toBeInTheDocument();
    expect(screen.getByText(az['listing.orderPrice.delivery.hint'])).toBeInTheDocument();
    // Customs is in the price — no government estimate is asked for.
    expect(apiClient.post).not.toHaveBeenCalled();
  });

  it('customs included + delivered price: shows customs = price − delivered, live', () => {
    renderField({ ...byOrder, price: '28200', priceCurrency: 'AZN', bakuDeliveryPrice: '12800', bakuDeliveryPriceCurrency: 'USD' });
    expect(nbsp(screen.getByTestId('order-cost-customs-from-delivery').textContent)).toContain('≈ 6 440 ₼');
  });

  it('typing the delivered price and its currency reports them', () => {
    const onChange = renderField(byOrder);
    fireEvent.change(screen.getByRole('textbox', { name: az['listing.orderPrice.delivery.label'] }), { target: { value: '12800' } });
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ bakuDeliveryPrice: expect.stringMatching(/^12\s?800$|^12800$/) }));
  });

  it('a delivered price above the price shows the error and no customs figure', () => {
    renderField(
      { ...byOrder, price: '30000', priceCurrency: 'AZN', bakuDeliveryPrice: '20000', bakuDeliveryPriceCurrency: 'USD' },
      ['bakuDelivery'],
    );
    expect(screen.getByText(az['listing.orderPrice.deliveryAbovePrice'])).toBeInTheDocument();
    expect(screen.queryByTestId('order-cost-customs-from-delivery')).not.toBeInTheDocument();
  });

  it('unticking reports it', () => {
    const onChange = renderField(byOrder);
    fireEvent.click(customsBox());
    expect(onChange).toHaveBeenCalledWith({ customsIncluded: false });
  });

  it('customs NOT included: the price is the delivered price — origin, the estimate and the estimated total', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: ESTIMATE } as never);
    renderField({ ...byOrder, customsIncluded: false });
    expect(customsBox()).not.toBeChecked();
    expect(customsBox()).toHaveAccessibleDescription(az['listing.orderPrice.notIncludedHint']);
    expect(screen.queryByRole('textbox', { name: az['listing.orderPrice.delivery.label'] })).not.toBeInTheDocument();
    expect(screen.getByRole('radio', { name: az['listing.orderCosts.origin.otherShort'] })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByText(az['listing.customs.estimate.loading'])).toBeInTheDocument();
    await settle();
    expect(apiClient.post).toHaveBeenCalledWith('/customs/preview', expect.objectContaining({ engineSize: 2000, origin: 'OTHER' }));
    expect(nbsp(screen.getByTestId('order-cost-customs-amount').textContent)).toBe('≈ 7 478,80 AZN');
    // 20 000 $ ≈ 34 000 ₼ + 7 478,80 ₼
    expect(nbsp(screen.getByTestId('order-cost-total').textContent)).toBe('≈ 41 478,80 AZN');
  });

  it('switching origin reports it', () => {
    const onChange = renderField({ ...byOrder, customsIncluded: false });
    fireEvent.click(screen.getByRole('radio', { name: az['listing.orderCosts.origin.freeTradeShort'] }));
    expect(onChange).toHaveBeenCalledWith({ customsOrigin: 'FREE_TRADE' });
  });

  it('tooltips are portalled out of the form section so they are never clipped', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: ESTIMATE } as never);
    renderField({ ...byOrder, customsIncluded: false });
    await settle();
    const section = screen.getByRole('region', { name: az['listing.orderPrice.title'] });
    for (const bubble of screen.getAllByRole('tooltip')) expect(section.contains(bubble)).toBe(false);
  });

  it('says the government is unavailable rather than showing a made-up figure', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(apiClient.post).mockRejectedValue(new Error('503'));
    renderField({ ...byOrder, customsIncluded: false });
    await settle();
    expect(screen.getByText(az['listing.customs.estimate.unavailable'])).toBeInTheDocument();
    expect(screen.queryByTestId('order-cost-customs-amount')).not.toBeInTheDocument();
    expect(errorSpy).toHaveBeenCalledWith('[customs preview] request failed', expect.any(Error));
    errorSpy.mockRestore();
  });

  it('asks for the missing specs if a field was cleared', () => {
    renderField({ ...byOrder, customsIncluded: false, engineSize: '' });
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByText(az['listing.customs.estimate.needsSpecs'])).toBeInTheDocument();
    expect(apiClient.post).not.toHaveBeenCalled();
  });

  it('shows the origin validation error', () => {
    renderField({ ...byOrder, customsIncluded: false, customsOrigin: '' }, ['customsOrigin']);
    expect(screen.getByText(az['listing.validation.customsOrigin'])).toBeInTheDocument();
  });
});
