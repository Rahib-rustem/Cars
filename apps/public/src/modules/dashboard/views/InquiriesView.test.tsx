import type { ReactNode } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { InquiriesView } from './InquiriesView';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn(), push: vi.fn() }),
  usePathname: () => '/dashboard/inquiries',
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('next/link', () => ({
  default: ({ children, href, className }: { children: ReactNode; href: string; className?: string }) => (
    <a href={href} className={className}>{children}</a>
  ),
}));

const api = vi.hoisted(() => ({
  getInquiryStatusCounts: vi.fn(),
  getReplyTemplates: vi.fn(),
  getMyInquiries: vi.fn(),
}));
vi.mock('../services/dashboardApi', () => ({ dashboardApi: api }));

const buyerApi = vi.hoisted(() => ({ getBuyerInquiries: vi.fn() }));
vi.mock('@/modules/account/services/inquiriesApi', () => ({ inquiriesApi: buyerApi }));

const emptyPage = (totalElements = 0) => ({
  content: [], empty: totalElements === 0, totalElements, totalPages: totalElements ? 1 : 0, number: 0, size: 1,
});

function renderView() {
  return render(
    <I18nProvider initialDictionary={az}>
      <InquiriesView />
    </I18nProvider>,
  );
}

const sentLink = (count: number) => az['inquiry.inbox.sentLink'].replace('{{count}}', String(count));

describe('InquiriesView — the salon\'s single inbox', () => {
  beforeEach(() => {
    Object.values(api).forEach((f) => f.mockReset());
    buyerApi.getBuyerInquiries.mockReset();
    api.getInquiryStatusCounts.mockResolvedValue(null);
    api.getReplyTemplates.mockResolvedValue([]);
    api.getMyInquiries.mockResolvedValue(emptyPage());
  });

  it('links to the threads the salon opened as a buyer when there are some', async () => {
    buyerApi.getBuyerInquiries.mockResolvedValue(emptyPage(2));
    renderView();

    const link = await screen.findByRole('link', { name: new RegExp(sentLink(2).replace(/[()]/g, '\\$&')) });
    expect(link).toHaveAttribute('href', '/account/inquiries');
    expect(buyerApi.getBuyerInquiries).toHaveBeenCalledWith({ size: '1' });
  });

  it('shows no link when the salon has sent nothing as a buyer', async () => {
    buyerApi.getBuyerInquiries.mockResolvedValue(emptyPage(0));
    renderView();

    await waitFor(() => expect(buyerApi.getBuyerInquiries).toHaveBeenCalled());
    await waitFor(() => expect(api.getMyInquiries).toHaveBeenCalled());
    expect(screen.queryByRole('link', { name: /Alıcı kimi/ })).not.toBeInTheDocument();
  });

  it('keeps the inbox working when the sent count fails, and logs the cause', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const cause = new Error('network down');
    buyerApi.getBuyerInquiries.mockRejectedValue(cause);
    renderView();

    await waitFor(() => expect(warn).toHaveBeenCalledWith('Sent-inquiries count failed', cause));
    expect(screen.getByRole('heading', { name: az['dash.inquiries'] })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Alıcı kimi/ })).not.toBeInTheDocument();
    warn.mockRestore();
  });
});
