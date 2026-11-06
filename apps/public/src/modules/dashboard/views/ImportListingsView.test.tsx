import type { ReactNode } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import type { ImportPreview } from '@cars/types';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { ImportListingsView } from './ImportListingsView';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn(), push: vi.fn() }),
  usePathname: () => '/dashboard/import',
}));
vi.mock('next/link', () => ({
  default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a>,
}));

const api = vi.hoisted(() => ({
  downloadImportTemplate: vi.fn(),
  previewImport: vi.fn(),
  commitImport: vi.fn(),
}));
vi.mock('../services/dashboardApi', () => ({ dashboardApi: api }));

const saveBlob = vi.fn();
vi.mock('../utils/saveBlob', () => ({ saveBlob: (...a: unknown[]) => saveBlob(...a) }));

const mixed: ImportPreview = {
  previewToken: 'tok-1',
  okCount: 1,
  errorCount: 1,
  rows: [
    { row: 2, ok: true, summary: 'Hyundai Elantra 2021 · 21500 USD' },
    { row: 3, ok: false, errors: [{ column: 'marka', code: 'import.make_not_found', value: 'Hyundia', suggestion: 'Hyundai' }] },
  ],
};

function renderView() {
  return render(
    <I18nProvider initialDictionary={az}>
      <ImportListingsView />
    </I18nProvider>,
  );
}

const file = () => new File(['x'], 'elanlar.csv', { type: 'text/csv' });

describe('ImportListingsView', () => {
  beforeEach(() => {
    Object.values(api).forEach((f) => f.mockReset());
    saveBlob.mockReset();
  });

  it('downloads either template', async () => {
    api.downloadImportTemplate.mockResolvedValue(new Blob(['x']));
    const user = userEvent.setup();
    renderView();

    await user.click(screen.getByRole('button', { name: az['dash.import.templateCsv'] }));

    expect(api.downloadImportTemplate).toHaveBeenCalledWith('csv');
    expect(saveBlob).toHaveBeenCalledWith(expect.any(Blob), 'avtoline-elanlar.csv');
  });

  it('checks the file and shows every row: ready, or why not (with the closest catalog name)', async () => {
    api.previewImport.mockResolvedValue(mixed);
    const user = userEvent.setup();
    renderView();

    await user.upload(screen.getByLabelText(az['dash.import.choose']), file());

    expect(await screen.findByTestId('import-summary')).toHaveTextContent('1 elan hazırdır · 1 sətirdə xəta var');
    expect(within(screen.getByTestId('import-row-2')).getByText(/Hyundai Elantra 2021/)).toBeInTheDocument();
    expect(screen.getByTestId('import-row-3')).toHaveTextContent('Marka kataloqda tapılmadı: "Hyundia" — Bunu nəzərdə tutursunuz: Hyundai?');
  });

  it('creates drafts from the checked token and points to them', async () => {
    api.previewImport.mockResolvedValue(mixed);
    api.commitImport.mockResolvedValue({ createdCount: 1, failedCount: 0, rows: [{ row: 2, carId: 55 }] });
    const user = userEvent.setup();
    renderView();
    await user.upload(screen.getByLabelText(az['dash.import.choose']), file());

    await user.click(await screen.findByRole('button', { name: '1 qaralama yarat' }));

    expect(api.commitImport).toHaveBeenCalledWith('tok-1');
    expect(await screen.findByText(/1 qaralama yaradıldı/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: az['dash.import.goDrafts'] })).toHaveAttribute('href', '/dashboard/listings?status=DRAFT');
  });

  it('a file with no usable row: says so, nothing to create; the error rows download as CSV', async () => {
    api.previewImport.mockResolvedValue({ ...mixed, previewToken: null, okCount: 0, rows: [mixed.rows[1]] });
    const user = userEvent.setup();
    renderView();
    await user.upload(screen.getByLabelText(az['dash.import.choose']), file());

    expect(await screen.findByText(az['dash.import.noUsable'])).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /qaralama yarat/ })).toBeNull();
    await user.click(screen.getByRole('button', { name: az['dash.import.downloadErrors'] }));
    expect(saveBlob).toHaveBeenCalledWith(expect.any(Blob), 'xetalar.csv');
  });

  it('a refused file shows the real reason (which columns are missing)', async () => {
    api.previewImport.mockRejectedValue({ response: { data: { code: 'import.header_missing', params: { columns: 'qiymet, valyuta' } } } });
    const user = userEvent.setup();
    renderView();

    await user.upload(screen.getByLabelText(az['dash.import.choose']), file());

    expect(await screen.findByRole('alert')).toHaveTextContent('Məcburi sütunlar yoxdur: qiymet, valyuta');
  });

  it('an expired check on create keeps the table and explains', async () => {
    api.previewImport.mockResolvedValue(mixed);
    api.commitImport.mockRejectedValue({ response: { data: { code: 'import.preview_expired' } } });
    const user = userEvent.setup();
    renderView();
    await user.upload(screen.getByLabelText(az['dash.import.choose']), file());

    await user.click(await screen.findByRole('button', { name: '1 qaralama yarat' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('30 dəqiqə');
    expect(screen.getByTestId('import-row-2')).toBeInTheDocument();
  });
});
