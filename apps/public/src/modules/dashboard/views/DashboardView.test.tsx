import type { ReactNode } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Car } from '@cars/types';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { DashboardView } from './DashboardView';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/dashboard',
}));

vi.mock('next/link', () => ({
  default: ({ children, href }: { children: ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock('@/shared/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { firstName: 'Rəşad', lastName: 'Məmmədov', role: 'DEALER' },
    isAuthenticated: true,
  }),
}));

const getStats = vi.fn();
const getMyListings = vi.fn();
const getSalon = vi.fn();
vi.mock('../services/dashboardApi', () => ({
  invalidateSalonCache: vi.fn(),
  dashboardApi: {
    getStats: (...args: unknown[]) => getStats(...args),
    getMyListings: (...args: unknown[]) => getMyListings(...args),
    getSalon: (...args: unknown[]) => getSalon(...args),
  },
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

function renderView() {
  return render(
    <I18nProvider initialDictionary={az}>
      <DashboardView />
    </I18nProvider>,
  );
}

describe('DashboardView', () => {
  beforeEach(() => {
    getStats.mockReset();
    getMyListings.mockReset();
    getSalon.mockReset();
    getStats.mockImplementation((period: string) => Promise.resolve({
      activeListings: 2, pendingListings: 1, totalViews: 10, inquiriesThisMonth: 0,
      period,
      current: period === '30d'
        ? { views: 400, phoneReveals: 30, favorites: 6, inquiries: 9 }
        : { views: 150, phoneReveals: 12, favorites: 0, inquiries: 3 },
      previous: period === '30d'
        ? { views: 400, phoneReveals: 10, favorites: 2, inquiries: 9 }
        : { views: 100, phoneReveals: 16, favorites: 0, inquiries: 0 },
    }));
    getSalon.mockResolvedValue({ published: null, pending: null });
  });

  // The breadcrumb itself now lives in DashboardShell (above the sidebar split, top-left
  // of the section) — see DashboardShell.test.tsx.

  it('hides the "Daha çox" link when there are no recent listings', async () => {
    getMyListings.mockResolvedValue({ content: [], totalElements: 0, totalPages: 0, number: 0, first: true, last: true, empty: true });
    renderView();

    expect(await screen.findByText(az['common.noResults'])).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: new RegExp(az['action.loadMore']) })).not.toBeInTheDocument();
  });

  it('shows the "Daha çox" link once there are recent listings', async () => {
    getMyListings.mockResolvedValue({ content: [makeCar()], totalElements: 1, totalPages: 1, number: 0, first: true, last: true, empty: false });
    renderView();

    const link = await screen.findByRole('link', { name: new RegExp(az['action.loadMore']) });
    expect(link).toHaveAttribute('href', '/dashboard/listings');
  });

  it('shows the last 7 days against the 7 before, and switches to 30 days', async () => {
    getMyListings.mockResolvedValue({ content: [], totalElements: 0, totalPages: 0, number: 0, first: true, last: true, empty: true });
    const user = userEvent.setup();
    renderView();

    expect(await screen.findByTestId('activity-views')).toHaveTextContent('150');
    expect(screen.getByTestId('activity-views-delta')).toHaveTextContent('50%');
    expect(screen.getByTestId('activity-phoneReveals-delta')).toHaveTextContent('25%');
    expect(screen.getByTestId('activity-inquiries-delta')).toHaveTextContent(az['dash.stats.new']);
    expect(screen.getByTestId('activity-favorites-delta')).toHaveTextContent(az['dash.stats.noChange']);
    expect(getStats).toHaveBeenCalledWith('7d');

    await user.click(screen.getByRole('button', { name: az['dash.stats.period.30d'] }));
    expect(getStats).toHaveBeenCalledWith('30d');
    await waitFor(() => expect(screen.getByTestId('activity-views')).toHaveTextContent('400'));
    expect(screen.getByTestId('activity-phoneReveals-delta')).toHaveTextContent('200%');
  });

  it('a failed period switch keeps the cards and says why', async () => {
    getMyListings.mockResolvedValue({ content: [], totalElements: 0, totalPages: 0, number: 0, first: true, last: true, empty: true });
    const user = userEvent.setup();
    renderView();
    await screen.findByTestId('activity-views');
    getStats.mockRejectedValueOnce({ response: { data: { code: 'analytics.range_invalid' } } });

    await user.click(screen.getByRole('button', { name: az['dash.stats.period.30d'] }));

    expect(await screen.findByText(/90 gündən uzun/)).toBeInTheDocument();
    expect(screen.getByTestId('activity-views')).toHaveTextContent('150');
  });
});
