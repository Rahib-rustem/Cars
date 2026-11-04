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
  it('customs included: delivered price with its AZN value, customs = total − delivered, the included note', () => {
    renderBlock();
    const block = screen.getByTestId('order-price-breakdown');
    expect(within(block).getByText('Qiymət nədən ibarətdir')).toBeInTheDocument();
    expect(nbsp(screen.getByTestId('order-price-delivery').textContent)).toBe('12 800 $≈ 21 760 ₼');
    expect(nbsp(screen.getByTestId('order-price-customs').textContent)).toBe('≈ 6 440 ₼');
    expect(screen.queryByTestId('order-price-total')).toBeNull();
    expect(screen.getByTestId('order-price-note')).toHaveTextContent('Qiymətə gömrük rüsumları və çatdırılma xərcləri daxildir.');
  });

  it('customs included without a delivered price: no block, only the note', () => {
    renderBlock({ bakuDeliveryPrice: null });
    expect(screen.queryByTestId('order-price-breakdown')).toBeNull();
    expect(screen.getByTestId('order-price-note')).toHaveTextContent('Qiymətə gömrük rüsumları və çatdırılma xərcləri daxildir.');
  });

  it('a delivered price in AZN is shown once, without a conversion line', () => {
    renderBlock({ bakuDeliveryPrice: 21760, bakuDeliveryPriceCurrency: 'AZN' });
    expect(nbsp(screen.getByTestId('order-price-delivery').textContent)).toBe('21 760 ₼');
  });

  it('customs NOT included: delivered price = the price, estimated customs and estimated total', () => {
    renderBlock({}, notIncluded);
    expect(nbsp(screen.getByTestId('order-price-delivery').textContent)).toBe('12 800 $≈ 21 760 ₼');
    expect(screen.getByText('Gömrük xərcləri (təxmini)')).toBeInTheDocument();
    expect(nbsp(screen.getByTestId('order-price-customs').textContent)).toBe('≈ 5 902 ₼');
    expect(nbsp(screen.getByTestId('order-price-total').textContent)).toBe('≈ 27 662 ₼');
    expect(screen.getByTestId('order-price-note')).toHaveTextContent('Qiymətə çatdırılma daxildir, gömrük rüsumları daxil deyil.');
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
    ['en', en, 'What the price is made of', 'The price includes customs duties and delivery.'],
    ['ru', ru, 'Из чего состоит цена', 'В цену включены таможенные пошлины и доставка.'],
  ] as const)('reads in %s', (_l, dict, title, note) => {
    renderBlock({}, included, dict);
    expect(screen.getByText(title)).toBeInTheDocument();
    expect(screen.getByTestId('order-price-note')).toHaveTextContent(note);
  });
});
