import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ListingPriceDisplay } from './ListingPriceDisplay';

// The component only needs a translator that maps a key to some text.
const t = ((key: string) => key) as unknown as Parameters<
  typeof ListingPriceDisplay
>[0]['t'];

const priceRow = {
  primaryLabel: '25 000 AZN',
  foreignAmount: '14 700',
  foreignCurrency: 'USD',
  foreignIsApprox: true,
};

describe('ListingPriceDisplay', () => {
  it('shows the primary amount and the foreign line', () => {
    render(<ListingPriceDisplay priceRow={priceRow} isApprox={false} isSold={false} t={t} />);
    expect(screen.getByText('25 000 AZN')).toBeInTheDocument();
    expect(screen.getByText('14 700')).toBeInTheDocument();
  });

  it('adds the estimated-price tooltip + focus affordance only when the AZN figure is approximate', () => {
    const { container, rerender } = render(
      <ListingPriceDisplay priceRow={priceRow} isApprox isSold={false} t={t} />,
    );
    expect(screen.getByRole('tooltip')).toHaveTextContent('car.price.estimated');
    expect(container.firstElementChild).toHaveClass('group/price');
    expect(container.firstElementChild).toHaveAttribute('tabindex', '0');

    rerender(<ListingPriceDisplay priceRow={priceRow} isApprox={false} isSold={false} t={t} />);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    expect(container.firstElementChild).not.toHaveAttribute('tabindex');
  });

  it('never shows the tooltip for a sold listing even if the price was approximate', () => {
    render(<ListingPriceDisplay priceRow={priceRow} isApprox isSold t={t} />);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
  });

  it('falls back to the on-request label when there is no price row', () => {
    render(<ListingPriceDisplay priceRow={null} isApprox={false} isSold={false} t={t} />);
    expect(screen.getByText('car.price.onRequest')).toBeInTheDocument();
  });

  describe('tag variant (mobile, matches the app price-tag)', () => {
    it('renders a chamfered solid-brand tag with forced white text', () => {
      const { container } = render(
        <ListingPriceDisplay priceRow={priceRow} isApprox={false} isSold={false} t={t} variant="tag" />,
      );
      const tag = container.querySelector('[style*="polygon"]');
      expect(tag).not.toBeNull();
      expect(tag).toHaveClass('bg-primary-600', '[&_*]:!text-white');
      expect(tag).toHaveStyle({ clipPath: 'polygon(14px 0, 100% 0, 100% 100%, 0 100%)' });
      expect(screen.getByText('25 000 AZN')).toBeInTheDocument();
    });

    it('still gates the estimated-price tooltip on isApprox && !isSold', () => {
      const { rerender } = render(
        <ListingPriceDisplay priceRow={priceRow} isApprox isSold={false} t={t} variant="tag" />,
      );
      expect(screen.getByRole('tooltip')).toBeInTheDocument();
      rerender(<ListingPriceDisplay priceRow={priceRow} isApprox isSold t={t} variant="tag" />);
      expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    });
  });
});
