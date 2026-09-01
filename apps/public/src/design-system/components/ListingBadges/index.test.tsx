import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { ListingDetailBadges } from './index';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
}));

function renderDetail(
  car: Parameters<typeof ListingDetailBadges>[0]['car'],
) {
  return render(
    <I18nProvider initialDictionary={az}>
      <ListingDetailBadges car={car} />
    </I18nProvider>,
  );
}

describe('ListingDetailBadges', () => {
  it('suppresses Rəsmi and Salon in the sidebar badges — official identity lives on the dealer card', () => {
    const { container } = renderDetail({
      isOfficial: true,
      dealerVerified: true,
      availableByOrder: false,
      hasShowroom: true,
      vinVerified: false,
      barterPossible: true,
      creditAvailable: true,
      creditRate: 12,
      forParts: true,
    });

    expect(screen.queryByText(az['badge.official'])).not.toBeInTheDocument();
    expect(screen.queryByText(az['badge.showroom'])).not.toBeInTheDocument();
    expect(screen.queryByText(az['badge.order'])).not.toBeInTheDocument();
    expect(screen.queryByText(az['badge.barter'])).not.toBeInTheDocument();
    expect(screen.queryByText(az['badge.credit'])).not.toBeInTheDocument();
    expect(screen.queryByText(az['badge.accidentDamaged'])).not.toBeInTheDocument();
    expect(container).toBeEmptyDOMElement();
  });

  it('suppresses Sifarişlə and Rəsmi in the sidebar badges when an official dealer lists by order', () => {
    const { container } = renderDetail({
      isOfficial: true,
      dealerVerified: true,
      availableByOrder: true,
      hasShowroom: true,
      vinVerified: false,
      barterPossible: false,
      creditAvailable: false,
      creditRate: null,
      forParts: false,
    });

    expect(screen.queryByText(az['badge.order'])).not.toBeInTheDocument();
    expect(screen.queryByText(az['badge.official'])).not.toBeInTheDocument();
    expect(screen.queryByText(az['badge.showroom'])).not.toBeInTheDocument();
    expect(container).toBeEmptyDOMElement();
  });

  it('does not put Salon in the detail header — that identity lives on the dealer card', () => {
    const { container } = renderDetail({
      isOfficial: false,
      dealerVerified: true,
      availableByOrder: false,
      hasShowroom: true,
      vinVerified: false,
      barterPossible: false,
      creditAvailable: false,
      creditRate: null,
      forParts: false,
    });

    expect(screen.queryByText(az['badge.showroom'])).not.toBeInTheDocument();
    expect(container).toBeEmptyDOMElement();
  });
});
