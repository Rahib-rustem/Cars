import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ListingMetaRow } from './GalleryMetaOverlay';

describe('ListingMetaRow', () => {
  it('renders nothing when both values are missing', () => {
    const { container } = render(<ListingMetaRow viewsText={null} postedAt={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('keeps the full labels and pins them to the photo top-left on desktop only', () => {
    const { container } = render(
      <ListingMetaRow viewsText="12 baxış" postedAt="Yayımlanıb: Bu gün, 14:30" />,
    );
    expect(screen.getByText('12 baxış')).toBeInTheDocument();
    expect(screen.getByText('Yayımlanıb: Bu gün, 14:30')).toBeInTheDocument();
    const row = container.firstElementChild;
    expect(row).toHaveClass('left-2', 'top-2', 'hidden', 'lg:flex');
    expect(row).not.toHaveClass('lg:hidden');
  });
});
