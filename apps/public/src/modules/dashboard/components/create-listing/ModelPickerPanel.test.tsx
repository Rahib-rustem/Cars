import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { ModelPickerPanel } from './ModelPickerPanel';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
}));

const { pickerModelsForMake } = vi.hoisted(() => ({ pickerModelsForMake: vi.fn() }));
vi.mock('../../services/vehicleCatalogApi', () => ({ vehicleCatalogApi: { pickerModelsForMake } }));

const list = [
  { id: 'group-1', name: 'C-Class', series: true, suggested: true },
  { id: 'group-2', name: 'E-Class', series: true, suggested: true },
];

// 2026-11-16: a model inside a named group is offered only as the group, so «C 300» found nothing.
// The backend now finds the group through its member; the chip says which member matched.
describe('ModelPickerPanel — searching a model inside a group', () => {
  it('«C 300» shows C-Class with "C 300 4MATIC bu qrupdadır"; picking it picks the group', async () => {
    pickerModelsForMake.mockImplementation(async (_make: string, q?: string) => ({
      data: q ? [{ ...list[0], matchedModel: 'C 300 4MATIC' }] : list,
    }));
    const onSelect = vi.fn();
    render(
      <I18nProvider initialDictionary={az}>
        <ModelPickerPanel makeId="4" makeName="Mercedes" value="" modelId="" onSelect={onSelect} />
      </I18nProvider>,
    );
    await screen.findByText('E-Class');
    // no search yet — no "bu qrupdadır" line on any chip
    expect(screen.queryByText(/bu qrupdadır/)).toBeNull();

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'C 300' } });
    await waitFor(() => expect(pickerModelsForMake).toHaveBeenLastCalledWith('4', 'C 300'));
    expect(await screen.findByText('C 300 4MATIC bu qrupdadır')).toBeTruthy();
    expect(screen.queryByText('E-Class')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /C-Class/ }));
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'group-1', name: 'C-Class' }));
  });

  it('the full list answering after a search does not overwrite the search result (2026-11-16)', async () => {
    let answerFullList: (v: { data: typeof list }) => void = () => {};
    pickerModelsForMake.mockImplementation((_make: string, q?: string) => (q
      ? Promise.resolve({ data: [{ ...list[0], matchedModel: 'C 300 4MATIC' }] })
      // the make's full list is slow — it answers only after the search
      : new Promise((resolve) => { answerFullList = resolve; })));
    render(
      <I18nProvider initialDictionary={az}>
        <ModelPickerPanel makeId="4" makeName="Mercedes" value="" modelId="" onSelect={vi.fn()} />
      </I18nProvider>,
    );
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'C 300' } });
    expect(await screen.findByText('C 300 4MATIC bu qrupdadır')).toBeTruthy();

    answerFullList({ data: list });
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.getByText('C 300 4MATIC bu qrupdadır')).toBeTruthy();
    expect(screen.queryByText('E-Class')).toBeNull();
  });
});
