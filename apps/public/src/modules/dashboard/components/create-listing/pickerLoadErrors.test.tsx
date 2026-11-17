import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { MakePicker } from './MakePicker';
import { ModelPickerPanel } from './ModelPickerPanel';

// 2026-11-17, a real salon on dev: the make search failed for a moment and the form said
// «Nəticə tapılmadı» for «Mitsubishi» — the dealer is told the make does not exist. A failed
// request now says so, logs the cause and offers a retry.
const api = vi.hoisted(() => ({
  groupedMakes: vi.fn(),
  searchMakes: vi.fn(),
  pickerModelsForMake: vi.fn(),
}));
vi.mock('../../services/vehicleCatalogApi', () => ({ vehicleCatalogApi: api }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn(), push: vi.fn() }),
  usePathname: () => '/',
}));

const mitsubishi = { id: '6', name: 'Mitsubishi', logoUrl: null, modelCount: 94, popular: false };
const grouped = { data: { popular: [mitsubishi], other: [] } };
const wrap = (ui: React.ReactElement) => render(<I18nProvider initialDictionary={az}>{ui}</I18nProvider>);

describe('make picker load errors', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('a failed search says the list did not load — never «no results» — and retry finds the make', async () => {
    api.groupedMakes.mockResolvedValue(grouped);
    api.searchMakes.mockRejectedValueOnce(new Error('Network Error')).mockResolvedValueOnce({ data: [mitsubishi] });
    wrap(<MakePicker value="" makeId="" onSelect={() => {}} embedded />);
    fireEvent.change(screen.getByPlaceholderText(az['listing.make.search']), { target: { value: 'Mitsubishi' } });

    expect(await screen.findByText(az['listing.picker.loadFailed'])).toBeInTheDocument();
    expect(screen.queryByText(az['common.noResults'])).not.toBeInTheDocument();
    expect(console.error).toHaveBeenCalledWith('[make-picker] searching makes failed', expect.any(Error));

    fireEvent.click(screen.getByRole('button', { name: az['action.retry'] }));
    expect(await screen.findByRole('button', { name: /Mitsubishi/ })).toBeInTheDocument();
    expect(screen.queryByText(az['listing.picker.loadFailed'])).not.toBeInTheDocument();
  });

  it('a search that really matches nothing still says «no results»', async () => {
    api.groupedMakes.mockResolvedValue(grouped);
    api.searchMakes.mockResolvedValue({ data: [] });
    wrap(<MakePicker value="" makeId="" onSelect={() => {}} embedded />);
    fireEvent.change(screen.getByPlaceholderText(az['listing.make.search']), { target: { value: 'Zzz' } });
    expect(await screen.findByText(az['common.noResults'])).toBeInTheDocument();
    expect(screen.queryByText(az['listing.picker.loadFailed'])).not.toBeInTheDocument();
  });

  it('a failed make list no longer spins forever: error, then retry loads it', async () => {
    api.groupedMakes.mockRejectedValueOnce(new Error('500')).mockResolvedValueOnce(grouped);
    wrap(<MakePicker value="" makeId="" onSelect={() => {}} embedded />);
    expect(await screen.findByText(az['listing.picker.loadFailed'])).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: az['action.retry'] }));
    expect(await screen.findByRole('button', { name: /Mitsubishi/ })).toBeInTheDocument();
  });
});

describe('model picker load errors', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('a failed model list says so and retry loads it', async () => {
    // the panel asks once on mount and once more from its debounced search: both fail
    api.pickerModelsForMake
      .mockRejectedValueOnce(new Error('Network Error'))
      .mockRejectedValueOnce(new Error('Network Error'))
      .mockResolvedValue({ data: [{ id: 'm1', name: 'Outlander', suggested: true }] });
    wrap(<ModelPickerPanel makeId="6" makeName="Mitsubishi" value="" modelId="" onSelect={() => {}} embedded />);
    expect(await screen.findByText(az['listing.picker.loadFailed'])).toBeInTheDocument();
    expect(screen.queryByText(az['common.noResults'])).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: az['action.retry'] }));
    await waitFor(() => expect(screen.getByRole('button', { name: /Outlander/ })).toBeInTheDocument());
  });
});
