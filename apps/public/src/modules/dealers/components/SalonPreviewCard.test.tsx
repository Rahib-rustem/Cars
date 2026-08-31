import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
}));

import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { SalonPreviewCard } from './SalonPreviewCard';

vi.mock('@/shared/components/ListingImage', () => ({
  ListingImage: () => null,
}));

vi.mock('@/modules/dealers/components/DealerCoverSlider', () => ({
  DealerCoverSlider: () => null,
}));

function renderCard(tagline?: string) {
  return render(
    <I18nProvider initialDictionary={az}>
      <SalonPreviewCard
        data={{
          coverUrls: [],
          companyName: 'Nərgiz Motors',
          tagline,
        }}
      />
    </I18nProvider>,
  );
}

describe('SalonPreviewCard tagline', () => {
  it('shows an optional subtitle in the about block', () => {
    renderCard('Avtomobil lizinqi');
    expect(screen.getByText('Avtomobil lizinqi')).toBeInTheDocument();
  });

  it('hides the line when the dealer left it blank', () => {
    const { rerender } = renderCard('Avtomobil lizinqi');
    rerender(
      <I18nProvider initialDictionary={az}>
        <SalonPreviewCard data={{ coverUrls: [], companyName: 'Nərgiz Motors', tagline: '   ' }} />
      </I18nProvider>,
    );
    expect(screen.queryByText('Avtomobil lizinqi')).not.toBeInTheDocument();
  });
});
