import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Car } from '@cars/types';
import az, { type TranslationDictionary } from '@cars/shared/i18n/translations/az';
import en from '@cars/shared/i18n/translations/en';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { OrderExtraCostsPanel } from './OrderExtraCostsPanel';

// I18nProvider reads the router (locale switching); not exercised here.
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/',
}));

type PanelCar = Parameters<typeof OrderExtraCostsPanel>[0]['car'];

const base: PanelCar = {
  availableByOrder: true,
  price: 45000,
  priceCurrency: 'AZN',
  customsShown: true,
  customsOrigin: 'OTHER',
  customsDutyEstimate: 7478.8,
  customsDutyBreakdown: [
    { code: '20', name: 'İdxal gömrük rüsumu', value: 0 },
    { code: '32', name: 'ƏDV', value: 6233.4 },
    { code: '30', name: 'Aksiz', value: 600 },
  ],
  customsDutyCalculatedAt: '2026-10-17T10:00:00',
  transportIncluded: false,
};

function renderPanel(overrides: Partial<Car> = {}, dictionary: TranslationDictionary = az) {
  return render(
    <I18nProvider initialDictionary={dictionary}>
      <OrderExtraCostsPanel car={{ ...base, ...overrides }} />
    </I18nProvider>,
  );
}

const text = (id: string) => (screen.getByTestId(id).textContent ?? '').replace(/ /g, ' ');

describe('OrderExtraCostsPanel', () => {
  it('lists customs on top of the price and the "with customs" total', () => {
    renderPanel();
    expect(text('order-costs-customs')).toBe('≈ 7 478,80 AZN');
    expect(screen.getByText(az['customs.extra.total.customs'])).toBeInTheDocument();
    expect(text('order-costs-total')).toBe('≈ 52 478,80 AZN');
  });

  it('says shipping is NOT included when the dealer left that switch off', () => {
    renderPanel();
    expect(screen.getByTestId('order-costs')).toHaveAttribute('data-transport-included', 'false');
    expect(text('order-costs-transport')).toBe(az['customs.extra.transportNotIncluded']);
  });

  it('says shipping IS included when the dealer switched it on — no amount, no change to the total', () => {
    renderPanel({ transportIncluded: true });
    expect(text('order-costs-transport')).toBe(az['customs.extra.transportIncluded']);
    expect(screen.getByTestId('order-costs-transport').className).toContain('emerald');
    expect(text('order-costs-total')).toBe('≈ 52 478,80 AZN');
  });

  it('foreign price: converted to AZN before customs is added', () => {
    renderPanel({ price: 20000, priceCurrency: 'USD' });
    expect(text('order-costs-total')).toBe('≈ 41 478,80 AZN');
  });

  it('customs not computed yet: says so, holds back the total, no (i)', () => {
    renderPanel({ customsDutyEstimate: null, customsDutyBreakdown: null });
    expect(text('order-costs-customs')).toBe(az['customs.extra.pending']);
    expect(screen.queryByTestId('order-costs-total')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: az['customs.breakdown.show'] })).not.toBeInTheDocument();
  });

  it('puts the government breakdown behind the (i), hiding zero lines, portalled to <body>', () => {
    const { container } = renderPanel();
    const bubble = screen.getByRole('tooltip');
    expect(bubble).toHaveTextContent('ƏDV');
    expect(bubble).toHaveTextContent('Aksiz');
    expect(bubble).not.toHaveTextContent('İdxal gömrük rüsumu');
    expect(bubble).toHaveTextContent(az['customs.estimate.disclaimer']);
    expect(container.contains(bubble)).toBe(false);
  });

  it('says which origin the estimate was computed for (legacy null = other countries)', () => {
    const { unmount } = renderPanel({ customsOrigin: 'FREE_TRADE' });
    expect(screen.getByTestId('customs-origin-note')).toHaveTextContent(az['customs.extra.origin.FREE_TRADE']);
    unmount();
    renderPanel({ customsOrigin: null });
    expect(screen.getByTestId('customs-origin-note')).toHaveTextContent(az['customs.extra.origin.OTHER']);
  });

  it('dealer left the costs switch off: nothing is rendered', () => {
    const { container } = renderPanel({ customsShown: false, transportIncluded: true });
    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing for an in-stock listing', () => {
    const { container } = renderPanel({ availableByOrder: false });
    expect(container).toBeEmptyDOMElement();
  });

  it('translates labels and breakdown lines for other locales', () => {
    renderPanel({}, en);
    expect(screen.getByText(en['customs.extra.title'])).toBeInTheDocument();
    expect(screen.getByRole('tooltip')).toHaveTextContent('VAT');
  });
});
