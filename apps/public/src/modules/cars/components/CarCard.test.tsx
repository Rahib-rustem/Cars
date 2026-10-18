import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
}));
import type { Car } from '@cars/types';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { CarCard } from './CarCard';

vi.mock('next/link', () => ({
  default: ({ children, href, className }: { children?: ReactNode; href: string; className?: string }) => (
    <a href={href} className={className}>{children}</a>
  ),
}));

vi.mock('@/modules/favorites/components/FavoriteButton', () => ({
  FavoriteButton: () => null,
}));

vi.mock('@/shared/components/ListingImage', () => ({
  ListingImage: () => null,
}));

function makeCar(overrides: Partial<Car> = {}): Car {
  return {
    id: 1,
    make: 'Toyota',
    model: 'Camry',
    year: 2020,
    price: 25000,
    mileage: 40000,
    color: 'Ağ',
    fuelType: 'GASOLINE',
    transmission: 'AUTOMATIC',
    condition: 'USED',
    status: 'ACTIVE',
    bodyType: null,
    generationId: null,
    modificationId: null,
    drivetrain: null,
    marketId: null,
    extras: null,
    engineSize: null,
    batteryCapacity: null,
    horsepower: null,
    doors: null,
    seats: null,
    description: null,
    vin: null,
    location: 'Bakı',
    country: null,
    contactName: null,
    contactPhone: null,
    contactEmail: null,
    viewCount: 0,
    bumpedAt: null,
    isOfficial: false,
    hasShowroom: false,
    vinVerified: false,
    availableByOrder: false,
    customsIncluded: null,
    customsDutyEstimate: null,
    customsDutyBreakdown: null,
    customsDutyCalculatedAt: null,
    creditAvailable: false,
    creditRate: null,
    barterPossible: false,
    hasHit: false,
    painted: false,
    forParts: false,
    priceBadge: null,
    estimatedFairPrice: null,
    slug: '1-toyota-camry-2020',
    rejectionReason: null,
    dealerId: null,
    dealerName: null,
    dealerSlug: null,
    dealerVerified: false,
    dealerPhone: null,
    ownerId: null,
    ownerName: null,
    ownerPhone: null,
    primaryImageUrl: null,
    media: [],
    createdAt: '2026-01-15T10:00:00Z',
    ...overrides,
  };
}

function renderCard(car: Car) {
  return render(
    <I18nProvider initialDictionary={az}>
      <CarCard car={car} />
    </I18nProvider>,
  );
}

describe('CarCard identity chips and place line', () => {
  it('shows the city and no identity chip for a private seller', () => {
    renderCard(makeCar());

    expect(screen.getByText('Bakı', { exact: false })).toBeInTheDocument();
    expect(screen.queryByText(az['badge.official'])).not.toBeInTheDocument();
    expect(screen.queryByText(az['badge.showroom'])).not.toBeInTheDocument();
    expect(screen.queryByText(az['badge.order'])).not.toBeInTheDocument();
  });

  it('shows Rəsmi and the city on an official in-stock listing', () => {
    renderCard(makeCar({ isOfficial: true, dealerVerified: true }));

    expect(screen.getByText(az['badge.official'])).toBeInTheDocument();
    expect(screen.getByText('Bakı', { exact: false })).toBeInTheDocument();
    expect(screen.queryByText(az['badge.order'])).not.toBeInTheDocument();
    expect(screen.queryByText(az['badge.showroom'])).not.toBeInTheDocument();
  });

  it('replaces the city with Sifarişlə and hides Rəsmi when an official dealer lists by order', () => {
    renderCard(
      makeCar({ isOfficial: true, dealerVerified: true, availableByOrder: true }),
    );

    expect(screen.getAllByText(az['badge.order']).length).toBeGreaterThanOrEqual(2);
    expect(screen.queryByText(az['badge.official'])).not.toBeInTheDocument();
    expect(screen.queryByText(az['badge.showroom'])).not.toBeInTheDocument();
    expect(screen.queryByText('Bakı', { exact: false })).not.toBeInTheDocument();
  });

  it('shows Salon and the city for a live non-official in-stock listing', () => {
    renderCard(makeCar({ hasShowroom: true }));

    expect(screen.getByText(az['badge.showroom'])).toBeInTheDocument();
    expect(screen.getByText('Bakı', { exact: false })).toBeInTheDocument();
    expect(screen.queryByText(az['badge.official'])).not.toBeInTheDocument();
  });

  it('shows Sifarişlə instead of a city on a by-order listing', () => {
    renderCard(
      makeCar({ availableByOrder: true, location: 'Xaricdən gətirilir' }),
    );

    expect(screen.getAllByText(az['badge.order']).length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText('Xaricdən gətirilir')).not.toBeInTheDocument();
  });

  it('shows the city on an in-stock listing, never an import phrase', () => {
    renderCard(makeCar({ dealerVerified: true, hasShowroom: false }));

    expect(screen.getByText('Bakı', { exact: false })).toBeInTheDocument();
    expect(screen.queryByText(az['badge.showroom'])).not.toBeInTheDocument();
    expect(screen.queryByText(az['badge.order'])).not.toBeInTheDocument();
    expect(screen.queryByText('Xaricdən gətirilir')).not.toBeInTheDocument();
  });

  it('stacks manat on top and foreign below without ≈ for in-stock USD', () => {
    const { container } = renderCard(makeCar({ price: 42700, priceCurrency: 'USD' }));
    const text = (container.textContent ?? '').replace(/\u00A0/g, ' ');

    expect(text).toContain('72.590 ₼');
    expect(text).not.toContain('≈');
    expect(text).toContain('42.700');
    expect(text).toContain('$');
    expect(container.querySelector('.flex-col')).toBeTruthy();
    expect(screen.getByTitle('USD')).toBeInTheDocument();
  });

  it('stacks manat on top for posted EUR without ≈', () => {
    const { container } = renderCard(makeCar({ price: 20000, priceCurrency: 'EUR' }));
    const text = (container.textContent ?? '').replace(/\u00A0/g, ' ');

    expect(text).toContain('37.000 ₼');
    expect(text).not.toContain('≈');
    expect(text).toContain('20.000');
    expect(text).toContain('€');
    expect(screen.getByTitle('EUR')).toBeInTheDocument();
  });

  it('shows ≈ on an AZN by-order price for estimated pricing', () => {
    const { container } = renderCard(
      makeCar({ availableByOrder: true, price: 80800, priceCurrency: 'AZN' }),
    );
    const text = (container.textContent ?? '').replace(/\u00A0/g, ' ');

    expect(text).toContain('≈ 80.800 ₼');
  });
});

describe('CarCard extra-cost icons', () => {
  it('shows a customs icon whose hover text carries the amount', () => {
    renderCard(makeCar({ availableByOrder: true, customsShown: true, customsDutyEstimate: 10466.8 }));
    const trigger = screen.getByRole('button', { name: /təxmini gömrük/ });
    expect(trigger.className).toContain('text-amber-700');
    expect((trigger.getAttribute('aria-label') ?? '').replace(/\u00A0/g, ' ')).toContain('10 466,80 AZN');
    expect(screen.queryByRole('button', { name: az['customs.card.transportHint'] })).not.toBeInTheDocument();
  });

  it('adds a truck icon when shipping (cargo) is included in the price', () => {
    renderCard(makeCar({ availableByOrder: true, customsShown: true, customsDutyEstimate: 5000, transportIncluded: true }));
    expect(screen.getByRole('button', { name: /təxmini gömrük/ })).toBeInTheDocument();
    const truck = screen.getByRole('button', { name: az['customs.card.transportHint'] });
    expect(truck.className).toContain('text-emerald-700');
  });

  it('no customs icon while the estimate is still being computed', () => {
    renderCard(makeCar({ availableByOrder: true, customsShown: true, customsDutyEstimate: null }));
    expect(screen.queryByRole('button', { name: /təxmini gömrük/ })).not.toBeInTheDocument();
  });

  it('no icons when the dealer left the costs switch off', () => {
    renderCard(makeCar({ availableByOrder: true, customsShown: false, customsDutyEstimate: 5000, transportIncluded: true }));
    expect(screen.queryByRole('button', { name: /gömrük|nəqliyyat/i })).not.toBeInTheDocument();
  });

  it('never shows cost icons on an in-stock listing, even with stale data', () => {
    renderCard(makeCar({ availableByOrder: false, customsShown: true, customsDutyEstimate: 5000, transportIncluded: true }));
    expect(screen.queryByRole('button', { name: /gömrük|nəqliyyat/i })).not.toBeInTheDocument();
  });
});

describe('CarCard click target', () => {
  it(
    'gives the stretched link a z-index above the (also position:relative) photo/content ' +
      'sections it sits behind — regression guard: jsdom has no real layout engine, so it ' +
      'cannot reproduce the actual bug (z-0/z-auto tied with those sections, DOM-order then ' +
      'made the last one of them win and silently swallow every click on the card, title and ' +
      'price included, down to nothing but the favorite button); this only catches an ' +
      'accidental revert of the fix, it does not verify real click-through behavior',
    () => {
      const { container } = renderCard(makeCar());
      const stretchedLink = container.querySelector('a[href], a[aria-label]');

      expect(stretchedLink).toBeTruthy();
      expect(stretchedLink?.className.split(' ')).toContain('z-[1]');
      expect(stretchedLink?.className.split(' ')).not.toContain('z-0');
    },
  );
});
