import type { ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { ConfirmProvider, ToastProvider } from '@cars/ui/overlays';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { ReplyTemplatesView } from './ReplyTemplatesView';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn(), push: vi.fn() }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock('next/link', () => ({
  default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a>,
}));

const api = vi.hoisted(() => ({
  getReplyTemplates: vi.fn(),
  createReplyTemplate: vi.fn(),
  updateReplyTemplate: vi.fn(),
  deleteReplyTemplate: vi.fn(),
}));
vi.mock('../services/dashboardApi', () => ({ dashboardApi: api }));

function renderView() {
  return render(
    <I18nProvider initialDictionary={az}>
      <ToastProvider>
        <ConfirmProvider>
          <ReplyTemplatesView />
        </ConfirmProvider>
      </ToastProvider>
    </I18nProvider>,
  );
}

describe('ReplyTemplatesView', () => {
  beforeEach(() => Object.values(api).forEach((f) => f.mockReset()));

  it('empty: a sample fills the editor, saving creates it', async () => {
    api.getReplyTemplates.mockResolvedValue([]);
    api.createReplyTemplate.mockImplementation((d: object) => Promise.resolve({ id: 1, sortOrder: 0, ...d }));
    const user = userEvent.setup();
    renderView();

    await user.click(await screen.findByRole('button', { name: az['dash.tpl.sample.available.title'] }));
    await user.click(screen.getByRole('button', { name: az['dash.tpl.save'] }));

    expect(api.createReplyTemplate).toHaveBeenCalledWith({
      title: az['dash.tpl.sample.available.title'],
      body: az['dash.tpl.sample.available.body'],
    });
    expect(await screen.findByTestId('template-1')).toBeInTheDocument();
  });

  it('20 templates: "add" is off', async () => {
    api.getReplyTemplates.mockResolvedValue(Array.from({ length: 20 }, (_, i) => ({ id: i + 1, title: `T${i}`, body: 'b', sortOrder: i })));
    renderView();
    expect(await screen.findByText('20 / 20')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: az['dash.tpl.add'] })).toBeDisabled();
  });

  it('delete asks first', async () => {
    api.getReplyTemplates.mockResolvedValue([{ id: 3, title: 'Ünvan', body: 'Bakı', sortOrder: 0 }]);
    api.deleteReplyTemplate.mockResolvedValue(undefined);
    const user = userEvent.setup();
    renderView();

    await user.click(await screen.findByRole('button', { name: `${az['dash.tpl.delete']}: Ünvan` }));
    expect(api.deleteReplyTemplate).not.toHaveBeenCalled();
    await user.click(await screen.findByRole('button', { name: az['dash.tpl.delete'] }));

    expect(api.deleteReplyTemplate).toHaveBeenCalledWith(3);
  });
});
