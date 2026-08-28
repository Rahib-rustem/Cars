import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { getT } from '@cars/shared/i18n';
import { SalonInfoCard } from './SalonInfoCard';

vi.mock('next/link', () => ({
  default: ({ children, href }: { children: ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock('@/shared/components/ListingImage', () => ({
  ListingImage: () => null,
}));

const t = getT('az');

const dealer = {
  slug: 'changan-az',
  companyName: 'Changan Azerbaijan',
  address: 'Əhməd Rəcəbli 40',
  city: 'Bakı',
  description: 'Rəsmi satış və servis.',
  workingHours: 'Hər gün 10:00–19:00',
  activeListingCount: 12,
  businessType: 'SHOWROOM' as const,
};

describe('SalonInfoCard', () => {
  it('shows the official seal and distributor line only when official', () => {
    render(<SalonInfoCard dealer={dealer} official t={t} />);

    expect(screen.getByLabelText(az['car.dealer.officialDistributor'])).toBeInTheDocument();
    expect(screen.getByText(az['car.dealer.officialDistributor'])).toBeInTheDocument();
    expect(screen.getByText(az['dealer.active.listings'].replace('{{count}}', '12'))).toBeInTheDocument();
  });

  it('keeps official identity on a by-order listing — rəsmilik lives on the dealer card, not the chip', () => {
    render(<SalonInfoCard dealer={dealer} official t={t} />);

    expect(screen.getByLabelText(az['car.dealer.officialDistributor'])).toBeInTheDocument();
    expect(screen.getByText(az['car.dealer.officialDistributor'])).toBeInTheDocument();
  });

  it('hides the official seal on a regular salon', () => {
    render(<SalonInfoCard dealer={dealer} official={false} t={t} />);

    expect(screen.queryByLabelText(az['car.dealer.officialDistributor'])).not.toBeInTheDocument();
    expect(screen.getByText(dealer.companyName)).toBeInTheDocument();
  });

  it('stays compact for an importer — no official line, no extra profile fields', () => {
    render(
      <SalonInfoCard
        dealer={{ ...dealer, businessType: 'IMPORTER', description: 'Gizli idxalçı mətni' }}
        official
        t={t}
      />,
    );

    expect(screen.queryByLabelText(az['car.dealer.officialDistributor'])).not.toBeInTheDocument();
    expect(screen.queryByText('Gizli idxalçı mətni')).not.toBeInTheDocument();
    expect(screen.queryByText(az['dealer.active.listings'].replace('{{count}}', '12'))).not.toBeInTheDocument();
  });
});
