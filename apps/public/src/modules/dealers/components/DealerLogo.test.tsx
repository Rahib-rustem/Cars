import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DealerLogo, dealerInitial, DealerCoverFallback } from './DealerLogo';

vi.mock('@/shared/components/ListingImage', () => ({
  ListingImage: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} />,
}));

describe('dealerInitial', () => {
  it('takes the first letter/digit and upper-cases it with AZ rules', () => {
    expect(dealerInitial('mitsubishi Azerbaijan')).toBe('M');
    expect(dealerInitial('  islam motors')).toBe('İ');
    expect(dealerInitial('7Motors')).toBe('7');
    expect(dealerInitial('«Premium» Auto')).toBe('P');
  });
});

describe('DealerLogo', () => {
  it('renders the real logo when a url is given', () => {
    render(<DealerLogo url="https://cdn/logo.png" name="Mitsubishi Azerbaijan" />);
    expect(screen.getByRole('img', { name: 'Mitsubishi Azerbaijan' })).toHaveAttribute('src', 'https://cdn/logo.png');
  });

  it('falls back to a default car glyph when there is no logo', () => {
    render(<DealerLogo url={null} name="Mitsubishi Azerbaijan" />);
    const el = screen.getByRole('img', { name: 'Mitsubishi Azerbaijan' });
    expect(el.querySelector('svg')).toBeInTheDocument();
    expect(el).toHaveTextContent('');
  });
});

describe('DealerCoverFallback', () => {
  it('shows the salon name as text', () => {
    render(<DealerCoverFallback name="Kia Azerbaijan" />);
    expect(screen.getByText('Kia Azerbaijan')).toBeInTheDocument();
  });
});
