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

describe('ListingOrderCostsField', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(apiClient.post).mockReset();
  });
  afterEach(() => vi.useRealTimers());

  it('renders nothing and calls nothing for an in-stock listing', () => {
    renderField({ ...byOrder, availableByOrder: false });
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.queryByText(az['listing.orderCosts.title'])).not.toBeInTheDocument();
    expect(apiClient.post).not.toHaveBeenCalled();
  });

  it('two optional checkboxes, both unticked by default — nothing computed yet', () => {
    renderField(byOrder);
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByRole('checkbox', { name: az['listing.orderCosts.customs.label'] })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: az['listing.orderCosts.transport.label'] })).not.toBeChecked();
    expect(screen.queryByText(az['listing.orderCosts.origin.label'])).not.toBeInTheDocument();
    // Same anatomy on both cards: title as the name, one-line description as its description.
    expect(screen.getByRole('checkbox', { name: az['listing.orderCosts.customs.label'] })).toHaveAccessibleDescription(
      az['listing.orderCosts.customs.description'],
    );
    expect(screen.getByRole('checkbox', { name: az['listing.orderCosts.transport.label'] })).toHaveAccessibleDescription(
      az['listing.orderCosts.transport.description'],
    );
    expect(screen.queryByText(az['listing.orderCosts.transport.checkedNote'])).not.toBeInTheDocument();
    expect(apiClient.post).not.toHaveBeenCalled();
  });

  it('ticking either checkbox reports it', () => {
    const onChange = renderField(byOrder);
    fireEvent.click(screen.getByRole('checkbox', { name: az['listing.orderCosts.customs.label'] }));
    expect(onChange).toHaveBeenCalledWith({ customsIncluded: true });
    fireEvent.click(screen.getByRole('checkbox', { name: az['listing.orderCosts.transport.label'] }));
    expect(onChange).toHaveBeenCalledWith({ transportIncluded: true });
  });

  it('customs ticked: origin (other countries pre-selected) and the real included amount', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: ESTIMATE } as never);
    renderField({ ...byOrder, customsIncluded: true });
    expect(screen.getByRole('radio', { name: az['listing.orderCosts.origin.otherShort'] })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: az['listing.orderCosts.origin.freeTradeShort'] })).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByText(az['listing.customs.estimate.loading'])).toBeInTheDocument();
    await settle();
    expect(apiClient.post).toHaveBeenCalledWith('/customs/preview', expect.objectContaining({ engineSize: 2000, origin: 'OTHER' }));
    expect(screen.getByText(az['listing.orderCosts.customs.includedAmount'])).toBeInTheDocument();
    expect(nbsp(screen.getByTestId('order-cost-customs-amount').textContent)).toBe('≈ 7 478,80 AZN');
    const bubble = screen.getAllByRole('tooltip').find((el) => el.textContent?.includes('ƏDV'));
    expect(bubble).toBeDefined();
  });

  it('shipping ticked: explains what the buyer is told', () => {
    renderField({ ...byOrder, transportIncluded: true });
    expect(screen.getByTestId('order-cost-transport')).toHaveAttribute('data-active', 'true');
    expect(screen.getByText(az['listing.orderCosts.transport.checkedNote'])).toBeInTheDocument();
  });

  it('clicking anywhere on the card header toggles it', () => {
    const onChange = renderField(byOrder);
    fireEvent.click(screen.getByText(az['listing.orderCosts.transport.description']));
    expect(onChange).toHaveBeenCalledWith({ transportIncluded: true });
  });

  it('switching origin to free-trade recomputes for it', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: ESTIMATE } as never);
    const onChange = renderField({ ...byOrder, customsIncluded: true });
    fireEvent.click(screen.getByRole('radio', { name: az['listing.orderCosts.origin.freeTradeShort'] }));
    expect(onChange).toHaveBeenCalledWith({ customsOrigin: 'FREE_TRADE' });
  });

  it('tooltips are portalled out of the form section so they are never clipped', async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: ESTIMATE } as never);
    renderField({ ...byOrder, customsIncluded: true });
    await settle();
    const section = screen.getByRole('region', { name: az['listing.orderCosts.title'] });
    for (const bubble of screen.getAllByRole('tooltip')) expect(section.contains(bubble)).toBe(false);
  });

  it.each([
    [true, true, 'customs.price.included.both'],
    [true, false, 'customs.price.included.customs'],
    [false, true, 'customs.price.included.transport'],
  ] as const)('buyer preview: customs=%s transport=%s', (customsIncluded, transportIncluded, key) => {
    vi.mocked(apiClient.post).mockResolvedValue({ data: ESTIMATE } as never);
    renderField({ ...byOrder, customsIncluded, transportIncluded });
    expect(screen.getByTestId('order-costs-buyer-preview')).toHaveTextContent(az[key]);
  });

  it('buyer preview when nothing is ticked: only the info icon text', () => {
    renderField(byOrder);
    expect(screen.getByTestId('order-costs-buyer-preview')).toHaveTextContent(az['customs.price.notIncluded']);
  });

  it('says the government is unavailable rather than showing a made-up figure', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(apiClient.post).mockRejectedValue(new Error('503'));
    renderField({ ...byOrder, customsIncluded: true });
    await settle();
    expect(screen.getByText(az['listing.customs.estimate.unavailable'])).toBeInTheDocument();
    expect(screen.queryByTestId('order-cost-customs-amount')).not.toBeInTheDocument();
    expect(errorSpy).toHaveBeenCalledWith('[customs preview] request failed', expect.any(Error));
    errorSpy.mockRestore();
  });

  it('asks for the missing specs if a field was cleared', () => {
    renderField({ ...byOrder, customsIncluded: true, engineSize: '' });
    act(() => vi.advanceTimersByTime(1000));
    expect(screen.getByText(az['listing.customs.estimate.needsSpecs'])).toBeInTheDocument();
    expect(apiClient.post).not.toHaveBeenCalled();
  });

  it('shows the origin validation error', () => {
    renderField({ ...byOrder, customsIncluded: true, customsOrigin: '' }, ['customsOrigin']);
    expect(screen.getByText(az['listing.validation.customsOrigin'])).toBeInTheDocument();
  });
});
