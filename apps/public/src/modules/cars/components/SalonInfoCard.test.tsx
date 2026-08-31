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

  it('shows an optional subtitle in the about block, including when the dealer is official', () => {
    const { rerender } = render(
      <SalonInfoCard dealer={{ ...dealer, tagline: 'Avtomobil lizinqi' }} official t={t} />,
    );
    expect(screen.getByText(az['car.dealer.officialDistributor'])).toBeInTheDocument();
    expect(screen.getByText('Avtomobil lizinqi')).toBeInTheDocument();
    expect(screen.getByText(dealer.description)).toBeInTheDocument();

    rerender(<SalonInfoCard dealer={{ ...dealer, tagline: '   ' }} official t={t} />);
    expect(screen.getByText(az['car.dealer.officialDistributor'])).toBeInTheDocument();
    expect(screen.queryByText('Avtomobil lizinqi')).not.toBeInTheDocument();
    expect(screen.getByText(dealer.description)).toBeInTheDocument();
  });

  it('hides the official seal on a regular salon', () => {
    render(<SalonInfoCard dealer={dealer} official={false} t={t} />);

    expect(screen.queryByLabelText(az['car.dealer.officialDistributor'])).not.toBeInTheDocument();
    expect(screen.getByText(dealer.companyName)).toBeInTheDocument();
  });

  it('still shows subtitle and description on a regular dealer', () => {
    render(
      <SalonInfoCard
        dealer={{ ...dealer, tagline: 'Avtomobillərdən daha çoxu.' }}
        official={false}
        t={t}
      />,
    );

    expect(screen.queryByText(az['car.dealer.officialDistributor'])).not.toBeInTheDocument();
    expect(screen.getByText('Avtomobillərdən daha çoxu.')).toBeInTheDocument();
    expect(screen.getByText(dealer.description)).toBeInTheDocument();
  });

  it('stays compact for a legacy importer profile, but still shows official identity when granted', () => {
    render(
      <SalonInfoCard
        dealer={{ ...dealer, businessType: 'IMPORTER', description: 'Gizli idxalçı mətni' }}
        official
        t={t}
      />,
    );

    expect(screen.getByLabelText(az['car.dealer.officialDistributor'])).toBeInTheDocument();
    expect(screen.getByText(az['car.dealer.officialDistributor'])).toBeInTheDocument();
    expect(screen.queryByText('Gizli idxalçı mətni')).not.toBeInTheDocument();
    expect(screen.queryByText(az['dealer.active.listings'].replace('{{count}}', '12'))).not.toBeInTheDocument();
  });
});
