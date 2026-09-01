import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { OrderListingWaitingBadge } from './OrderListingDetailChip';
import { OrderListingGalleryBadge } from './OrderListingGalleryBadge';

describe('OrderListingGalleryBadge', () => {
  it('renders high-contrast violet label', () => {
    const { container } = render(<OrderListingGalleryBadge label="Sifarişlə" />);
    expect(screen.getByText('Sifarişlə')).toBeInTheDocument();
    expect(container.querySelector('.bg-violet-600')).toBeTruthy();
  });
});

describe('OrderListingWaitingBadge', () => {
  it('renders an explicit by-order estimated-price status', () => {
    const { container } = render(<OrderListingWaitingBadge />);
    expect(screen.getByText('Sifarişlə')).toBeInTheDocument();
    expect(screen.getByText('Təxmini qiymət')).toBeInTheDocument();
    expect(container.firstElementChild?.className).toContain('text-slate-500');
    expect(container.firstElementChild?.className).not.toContain('bg-violet-50/80');
  });

  it('shows inclusions on the info affordance', () => {
    render(
      <OrderListingWaitingBadge inclusionsTooltip="Qiymətə nəqliyyat xərcləri və gömrük rüsumları daxildir" />,
    );
    expect(
      screen.getByText('Qiymətə nəqliyyat xərcləri və gömrük rüsumları daxildir'),
    ).toBeInTheDocument();
  });
});
