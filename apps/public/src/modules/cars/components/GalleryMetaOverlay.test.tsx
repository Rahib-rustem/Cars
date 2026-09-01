import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GalleryMetaOverlay, ListingMetaRow } from './GalleryMetaOverlay';

describe('GalleryMetaOverlay', () => {
  it('renders nothing when both view count and posted date are missing', () => {
    const { container } = render(<GalleryMetaOverlay viewCount={null} postedAt={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('renders the view count without requiring a posted date', () => {
    render(<GalleryMetaOverlay viewCount={12} postedAt={null} />);
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.queryByText('·')).not.toBeInTheDocument();
  });

  it('renders the posted date without requiring a view count', () => {
    render(<GalleryMetaOverlay viewCount={null} postedAt="21.08.2026 16:27" />);
    expect(screen.getByText('21.08.2026 16:27')).toBeInTheDocument();
    expect(screen.queryByText('·')).not.toBeInTheDocument();
  });

  it('renders both values separated by a dot', () => {
    render(<GalleryMetaOverlay viewCount={0} postedAt="Bu gün, 14:30" />);
    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.getByText('Bu gün, 14:30')).toBeInTheDocument();
    expect(screen.getByText('·')).toBeInTheDocument();
  });

  it('stays a mobile-only top-left overlay and does not show on desktop', () => {
    const { container } = render(<GalleryMetaOverlay viewCount={3} postedAt="Dünən, 09:00" />);
    const overlay = container.firstElementChild;
    expect(overlay).toHaveClass('left-2', 'top-2', 'hidden', 'max-lg:flex', 'py-1');
    expect(overlay).not.toHaveClass('lg:right-2');
  });
});

describe('ListingMetaRow', () => {
  it('renders nothing when both values are missing', () => {
    const { container } = render(<ListingMetaRow viewsText={null} postedAt={null} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('keeps the full labels and pins them to the photo top-right on desktop only', () => {
    const { container } = render(
      <ListingMetaRow viewsText="12 baxış" postedAt="Yayımlanıb: Bu gün, 14:30" />,
    );
    expect(screen.getByText('12 baxış')).toBeInTheDocument();
    expect(screen.getByText('Yayımlanıb: Bu gün, 14:30')).toBeInTheDocument();
    const row = container.firstElementChild;
    expect(row).toHaveClass('right-2', 'top-2', 'hidden', 'lg:flex');
    expect(row).not.toHaveClass('lg:hidden');
  });
});
