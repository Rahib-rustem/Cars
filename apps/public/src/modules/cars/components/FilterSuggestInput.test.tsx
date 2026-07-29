import { useState } from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { FilterSuggestInput } from './FilterSuggestInput';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import az from '@cars/shared/i18n/translations/az';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
}));

const { searchMakes, groupedMakes, modelsForMake } = vi.hoisted(() => ({
  searchMakes: vi.fn(),
  groupedMakes: vi.fn(),
  modelsForMake: vi.fn(),
}));

vi.mock('@/modules/dashboard/services/vehicleCatalogApi', () => ({
  vehicleCatalogApi: { searchMakes, groupedMakes, modelsForMake },
}));

/** Mirrors real usage: value is controlled, so pick()/clear() actually flow back into props
 * instead of fighting the "resolve icon from outside" effect, which re-derives from `value`. */
function ControlledFilterSuggestInput(
  props: Partial<React.ComponentProps<typeof FilterSuggestInput>> & { onPick?: (v: string) => void },
) {
  const { onPick, ...rest } = props;
  const [value, setValue] = useState(props.value ?? '');
  return (
    <FilterSuggestInput
      placeholder="Marka"
      mode="make"
      {...rest}
      value={value}
      onChange={(v) => {
        setValue(v);
        onPick?.(v);
      }}
    />
  );
}

function renderInput(props: Partial<React.ComponentProps<typeof FilterSuggestInput>> = {}) {
  const onPick = vi.fn();
  render(
    <I18nProvider initialDictionary={az}>
      <ControlledFilterSuggestInput {...props} onPick={onPick} />
    </I18nProvider>,
  );
  return { onChange: onPick };
}

describe('FilterSuggestInput', () => {
  beforeEach(() => {
    searchMakes.mockReset();
    groupedMakes.mockReset();
    modelsForMake.mockReset();
    searchMakes.mockResolvedValue({ data: [] });
    groupedMakes.mockResolvedValue({ data: { popular: [], other: [] } });
  });

  it('resolves and shows the logo icon for a value prefilled from outside a pick', async () => {
    searchMakes.mockResolvedValue({
      data: [{ id: '1', name: 'Toyota', logoUrl: '/logos/toyota.png' }],
    });

    renderInput({ value: 'Toyota' });

    await waitFor(() => {
      const icon = screen.getByRole('combobox').parentElement?.querySelector('img');
      expect(icon).toHaveAttribute('src', '/logos/toyota.png');
    });
  });

  it('shows a clear (X) button once there is a value, and clearing resets the field', async () => {
    const user = userEvent.setup();
    const { onChange } = renderInput({ value: 'Toyota' });

    const resetButton = await screen.findByRole('button', { name: az['action.reset'] });
    await user.click(resetButton);

    expect(onChange).toHaveBeenCalledWith('');
  });

  it('does not show a clear button when the field is empty', () => {
    renderInput({ value: '' });
    expect(screen.queryByRole('button', { name: az['action.reset'] })).not.toBeInTheDocument();
  });

  it('picking a make suggestion fills the value and its logo', async () => {
    groupedMakes.mockResolvedValue({
      data: {
        popular: [{ id: '2', name: 'BMW', logoUrl: '/logos/bmw.png' }],
        other: [],
      },
    });
    const user = userEvent.setup();
    const { onChange } = renderInput();

    await user.click(screen.getByRole('combobox'));
    const option = await screen.findByRole('option', { name: 'BMW' });
    await user.click(within(option).getByText('BMW'));

    expect(onChange).toHaveBeenCalledWith('BMW');
    await waitFor(() => {
      const icon = screen.getByRole('combobox').parentElement?.querySelector('img');
      expect(icon).toHaveAttribute('src', '/logos/bmw.png');
    });
  });

  it('model mode requests models scoped to the given makeId', async () => {
    modelsForMake.mockResolvedValue({ data: [{ id: 'm1', name: 'Camry' }] });
    const user = userEvent.setup();
    renderInput({ mode: 'model', makeId: '1', placeholder: 'Model' });

    await user.click(screen.getByRole('combobox'));
    await waitFor(() => expect(modelsForMake).toHaveBeenCalledWith('1', '', 200));
    expect(await screen.findByRole('option', { name: 'Camry' })).toBeInTheDocument();
  });
});
