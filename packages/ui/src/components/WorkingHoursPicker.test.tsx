import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { WorkingHoursPicker, type WorkingHoursPickerProps } from './WorkingHoursPicker';

const LABELS = {
  from: 'From',
  to: 'To',
  select: 'Select',
  days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
};

function ControlledPicker(props: Partial<WorkingHoursPickerProps> & { onValue?: (v: string) => void }) {
  const { onValue, value: initialValue, ...rest } = props;
  const [value, setValue] = useState(initialValue ?? '');
  return (
    <WorkingHoursPicker
      value={value}
      onChange={(v) => {
        setValue(v);
        onValue?.(v);
      }}
      labels={LABELS}
      {...rest}
    />
  );
}

describe('WorkingHoursPicker', () => {
  it('does not commit a value until days and both times are chosen', async () => {
    const user = userEvent.setup();
    const onValue = vi.fn();
    render(<ControlledPicker onValue={onValue} />);

    await user.click(screen.getByRole('button', { name: 'Mon' }));
    expect(onValue).toHaveBeenLastCalledWith('');

    await user.selectOptions(screen.getByLabelText('From'), '09:00');
    expect(onValue).toHaveBeenLastCalledWith('');

    await user.selectOptions(screen.getByLabelText('To'), '18:00');
    expect(onValue).toHaveBeenLastCalledWith('Mon | 09:00 - 18:00');
  });

  it('collapses a contiguous day run into a "First-Last" range', async () => {
    const user = userEvent.setup();
    const onValue = vi.fn();
    render(<ControlledPicker onValue={onValue} />);

    for (const day of ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']) {
      await user.click(screen.getByRole('button', { name: day }));
    }
    await user.selectOptions(screen.getByLabelText('From'), '09:00');
    await user.selectOptions(screen.getByLabelText('To'), '18:00');

    expect(onValue).toHaveBeenLastCalledWith('Mon-Fri | 09:00 - 18:00');
  });

  it('keeps non-contiguous days as a comma-separated list, in week order regardless of click order', async () => {
    const user = userEvent.setup();
    const onValue = vi.fn();
    render(<ControlledPicker onValue={onValue} />);

    // Click Friday before Monday — the composed value must still read Mon, then Fri.
    await user.click(screen.getByRole('button', { name: 'Fri' }));
    await user.click(screen.getByRole('button', { name: 'Mon' }));
    await user.selectOptions(screen.getByLabelText('From'), '10:00');
    await user.selectOptions(screen.getByLabelText('To'), '14:00');

    expect(onValue).toHaveBeenLastCalledWith('Mon, Fri | 10:00 - 14:00');
  });

  it('parses an existing "<days> | HH:MM - HH:MM" value back into active day chips and times', () => {
    render(<ControlledPicker value="Mon-Fri | 09:00 - 18:00" />);

    expect(screen.getByRole('button', { name: 'Mon' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Wed' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Fri' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Sat' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByLabelText('From')).toHaveValue('09:00');
    expect(screen.getByLabelText('To')).toHaveValue('18:00');
  });

  it('reads a legacy "HH:MM - HH:MM" value (written before day selection existed) with no days pre-selected', () => {
    render(<ControlledPicker value="09:00 - 18:00" />);

    for (const day of LABELS.days) {
      expect(screen.getByRole('button', { name: day })).toHaveAttribute('aria-pressed', 'false');
    }
    expect(screen.getByLabelText('From')).toHaveValue('09:00');
    expect(screen.getByLabelText('To')).toHaveValue('18:00');
  });

  it('clears the value when a day is toggled back off', async () => {
    const user = userEvent.setup();
    const onValue = vi.fn();
    render(<ControlledPicker value="Mon | 09:00 - 18:00" onValue={onValue} />);

    await user.click(screen.getByRole('button', { name: 'Mon' }));

    expect(onValue).toHaveBeenLastCalledWith('');
    expect(screen.getByRole('button', { name: 'Mon' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('disables day buttons and time selects when disabled', () => {
    render(<ControlledPicker value="Mon | 09:00 - 18:00" disabled />);

    expect(screen.getByRole('button', { name: 'Mon' })).toBeDisabled();
    expect(screen.getByLabelText('From')).toBeDisabled();
    expect(screen.getByLabelText('To')).toBeDisabled();
  });
});
