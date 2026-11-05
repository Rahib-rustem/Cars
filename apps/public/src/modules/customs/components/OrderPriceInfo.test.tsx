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

// 2026-11-04: the price is always the delivered-to-Baku price, customs is computed by the system.
const byOrder: InfoCar = { availableByOrder: true, price: 27000, priceCurrency: 'USD', customsDutyEstimate: 11000 };

const nbsp = (s: string | null | undefined) => (s ?? '').replace(/[  ]/g, ' ');

function renderBlock(overrides: Partial<Car> = {}, dictionary: TranslationDictionary = az) {
  return render(
    <I18nProvider initialDictionary={dictionary}>
      <OrderPriceBreakdownBlock car={{ ...byOrder, ...overrides }} />
    </I18nProvider>,
  );
}

describe('OrderPriceBreakdownBlock — "Qiymət nədən ibarətdir"', () => {
  it('shows Bakı təhvili on one line and the computed customs — like the source', () => {
    renderBlock();
    const block = screen.getByTestId('order-price-breakdown');
    expect(within(block).getByText('Qiymət nədən ibarətdir')).toBeInTheDocument();
    expect(within(block).getByText('Bakı təhvili')).toBeInTheDocument();
    expect(nbsp(screen.getByTestId('order-price-delivery').textContent)).toBe('27 000 $ ≈ 45 900 ₼');
    expect(within(block).getByText('Gömrük xərcləri')).toBeInTheDocument();
    expect(nbsp(screen.getByTestId('order-price-customs').textContent)).toBe('≈ 11 000 ₼');
  });

  it('no total row and no "what is included" sentence — the headline is the total', () => {
    renderBlock();
    expect(screen.queryByTestId('order-price-total')).toBeNull();
    expect(screen.queryByTestId('order-price-note')).toBeNull();
  });

  it('an AZN price is shown once, without a conversion', () => {
    renderBlock({ price: 45900, priceCurrency: 'AZN' });
    expect(nbsp(screen.getByTestId('order-price-delivery').textContent)).toBe('45 900 ₼');
  });

  it('customs still being calculated: says so', () => {
    renderBlock({ customsDutyEstimate: null });
    expect(screen.getByTestId('order-price-customs-pending')).toHaveTextContent('Gömrük xərcləri hesablanır…');
    expect(screen.queryByTestId('order-price-customs')).toBeNull();
  });

  it('in-stock listing: nothing at all', () => {
    const { container } = renderBlock({ availableByOrder: false });
    expect(container).toBeEmptyDOMElement();
  });

  it.each([
    ['en', en, 'What the price is made of'],
    ['ru', ru, 'Из чего состоит цена'],
  ] as const)('reads in %s', (_l, dict, title) => {
    renderBlock({}, dict);
    expect(screen.getByText(title)).toBeInTheDocument();
  });
});
