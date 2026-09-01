import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ListingCardPriceRow } from './ListingCardPriceRow';

describe('ListingCardPriceRow', () => {
  it('shows foreign then AZN on one grouped line', () => {
    render(
      <div style={{ width: 171 }}>
        <ListingCardPriceRow
          foreignAmount="44.700"
          foreignCurrency="USD"
          primaryLabel="≈ 75.990 ₼"
        />
      </div>,
    );

    expect(screen.getByText('44.700')).toBeInTheDocument();
    expect(screen.getByText('$')).toBeInTheDocument();
    expect(screen.getByText('≈ 75.990 ₼')).toBeInTheDocument();
    expect(screen.getByTitle('USD')).toBeInTheDocument();
  });

  it('shows a single AZN price when not foreign', () => {
    render(<ListingCardPriceRow primaryLabel="125.000 ₼" />);
    expect(screen.getByText('125.000 ₼')).toBeInTheDocument();
  });

  it('does not spread prices across the full card width', () => {
    const { container } = render(
      <div style={{ width: 320 }}>
        <ListingCardPriceRow
          foreignAmount="44.700"
          foreignCurrency="USD"
          primaryLabel="≈ 75.990 ₼"
        />
      </div>,
    );

    expect(container.querySelector('.justify-between')).toBeNull();
    expect(container.querySelector('.flex-col')).toBeNull();
    expect(container.querySelector('.truncate')).toBeNull();
  });

  it('keeps foreign immediately before AZN on the same row', () => {
    render(
      <ListingCardPriceRow
        foreignAmount="9.999.999"
        foreignCurrency="USD"
        primaryLabel="≈ 16.999.998 ₼"
      />,
    );

    const foreign = screen.getByText('9.999.999');
    const azn = screen.getByText('≈ 16.999.998 ₼');
    expect(
      foreign.compareDocumentPosition(azn) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
