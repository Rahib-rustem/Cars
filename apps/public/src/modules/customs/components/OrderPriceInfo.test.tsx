import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Car } from '@cars/types';
import az, { type TranslationDictionary } from '@cars/shared/i18n/translations/az';
import en from '@cars/shared/i18n/translations/en';
import ru from '@cars/shared/i18n/translations/ru';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { OrderPriceBreakdownBlock } from './OrderPriceInfo';

// I18nProvider reads the router (locale switching); not exercised here.
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => '/',
}));

type InfoCar = Parameters<typeof OrderPriceBreakdownBlock>[0]['car'];

// The source's Changan Oshan X5 Plus (2026-11-03): 28 200 ₼ total, 12 800 $ delivered.
const included: InfoCar = {
  availableByOrder: true,
  price: 28200,
  priceCurrency: 'AZN',
  customsIncluded: true,
  bakuDeliveryPrice: 12800,
  bakuDeliveryPriceCurrency: 'USD',
  customsOrigin: 'OTHER',
  customsDutyEstimate: 5902,
  customsDutyBreakdown: [{ code: '32', name: 'ƏDV', value: 5902 }],
  customsDutyCalculatedAt: '2026-11-03T10:00:00',
};

const notIncluded: InfoCar = { ...included, customsIncluded: false, price: 12800, priceCurrency: 'USD', bakuDeliveryPrice: null };

const nbsp = (s: string | null | undefined) => (s ?? '').replace(/ | /g, ' ');

function renderBlock(overrides: Partial<Car> = {}, base: InfoCar = included, dictionary: TranslationDictionary = az) {
  return render(
    <I18nProvider initialDictionary={dictionary}>
      <OrderPriceBreakdownBlock car={{ ...base, ...overrides }} />
    </I18nProvider>,
  );
}

describe('OrderPriceBreakdownBlock — "Qiymət nədən ibarətdir"', () => {
  it('customs included: delivered price with its AZN value, customs = total − delivered — no total row, no note', () => {
    renderBlock();
    const block = screen.getByTestId('order-price-breakdown');
    expect(within(block).getByText('Qiymət nədən ibarətdir')).toBeInTheDocument();
    expect(nbsp(screen.getByTestId('order-price-delivery').textContent)).toBe('12 800 $≈ 21 760 ₼');
    expect(nbsp(screen.getByTestId('order-price-customs').textContent)).toBe('≈ 6 440 ₼');
    expect(screen.queryByTestId('order-price-total')).toBeNull();
    expect(screen.queryByTestId('order-price-note')).toBeNull();
  });

  it('customs included without a delivered price: nothing at all', () => {
    const { container } = renderBlock({ bakuDeliveryPrice: null });
    expect(container).toBeEmptyDOMElement();
  });

  it('a delivered price in AZN is shown once, without a conversion line', () => {
    renderBlock({ bakuDeliveryPrice: 21760, bakuDeliveryPriceCurrency: 'AZN' });
    expect(nbsp(screen.getByTestId('order-price-delivery').textContent)).toBe('21 760 ₼');
  });

  it('customs NOT included: delivered price = the price and the estimated customs — the total is the headline, not a row', () => {
    renderBlock({}, notIncluded);
    expect(nbsp(screen.getByTestId('order-price-delivery').textContent)).toBe('12 800 $≈ 21 760 ₼');
    expect(screen.getByText('Gömrük xərcləri (təxmini)')).toBeInTheDocument();
    expect(nbsp(screen.getByTestId('order-price-customs').textContent)).toBe('≈ 5 902 ₼');
    expect(screen.queryByTestId('order-price-total')).toBeNull();
    expect(screen.queryByTestId('order-price-note')).toBeNull();
  });

  it('customs NOT included while the estimate is pending: says so, no total', () => {
    renderBlock({ customsDutyEstimate: null }, notIncluded);
    expect(screen.getByTestId('order-price-customs-pending')).toHaveTextContent('Gömrük xərcləri hesablanır…');
    expect(screen.queryByTestId('order-price-total')).toBeNull();
  });

  it('in-stock listing: nothing at all', () => {
    const { container } = renderBlock({ availableByOrder: false });
    expect(container).toBeEmptyDOMElement();
  });

  it.each([
    ['en', en, 'What the price is made of'],
    ['ru', ru, 'Из чего состоит цена'],
  ] as const)('reads in %s', (_l, dict, title) => {
    renderBlock({}, included, dict);
    expect(screen.getByText(title)).toBeInTheDocument();
  });
});
