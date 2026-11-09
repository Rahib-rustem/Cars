import type { ReactNode } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import type { ListingDailyStats, ListingDayStats } from '@cars/types';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { ListingStatsView } from './ListingStatsView';
import { niceMax } from '../components/DailyStatsChart';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/dashboard/listings/7/stats',
}));
vi.mock('next/link', () => ({
  default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a>,
}));

const getListingStats = vi.fn();
vi.mock('../services/dashboardApi', () => ({
  dashboardApi: { getListingStats: (...args: unknown[]) => getListingStats(...args) },
}));

function day(d: string, views = 0, phoneReveals = 0): ListingDayStats {
  return { day: d, views, phoneReveals, favorites: 0, inquiries: 0 };
}

function payload(days: ListingDayStats[]): ListingDailyStats {
  const sum = (k: keyof ListingDayStats) => days.reduce((n, d) => n + (d[k] as number), 0);
  return {
    carId: 7, carTitle: 'Kia Sportage 2021', from: days[0].day, to: days[days.length - 1].day, days,
    totals: { views: sum('views'), phoneReveals: sum('phoneReveals'), favorites: 0, inquiries: 0 },
  };
}

function renderView() {
  return render(
    <I18nProvider initialDictionary={az}>
      <ListingStatsView listingId={7} />
    </I18nProvider>,
  );
}

describe('ListingStatsView', () => {
  beforeEach(() => getListingStats.mockReset());

  it('shows the title, totals, a chart and a newest-first table', async () => {
    getListingStats.mockResolvedValue(payload([day('2026-11-03', 4, 1), day('2026-11-04', 10, 2), day('2026-11-05', 1, 0)]));
    renderView();

    expect(await screen.findByTestId('listing-stats-title')).toHaveTextContent('Kia Sportage 2021');
    expect(screen.getByTestId('listing-total-views')).toHaveTextContent('15');
    expect(screen.getByTestId('listing-total-phoneReveals')).toHaveTextContent('3');
    expect(screen.getByRole('img', { name: az['dash.stats.chartLabel'] })).toBeInTheDocument();
    const rows = screen.getAllByRole('row').slice(1);
    expect(rows[0]).toHaveTextContent('05.11.2026'); // year hidden on phones (span), still in the row
    expect(getListingStats).toHaveBeenCalledWith(7, 30);
  });

  it('no activity → a plain explanation instead of a flat chart', async () => {
    getListingStats.mockResolvedValue(payload([day('2026-11-04'), day('2026-11-05')]));
    renderView();

    expect(await screen.findByTestId('listing-stats-empty')).toHaveTextContent(az['dash.stats.empty']);
    expect(screen.queryByRole('img', { name: az['dash.stats.chartLabel'] })).toBeNull();
  });

  it('switching to 90 days asks the server for 90 days', async () => {
    getListingStats.mockResolvedValue(payload([day('2026-11-05', 1)]));
    const user = userEvent.setup();
    renderView();
    await screen.findByTestId('listing-stats-title');

    await user.click(screen.getByRole('button', { name: az['dash.stats.period.90d'] }));

    await waitFor(() => expect(getListingStats).toHaveBeenLastCalledWith(7, 90));
  });

  it('an error shows the real reason and retries on demand', async () => {
    getListingStats.mockRejectedValueOnce({ response: { data: { code: 'car.not_found' } } });
    getListingStats.mockResolvedValueOnce(payload([day('2026-11-05', 2)]));
    const user = userEvent.setup();
    renderView();

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).not.toBe('');
    await user.click(screen.getByRole('button', { name: az['action.retry'] }));
    expect(await screen.findByTestId('listing-total-views')).toHaveTextContent('2');
  });
});

describe('niceMax', () => {
  it('rounds the scale top so every tick is a reachable round value', () => {
    expect(niceMax(0)).toBe(4);
    expect(niceMax(3)).toBe(4);
    expect(niceMax(13)).toBe(20);
    expect(niceMax(170)).toBe(200);
    expect(niceMax(4100)).toBe(8000);
  });
});
