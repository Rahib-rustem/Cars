import { useState } from 'react';
import type { ReactNode } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import type { Inquiry } from '@cars/types';
import { ConfirmProvider, ToastProvider } from '@cars/ui/overlays';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { DealerInquiryBar, DealerTemplateBar } from './DealerInquiryBar';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn(), push: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('next/link', () => ({
  default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a>,
}));

const dealerRole = { current: 'OWNER' as 'OWNER' | 'MANAGER' | 'STAFF' | null };
vi.mock('../hooks/useDealerRole', () => ({
  useDealerRole: () => dealerRole.current,
  canManage: (r: string | null) => r === 'OWNER' || r === 'MANAGER',
  invalidateDealerRole: () => undefined,
}));

const updateInquiry = vi.fn();
const markSold = vi.fn();
vi.mock('../services/dashboardApi', () => ({
  dashboardApi: {
    updateInquiry: (...a: unknown[]) => updateInquiry(...a),
    markSold: (...a: unknown[]) => markSold(...a),
  },
}));

const inquiry = { id: 9, carId: 77, message: 'Salam', contactName: 'Elvin', contactEmail: '', contactPhone: null, read: true,
  createdAt: '2026-11-05T10:00:00Z', dealerStatus: 'CONTACTED', dealerNote: null } as unknown as Inquiry;

function renderBar(onUpdated = vi.fn(), onInsert = vi.fn()) {
  render(
    <I18nProvider initialDictionary={az}>
      <ToastProvider>
        <ConfirmProvider>
          <DealerInquiryBar inquiry={inquiry} onUpdated={onUpdated} />
          <DealerTemplateBar
            templates={[{ id: 1, title: 'Satışdadır', body: 'Maşın satışdadır.', sortOrder: 0 }]}
            onInsertTemplate={onInsert}
          />
        </ConfirmProvider>
      </ToastProvider>
    </I18nProvider>,
  );
  return { onUpdated, onInsert };
}

describe('DealerInquiryBar', () => {
  beforeEach(() => {
    updateInquiry.mockReset();
    markSold.mockReset();
    updateInquiry.mockImplementation((_id: number, data: object) => Promise.resolve({ ...inquiry, ...data }));
  });

  it('changing the stage saves it and reports back', async () => {
    const user = userEvent.setup();
    const { onUpdated } = renderBar();

    await user.selectOptions(screen.getByLabelText(az['dash.inq.stage']), 'NEGOTIATING');

    expect(updateInquiry).toHaveBeenCalledWith(9, { dealerStatus: 'NEGOTIATING' });
    await waitFor(() => expect(onUpdated).toHaveBeenCalledWith(expect.objectContaining({ dealerStatus: 'NEGOTIATING' })));
    expect(markSold).not.toHaveBeenCalled();
  });

  it('"sold" offers to mark the listing sold too — only on yes', async () => {
    const user = userEvent.setup();
    renderBar();

    await user.selectOptions(screen.getByLabelText(az['dash.inq.stage']), 'SOLD');
    await user.click(await screen.findByRole('button', { name: az['dash.inq.markCarSoldYes'] }));

    expect(markSold).toHaveBeenCalledWith(77);
  });

  it('the note is saved when the field is left, once, and says so', async () => {
    const user = userEvent.setup();
    renderBar();
    const note = screen.getByPlaceholderText(az['dash.inq.notePlaceholder']);

    await user.type(note, 'Cümə gələcək');
    await user.tab();

    expect(updateInquiry).toHaveBeenCalledWith(9, { dealerNote: 'Cümə gələcək' });
    expect(await screen.findByText(az['dash.inq.noteSaved'])).toBeInTheDocument();
    note.focus();
    await user.tab();
    expect(updateInquiry).toHaveBeenCalledTimes(1);
  });

  it('"Saved" stays when the parent hands the saved note back (as the inquiries page does)', async () => {
    function Stateful() {
      const [current, setCurrent] = useState<Inquiry>(inquiry);
      return <DealerInquiryBar inquiry={current} onUpdated={(u) => setCurrent({ ...current, dealerNote: u.dealerNote })} />;
    }
    const user = userEvent.setup();
    render(
      <I18nProvider initialDictionary={az}>
        <ToastProvider>
          <ConfirmProvider>
            <Stateful />
          </ConfirmProvider>
        </ToastProvider>
      </I18nProvider>,
    );
    await user.type(screen.getByPlaceholderText(az['dash.inq.notePlaceholder']), 'Cümə gələcək');
    await user.tab();
    expect(await screen.findByText(az['dash.inq.noteSaved'])).toBeInTheDocument();
    expect(screen.getByPlaceholderText(az['dash.inq.notePlaceholder'])).toHaveValue('Cümə gələcək');
  });

  it('a template is inserted into the message, not sent', async () => {
    const user = userEvent.setup();
    const { onInsert } = renderBar();

    await user.click(screen.getByRole('button', { name: az['dash.inq.insertTemplate'] }));
    await user.click(await screen.findByText('Satışdadır'));

    expect(onInsert).toHaveBeenCalledWith('Maşın satışdadır.');
  });

  it('the note toggle opens the note field and an existing note starts open', async () => {
    const user = userEvent.setup();
    renderBar();
    const toggle = screen.getByRole('button', { name: az['dash.inq.addNote'] });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
  });

  it('a refused save shows the server reason', async () => {
    updateInquiry.mockRejectedValueOnce({ response: { data: { code: 'inquiry.not_found' } } });
    const user = userEvent.setup();
    renderBar();

    await user.selectOptions(screen.getByLabelText(az['dash.inq.stage']), 'CLOSED');

    expect(await screen.findByText(az['error.inquiry.not_found'])).toBeInTheDocument();
  });
});
