import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import type { ListingMarketPrice } from '@cars/types';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { MarketPriceBadge } from './MarketPriceBadge';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn(), push: vi.fn() }),
  usePathname: () => '/',
}));

// Case IDs: docs/flows/dealer-market-price/CASES.md (MP-UI-*).
function renderBadge(marketPrice?: ListingMarketPrice) {
  return render(
    <I18nProvider initialDictionary={az}>
      <MarketPriceBadge carId={5} marketPrice={marketPrice} />
    </I18nProvider>,
  );
}

describe('MarketPriceBadge', () => {
  it.each([
    ['BELOW', 'Bazardan ucuz'],
    ['MARKET', 'Bazar qiymətində'],
    ['ABOVE', 'Bazardan baha'],
  ] as const)('MP-UI-001 shows %s with the median written out', (position, label) => {
    renderBadge({ available: true, position, median: 31000, comparableCount: 34, currency: 'USD' });
    expect(screen.getByText(label)).toBeInTheDocument();
    expect(screen.getByTestId('market-price-5')).toHaveTextContent(/Oxşar 34 elanın median qiyməti: 31[\s ,.]?000/);
    expect(screen.getByTestId('market-price-5')).toHaveTextContent('USD');
  });

  it('MP-UI-002 renders nothing when there is too little data or no field', () => {
    const { container, rerender } = renderBadge({ available: false });
    expect(container).toBeEmptyDOMElement();
    rerender(
      <I18nProvider initialDictionary={az}>
        <MarketPriceBadge carId={5} />
      </I18nProvider>,
    );
    expect(screen.queryByTestId('market-price-5')).not.toBeInTheDocument();
  });
});
