import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ConnectedRange } from './PrimaryFilterFields';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import az from '@cars/shared/i18n/translations/az';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
}));

function ControlledConnectedRange(
  props: Partial<React.ComponentProps<typeof ConnectedRange>> & {
    onFromPick?: (v: string) => void;
    onToPick?: (v: string) => void;
  },
) {
  const { onFromPick, onToPick, ...rest } = props;
  const [fromValue, setFromValue] = useState(props.fromValue ?? '');
  const [toValue, setToValue] = useState(props.toValue ?? '');
  return (
    <ConnectedRange
      groupLabel="Range"
      fromPlaceholder="From"
      toPlaceholder="To"
      {...rest}
      fromValue={fromValue}
      toValue={toValue}
      onFromChange={(v) => {
        setFromValue(v);
        onFromPick?.(v);
      }}
      onToChange={(v) => {
        setToValue(v);
        onToPick?.(v);
      }}
    />
  );
}

function renderRange(props: Partial<React.ComponentProps<typeof ConnectedRange>> = {}) {
  render(
    <I18nProvider initialDictionary={az}>
      <ControlledConnectedRange {...props} />
    </I18nProvider>,
  );
}

describe('ConnectedRange with variant="year"', () => {
  it('lets a year be typed freely, even one outside the dropdown list floor', async () => {
    const user = userEvent.setup();
    renderRange({ variant: 'year' });

    const fromInput = screen.getByRole('combobox', { name: 'From' });
    await user.type(fromInput, '1965');

    expect(fromInput).toHaveValue('1965');
  });

  it('strips non-digit characters and caps input at 4 digits', async () => {
    const user = userEvent.setup();
    renderRange({ variant: 'year' });

    const fromInput = screen.getByRole('combobox', { name: 'From' });
    await user.type(fromInput, '20ab25xy99');

    expect(fromInput).toHaveValue('2025');
  });

  it('narrows the dropdown to years starting with what has been typed, and picking one fills the field', async () => {
    const user = userEvent.setup();
    renderRange({ variant: 'year' });

    const fromInput = screen.getByRole('combobox', { name: 'From' });
    await user.type(fromInput, '199');

    const options = screen.getAllByRole('option');
    expect(options.length).toBeGreaterThan(0);
    for (const option of options) {
      expect(option.textContent).toMatch(/^199/);
    }

    await user.click(screen.getByRole('button', { name: '1999' }));
    expect(fromInput).toHaveValue('1999');
  });

  it('opens the full year list via the dropdown chevron without typing anything', async () => {
    const user = userEvent.setup();
    renderRange({ variant: 'year' });

    // The chevron button shares its label with the field it belongs to.
    await user.click(screen.getAllByRole('button', { name: 'From' })[0]);

    expect(screen.getAllByRole('option').length).toBeGreaterThan(1);
  });

  it('keeps the "to" field independent of the "from" field', async () => {
    const user = userEvent.setup();
    renderRange({ variant: 'year' });

    await user.type(screen.getByRole('combobox', { name: 'From' }), '2010');
    await user.type(screen.getByRole('combobox', { name: 'To' }), '2020');

    expect(screen.getByRole('combobox', { name: 'From' })).toHaveValue('2010');
    expect(screen.getByRole('combobox', { name: 'To' })).toHaveValue('2020');
  });
});

describe('ConnectedRange default (number) variant', () => {
  it('has no combobox role or dropdown — plain numeric typing, unaffected by the year variant', async () => {
    const user = userEvent.setup();
    renderRange();

    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    const fromInput = screen.getByLabelText('From');

    await user.type(fromInput, '15000');
    expect(fromInput).toHaveValue(15000);
    expect(screen.queryAllByRole('option')).toHaveLength(0);
  });
});
