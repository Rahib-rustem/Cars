import type { ReactNode } from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import type { Car } from '@cars/types';
import { ConfirmProvider, ToastProvider } from '@cars/ui/overlays';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { MyListingsView } from './MyListingsView';
import { previewPrice } from '../components/BulkPriceModal';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn(), push: vi.fn() }),
  usePathname: () => '/dashboard/listings',
}));
vi.mock('next/link', () => ({
  default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a>,
}));
vi.mock('next/image', () => ({ default: () => null }));
vi.mock('@/shared/contexts/NotificationsContext', () => ({ useNotifications: () => ({ items: [] }) }));

const dealerRole = { current: 'OWNER' as 'OWNER' | 'MANAGER' | 'STAFF' | null };
vi.mock('../hooks/useDealerRole', () => ({
  useDealerRole: () => dealerRole.current,
  canManage: (r: string | null) => r === 'OWNER' || r === 'MANAGER',
  invalidateDealerRole: () => undefined,
}));

const getMyListings = vi.fn();
const bulkListings = vi.fn();
vi.mock('../services/dashboardApi', () => ({
  dashboardApi: {
    getMyListings: (...a: unknown[]) => getMyListings(...a),
    bulkListings: (...a: unknown[]) => bulkListings(...a),
  },
}));

function car(id: number, status: Car['status'], price = 20000): Car {
  return {
    id, make: 'Kia', model: `M${id}`, year: 2020, price, priceCurrency: 'USD', mileage: 1000, status,
    viewCount: 0, createdAt: '2026-11-01T10:00:00Z', bumpedAt: null, slug: `${id}-kia`, media: [],
    primaryImageUrl: null, rejectionReason: null,
  } as unknown as Car;
}

const page = (content: Car[]) => ({ content, totalElements: content.length, totalPages: 1, number: 0, first: true, last: true, empty: content.length === 0 });

function renderView() {
  return render(
    <I18nProvider initialDictionary={az}>
      <ToastProvider>
        <ConfirmProvider>
          <MyListingsView />
        </ConfirmProvider>
      </ToastProvider>
    </I18nProvider>,
  );
}

describe('MyListingsView — drafts and bulk actions', () => {
  beforeEach(() => {
    dealerRole.current = 'OWNER';
    getMyListings.mockReset();
    bulkListings.mockReset();
    window.history.replaceState(null, '', '/dashboard/listings');
  });

  it('a draft links to its edit form with "add photos and publish", never to the public page', async () => {
    getMyListings.mockResolvedValue(page([car(1, 'DRAFT')]));
    renderView();

    const row = await screen.findByTestId('listing-row-1');
    expect(within(row).getByText(az['status.draft'])).toBeInTheDocument();
    expect(within(row).getByRole('link', { name: az['dash.listing.publishDraft'] })).toHaveAttribute('href', '/dashboard/listings/1/edit');
    expect(within(row).getByRole('link', { name: /Kia M1/ })).toHaveAttribute('href', '/dashboard/listings/1/edit');
  });

  it('opens on the drafts tab from ?status=DRAFT', async () => {
    window.history.replaceState(null, '', '/dashboard/listings?status=DRAFT');
    getMyListings.mockResolvedValue(page([]));
    renderView();

    await waitFor(() => expect(getMyListings).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'DRAFT' })));
  });

  it('select two, mark sold: one request with both ids, failures listed by name with the reason', async () => {
    getMyListings.mockResolvedValue(page([car(1, 'ACTIVE'), car(2, 'PENDING_REVIEW'), car(3, 'ACTIVE')]));
    bulkListings.mockResolvedValue({
      okCount: 1, failedCount: 1,
      results: [{ id: 1, ok: true }, { id: 2, ok: false, errorCode: 'listing.bulk_not_applicable' }],
    });
    const user = userEvent.setup();
    renderView();

    await user.click(await screen.findByLabelText('Seç: Kia M1 2020'));
    await user.click(screen.getByLabelText('Seç: Kia M2 2020'));
    expect(screen.getByTestId('bulk-bar')).toHaveTextContent('2 seçildi');
    await user.click(within(screen.getByTestId('bulk-bar')).getByRole('button', { name: az['dash.bulk.markSold'] }));

    expect(bulkListings).toHaveBeenCalledWith({ action: 'MARK_SOLD', ids: [1, 2], price: undefined });
    expect(await screen.findByTestId('bulk-failures')).toHaveTextContent('Kia M2 2020: Bu əməliyyat elanın indiki statusuna uyğun deyil.');
  });

  it('select all picks the whole page; delete asks first', async () => {
    getMyListings.mockResolvedValue(page([car(1, 'ACTIVE'), car(2, 'ACTIVE')]));
    bulkListings.mockResolvedValue({ okCount: 2, failedCount: 0, results: [{ id: 1, ok: true }, { id: 2, ok: true }] });
    const user = userEvent.setup();
    renderView();

    await user.click(await screen.findByLabelText(az['dash.bulk.selectAll']));
    await user.click(within(screen.getByTestId('bulk-bar')).getByRole('button', { name: az['dash.bulk.delete'] }));
    expect(bulkListings).not.toHaveBeenCalled();
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: az['action.delete'] }));

    expect(bulkListings).toHaveBeenCalledWith({ action: 'DELETE', ids: [1, 2], price: undefined });
  });

  it('change price: old → new for each before applying; below zero cannot be applied', async () => {
    getMyListings.mockResolvedValue(page([car(1, 'ACTIVE', 32500)]));
    bulkListings.mockResolvedValue({ okCount: 1, failedCount: 0, results: [{ id: 1, ok: true, newPrice: 30875 }] });
    const user = userEvent.setup();
    renderView();

    await user.click(await screen.findByLabelText('Seç: Kia M1 2020'));
    await user.click(within(screen.getByTestId('bulk-bar')).getByRole('button', { name: az['dash.bulk.changePrice'] }));
    await user.type(screen.getByLabelText(az['dash.bulk.priceValue']), '-5');
    expect(screen.getByTestId('bulk-price-preview')).toHaveTextContent('→');
    expect(screen.getByText(az['dash.bulk.priceReview'])).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: az['dash.bulk.apply'] }));

    expect(bulkListings).toHaveBeenCalledWith({ action: 'CHANGE_PRICE', ids: [1], price: { mode: 'PERCENT', value: -5 } });
  });
});

describe('MyListingsView — team', () => {
  beforeEach(() => {
    getMyListings.mockReset();
    window.history.replaceState(null, '', '/dashboard/listings');
  });

  it('STAFF gets no bulk selection; the creator is named when the salon has a team', async () => {
    dealerRole.current = 'STAFF';
    getMyListings.mockResolvedValue(page([{ ...car(1, 'ACTIVE'), createdByName: 'Rauf Satıcı' } as Car]));
    renderView();

    expect(await screen.findByTestId('created-by-1')).toHaveTextContent('Yaradan: Rauf Satıcı');
    expect(screen.queryByLabelText(az['dash.bulk.selectAll'])).toBeNull();
    expect(screen.queryByLabelText('Seç: Kia M1 2020')).toBeNull();
  });
});

describe('previewPrice', () => {
  it('rounds like the server', () => {
    expect(previewPrice(32500, 'PERCENT', -5)).toBe(30875);
    expect(previewPrice(999, 'PERCENT', 0.05)).toBe(999);
    expect(previewPrice(1000, 'AMOUNT', -1000)).toBe(0);
  });
});
