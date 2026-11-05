import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ListingBadgeKey } from '@cars/shared/listing-badges';
import { fireEvent } from '@testing-library/react';
import { vi } from 'vitest';
import { ListingBadgePicker, ListingCardFeatureIcons, ListingFeatureBadges } from './ListingBadges';

const LABELS: Record<ListingBadgeKey, string> = {
  isOfficial: 'Rəsmi',
  hasShowroom: 'Salon',
  vinVerified: 'VİN',
  availableByOrder: 'Sifarişlə',
  barterPossible: 'Barter',
  creditAvailable: 'Kreditlə',
  forParts: 'Qəzalı',
};

const getLabel = (key: ListingBadgeKey) => LABELS[key];

describe('ListingCardFeatureIcons identity chips', () => {
  it('shows Rəsmi (not Salon or Sifarişlə) on an official in-stock listing', () => {
    render(
      <ListingCardFeatureIcons
        car={{ isOfficial: true, dealerVerified: true }}
        getLabel={getLabel}
      />,
    );

    expect(screen.getByText('Rəsmi')).toBeInTheDocument();
    expect(screen.queryByText('Salon')).not.toBeInTheDocument();
    expect(screen.queryByText('Sifarişlə')).not.toBeInTheDocument();
  });

  it('shows Sifarişlə (not Rəsmi or Salon) when an official dealer lists by order', () => {
    render(
      <ListingCardFeatureIcons
        car={{ isOfficial: true, dealerVerified: true, availableByOrder: true }}
        getLabel={getLabel}
      />,
    );

    expect(screen.getByText('Sifarişlə')).toBeInTheDocument();
    expect(screen.queryByText('Rəsmi')).not.toBeInTheDocument();
    expect(screen.queryByText('Salon')).not.toBeInTheDocument();
  });

  it('shows Salon only for a live non-official in-stock listing', () => {
    render(
      <ListingCardFeatureIcons car={{ hasShowroom: true }} getLabel={getLabel} />,
    );

    expect(screen.getByText('Salon')).toBeInTheDocument();
    expect(screen.queryByText('Rəsmi')).not.toBeInTheDocument();
    expect(screen.queryByText('Sifarişlə')).not.toBeInTheDocument();
  });

  it('shows no identity chip for a private seller', () => {
    const { container } = render(
      <ListingCardFeatureIcons car={{}} getLabel={getLabel} />,
    );

    expect(container).toBeEmptyDOMElement();
  });

  it('caps text chips at two: Qəzalı + Sifarişlə on an official by-order damaged listing', () => {
    render(
      <ListingCardFeatureIcons
        car={{
          isOfficial: true,
          dealerVerified: true,
          availableByOrder: true,
          forParts: true,
          vinVerified: true,
        }}
        getLabel={getLabel}
      />,
    );

    expect(screen.getByText('Qəzalı')).toBeInTheDocument();
    expect(screen.getByText('Sifarişlə')).toBeInTheDocument();
    expect(screen.queryByText('Rəsmi')).not.toBeInTheDocument();
    expect(screen.getByLabelText('VİN')).toBeInTheDocument();
  });
});

describe('ListingFeatureBadges', () => {
  it('never renders Rəsmi and Sifarişlə together', () => {
    render(
      <ListingFeatureBadges
        car={{ isOfficial: true, availableByOrder: true, dealerVerified: true }}
        getLabel={getLabel}
      />,
    );

    expect(screen.getByText('Sifarişlə')).toBeInTheDocument();
    expect(screen.queryByText('Rəsmi')).not.toBeInTheDocument();
    expect(screen.queryByText('Salon')).not.toBeInTheDocument();
  });
});

describe('ListingBadgePicker locked keys', () => {
  const value = {
    isOfficial: false,
    hasShowroom: false,
    vinVerified: false,
    availableByOrder: false,
    barterPossible: false,
    creditAvailable: false,
  };

  it('shows Kreditlə first and Sifarişlə last', () => {
    render(<ListingBadgePicker value={value} onChange={vi.fn()} getLabel={getLabel} hiddenKeys={['vinVerified']} />);
    const names = screen.getAllByText(/^(Kreditlə|Barter|Sifarişlə)$/).map((el) => el.textContent);
    expect(names).toEqual(['Kreditlə', 'Barter', 'Sifarişlə']);
  });

  it('the reason is hidden until the user tries to tick the locked key, then it explains', () => {
    const onChange = vi.fn();
    render(
      <ListingBadgePicker
        value={value}
        onChange={onChange}
        getLabel={getLabel}
        lockedKeys={{ availableByOrder: 'Write the price first' }}
      />,
    );
    expect(screen.queryByText('Write the price first')).not.toBeInTheDocument();

    const box = screen.getByRole('checkbox', { name: 'Sifarişlə' });
    expect(box).toHaveAttribute('aria-disabled', 'true');
    fireEvent.click(box);

    expect(onChange).not.toHaveBeenCalled();
    expect(box).not.toBeChecked();
    expect(screen.getByText('Write the price first')).toBeInTheDocument();
    expect(box).toHaveAccessibleDescription('Write the price first');
    // Other keys stay usable.
    fireEvent.click(screen.getByRole('checkbox', { name: 'Barter' }));
    expect(onChange).toHaveBeenCalledWith({ barterPossible: true });
  });

  it('the reason disappears once the lock lifts', () => {
    const { rerender } = render(
      <ListingBadgePicker value={value} onChange={vi.fn()} getLabel={getLabel} lockedKeys={{ availableByOrder: 'Write the price first' }} />,
    );
    fireEvent.click(screen.getByRole('checkbox', { name: 'Sifarişlə' }));
    expect(screen.getByText('Write the price first')).toBeInTheDocument();
    rerender(<ListingBadgePicker value={value} onChange={vi.fn()} getLabel={getLabel} lockedKeys={{}} />);
    expect(screen.queryByText('Write the price first')).not.toBeInTheDocument();
  });

  it('never traps an already-checked key: it stays un-checkable and shows no reason', () => {
    const onChange = vi.fn();
    render(
      <ListingBadgePicker
        value={{ ...value, availableByOrder: true }}
        onChange={onChange}
        getLabel={getLabel}
        lockedKeys={{ availableByOrder: 'Write the price first' }}
      />,
    );
    const box = screen.getByRole('checkbox', { name: 'Sifarişlə' });
    expect(box).not.toHaveAttribute('aria-disabled');
    fireEvent.click(box);
    expect(onChange).toHaveBeenCalledWith({ availableByOrder: false });
    expect(screen.queryByText('Write the price first')).not.toBeInTheDocument();
  });
});
