import type { ReactNode } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import type { Car } from '@cars/types';
import { ConfirmProvider, ToastProvider } from '@cars/ui/overlays';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { MyListingsView } from './MyListingsView';
import { BuyerAccountView } from '@/modules/account/views/BuyerAccountView';

// R6 (real-data e2e, 2026-11-26): when the list request got no answer both cabinets showed only
// «Xəta baş verdi» — no reason, no retry, nothing logged.
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn(), push: vi.fn() }),
  usePathname: () => '/account',
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('next/link', () => ({
  default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a>,
}));
vi.mock('next/image', () => ({ default: () => null }));
vi.mock('@/shared/contexts/NotificationsContext', () => ({ useNotifications: () => ({ items: [] }) }));
vi.mock('@/modules/account/contexts/InquiriesUnreadContext', () => ({ useInquiriesUnread: () => ({ unread: 0, refresh: vi.fn() }) }));
vi.mock('../hooks/useDealerRole', () => ({
  useDealerRole: () => 'OWNER',
  canManage: () => true,
  invalidateDealerRole: () => undefined,
}));

const getMyListings = vi.fn();
vi.mock('../services/dashboardApi', () => ({
  dashboardApi: { getMyListings: (...a: unknown[]) => getMyListings(...a), bulkListings: vi.fn() },
}));
const getSummary = vi.fn();
const getListings = vi.fn();
vi.mock('@/modules/account/services/accountApi', () => ({
  accountApi: { getSummary: (...a: unknown[]) => getSummary(...a), getListings: (...a: unknown[]) => getListings(...a) },
}));

const car = {
  id: 7, make: 'Kia', model: 'Sportage', year: 2019, price: 26900, priceCurrency: 'AZN', mileage: 64000,
  status: 'ACTIVE', viewCount: 0, createdAt: '2026-11-01T10:00:00Z', bumpedAt: null, slug: '7-kia-sportage-2019',
  media: [], primaryImageUrl: null, rejectionReason: null,
} as unknown as Car;
const page = { content: [car], totalElements: 1, totalPages: 1, number: 0, first: true, last: true, empty: false };
const summary = { total: 1, active: 1, pending: 0, rejected: 0, sold: 0, archived: 0 };
// what axios hands over when the request got no answer (aborted / offline)
const noAnswer = Object.assign(new Error('Network Error'), { code: 'ERR_NETWORK' });
const failed = az['account.listings.loadFailed'];

const wrap = (ui: ReactNode) =>
  render(
    <I18nProvider initialDictionary={az}>
      <ToastProvider>
        <ConfirmProvider>{ui}</ConfirmProvider>
      </ToastProvider>
    </I18nProvider>,
  );

describe('listings that did not load', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // reset the queued *Once answers too, so no test inherits another's leftovers
    [getMyListings, getSummary, getListings].forEach((fn) => fn.mockReset());
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('seller cabinet (/account): says why, logs the cause, and a retry brings the list', async () => {
    getSummary.mockResolvedValue(summary);
    getListings.mockRejectedValueOnce(noAnswer).mockResolvedValueOnce(page);
    const user = userEvent.setup();
    wrap(<BuyerAccountView />);

    expect(await screen.findByText(failed)).toBeInTheDocument();
    expect(screen.queryByText(az['common.error'])).not.toBeInTheDocument();
    expect(console.error).toHaveBeenCalledWith('[account] loading my listings failed', noAnswer);

    await user.click(screen.getByRole('button', { name: az['action.retry'] }));
    expect(await screen.findByText(/Kia Sportage/)).toBeInTheDocument();
    expect(screen.queryByText(failed)).not.toBeInTheDocument();
  });

  it('dealer cabinet (/dashboard/listings): the same reason and retry', async () => {
    getMyListings.mockRejectedValueOnce(noAnswer).mockResolvedValueOnce(page);
    const user = userEvent.setup();
    wrap(<MyListingsView />);

    expect(await screen.findByText(failed)).toBeInTheDocument();
    expect(console.error).toHaveBeenCalledWith('[dashboard] loading my listings failed', noAnswer);

    await user.click(screen.getByRole('button', { name: az['action.retry'] }));
    await waitFor(() => expect(getMyListings).toHaveBeenCalledTimes(2));
    expect(await screen.findByText(/Kia Sportage/)).toBeInTheDocument();
  });

  it('a server answer with its own code still shows that message, not the generic one', async () => {
    getMyListings.mockRejectedValueOnce({ response: { status: 403, data: { code: 'auth.forbidden' } } });
    wrap(<MyListingsView />);

    expect(await screen.findByText(az['error.auth.forbidden' as keyof typeof az])).toBeInTheDocument();
    expect(screen.queryByText(failed)).not.toBeInTheDocument();
  });
});
