import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Car } from '@cars/types';
import az, { type TranslationDictionary } from '@cars/shared/i18n/translations/az';
import en from '@cars/shared/i18n/translations/en';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { OrderIncludedNote, OrderPriceInfoButton } from './OrderPriceInfo';

// I18nProvider reads the router (locale switching); not exercised here.
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/',
}));

type InfoCar = Parameters<typeof OrderPriceInfoButton>[0]['car'];

const base: InfoCar = {
  availableByOrder: true,
  price: 45000,
  priceCurrency: 'AZN',
  customsIncluded: false,
  transportIncluded: false,
  customsOrigin: 'OTHER',
  customsDutyEstimate: 7478.8,
  customsDutyBreakdown: [
    { code: '20', name: 'İdxal gömrük rüsumu', value: 0 },
    { code: '32', name: 'ƏDV', value: 6233.4 },
    { code: '30', name: 'Aksiz', value: 600 },
  ],
  customsDutyCalculatedAt: '2026-10-17T10:00:00',
};

function renderBoth(overrides: Partial<Car> = {}, dictionary: TranslationDictionary = az) {
  return render(
    <I18nProvider initialDictionary={dictionary}>
      <OrderIncludedNote car={{ ...base, ...overrides }} />
      <OrderPriceInfoButton car={{ ...base, ...overrides }} />
    </I18nProvider>,
  );
}

const nb = (s: string | null | undefined) => (s ?? '').replace(/ /g, ' ');

function openPanel(dictionary: TranslationDictionary = az) {
  fireEvent.click(screen.getByRole('button', { name: dictionary['customs.price.info'] }));
  return screen.getByRole('dialog');
}

describe('OrderIncludedNote (line under the price)', () => {
  it.each([
    [true, true, 'customs.price.included.both'],
    [true, false, 'customs.price.included.customs'],
    [false, true, 'customs.price.included.transport'],
  ] as const)('customs=%s transport=%s → its phrase', (customs, transport, key) => {
    renderBoth({ customsIncluded: customs, transportIncluded: transport });
    expect(screen.getByTestId('order-included-note')).toHaveTextContent(az[key]);
  });

  it('nothing included: no line at all — only the info icon', () => {
    renderBoth();
    expect(screen.queryByTestId('order-included-note')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: az['customs.price.info'] })).toBeInTheDocument();
  });
});

describe('OrderPriceInfoButton (info icon panel)', () => {
  it('panel is closed until the icon is hovered or tapped', () => {
    renderBoth();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('nothing included: says so, shows the customs on top and the estimated total', () => {
    renderBoth();
    const panel = openPanel();
    expect(panel).toHaveTextContent(az['customs.price.notIncluded']);
    expect(panel).toHaveTextContent(az['customs.price.customsExtra']);
    expect(nb(screen.getByTestId('order-price-info-customs').textContent)).toBe('≈ 7 478,80 AZN');
    expect(nb(screen.getByTestId('order-price-info-total').textContent)).toBe('≈ 52 478,80 AZN');
  });

  it('customs included: the included amount, no total, and says shipping is not included', () => {
    renderBoth({ customsIncluded: true });
    const panel = openPanel();
    expect(panel).toHaveTextContent(az['customs.price.included.customs']);
    expect(panel).toHaveTextContent(az['customs.price.customsIncludedAmount']);
    expect(panel).toHaveTextContent(az['customs.price.transportNotIncluded']);
    expect(screen.queryByTestId('order-price-info-total')).not.toBeInTheDocument();
  });

  it('only shipping included: customs is shown as an extra with the total', () => {
    renderBoth({ transportIncluded: true });
    const panel = openPanel();
    expect(panel).toHaveTextContent(az['customs.price.included.transport']);
    expect(panel).toHaveTextContent(az['customs.price.customsExtra']);
    expect(screen.getByTestId('order-price-info-total')).toBeInTheDocument();
  });

  it('nested "how customs is calculated" hover holds the full government breakdown', () => {
    renderBoth();
    openPanel();
    const how = screen.getByRole('button', { name: az['customs.price.howCalculated'] });
    expect(how).toBeInTheDocument();
    const bubble = screen.getAllByRole('tooltip').find((el) => el.textContent?.includes('ƏDV'))!;
    expect(bubble).toHaveTextContent('Aksiz');
    expect(bubble).not.toHaveTextContent('İdxal gömrük rüsumu');
    expect(bubble).toHaveTextContent(az['customs.extra.origin.OTHER']);
    expect(bubble).toHaveTextContent(az['customs.estimate.disclaimer']);
  });

  it('free-trade origin is named in the breakdown', () => {
    renderBoth({ customsOrigin: 'FREE_TRADE' });
    openPanel();
    expect(screen.getByTestId('customs-origin-note')).toHaveTextContent(az['customs.extra.origin.FREE_TRADE']);
  });

  it('estimate not computed yet: says so, no figures, no breakdown', () => {
    renderBoth({ customsDutyEstimate: null, customsDutyBreakdown: null });
    const panel = openPanel();
    expect(panel).toHaveTextContent(az['customs.price.pending']);
    expect(screen.queryByTestId('order-price-info-customs')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: az['customs.price.howCalculated'] })).not.toBeInTheDocument();
  });

  it('renders nothing for an in-stock listing', () => {
    const { container } = renderBoth({ availableByOrder: false, customsIncluded: true });
    expect(container).toBeEmptyDOMElement();
  });

  it('translated for other locales', () => {
    renderBoth({}, en);
    expect(openPanel(en)).toHaveTextContent(en['customs.price.notIncluded']);
  });
});
