import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { WorkingHoursPicker, type WorkingHoursPickerProps } from './WorkingHoursPicker';

const LABELS = {
  from: 'From',
  to: 'To',
  select: 'Select',
  dayFrom: 'Start day',
  dayTo: 'End day',
  everyDay: 'Every day',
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
  it('does not commit a value until a day range and both times are chosen', async () => {
    const user = userEvent.setup();
    const onValue = vi.fn();
    render(<ControlledPicker onValue={onValue} />);

    await user.selectOptions(screen.getByLabelText('Start day'), 'Mon');
    expect(onValue).toHaveBeenLastCalledWith('');

    await user.selectOptions(screen.getByLabelText('End day'), 'Fri');
    expect(onValue).toHaveBeenLastCalledWith('');

    await user.selectOptions(screen.getByLabelText('From'), '09:00');
    expect(onValue).toHaveBeenLastCalledWith('');

    await user.selectOptions(screen.getByLabelText('To'), '18:00');
    expect(onValue).toHaveBeenLastCalledWith('Mon → Fri | 09:00 - 18:00');
  });

  it('commits a single day (start == end) without an arrow', async () => {
    const user = userEvent.setup();
    const onValue = vi.fn();
    render(<ControlledPicker onValue={onValue} />);

    await user.selectOptions(screen.getByLabelText('Start day'), 'Sat');
    await user.selectOptions(screen.getByLabelText('End day'), 'Sat');
    await user.selectOptions(screen.getByLabelText('From'), '10:00');
    await user.selectOptions(screen.getByLabelText('To'), '14:00');

    expect(onValue).toHaveBeenLastCalledWith('Sat | 10:00 - 14:00');
  });

  it('bumps the end day forward if it would otherwise land before the new start day', async () => {
    const user = userEvent.setup();
    const onValue = vi.fn();
    render(<ControlledPicker onValue={onValue} />);

    await user.selectOptions(screen.getByLabelText('Start day'), 'Mon');
    await user.selectOptions(screen.getByLabelText('End day'), 'Wed');
    // Moving start past the current end must not leave an invalid Wed->Fri-before-Mon state.
    await user.selectOptions(screen.getByLabelText('Start day'), 'Fri');

    expect(screen.getByLabelText('End day')).toHaveValue('4'); // Fri's index

    await user.selectOptions(screen.getByLabelText('From'), '09:00');
    await user.selectOptions(screen.getByLabelText('To'), '18:00');
    expect(onValue).toHaveBeenLastCalledWith('Fri | 09:00 - 18:00');
  });

  it('disables end-day options earlier in the week than the selected start day', async () => {
    const user = userEvent.setup();
    render(<ControlledPicker />);

    await user.selectOptions(screen.getByLabelText('Start day'), 'Wed');

    const endDaySelect = screen.getByLabelText('End day') as HTMLSelectElement;
    const monOption = Array.from(endDaySelect.options).find((o) => o.text === 'Mon')!;
    const friOption = Array.from(endDaySelect.options).find((o) => o.text === 'Fri')!;
    expect(monOption.disabled).toBe(true);
    expect(friOption.disabled).toBe(false);
  });

  it('parses an existing "<days> | HH:MM - HH:MM" contiguous range back into the two day selects and times', () => {
    render(<ControlledPicker value="Mon → Fri | 09:00 - 18:00" />);

    expect(screen.getByLabelText('Start day')).toHaveValue('0');
    expect(screen.getByLabelText('End day')).toHaveValue('4');
    expect(screen.getByLabelText('From')).toHaveValue('09:00');
    expect(screen.getByLabelText('To')).toHaveValue('18:00');
  });

  it('collapses a non-contiguous legacy value to its overall span (two selects can only express one range)', () => {
    const fullNameLabels = {
      from: 'From',
      to: 'To',
      select: 'Select',
      dayFrom: 'Start day',
      dayTo: 'End day',
      everyDay: 'Every day',
      days: ['Bazar ertəsi', 'Çərşənbə axşamı', 'Çərşənbə', 'Cümə axşamı', 'Cümə', 'Şənbə', 'Bazar'],
    };
    render(<ControlledPicker value="B.e, C | 09:00 - 18:00" labels={fullNameLabels} />);

    // "B.e" (Mon, index 0) and "C" (Fri, index 4) legacy-abbreviation values span Mon..Fri.
    expect(screen.getByLabelText('Start day')).toHaveValue('0');
    expect(screen.getByLabelText('End day')).toHaveValue('4');
  });

  it('reads a legacy "HH:MM - HH:MM" value (written before day selection existed) with no day range pre-selected', () => {
    render(<ControlledPicker value="09:00 - 18:00" />);

    expect(screen.getByLabelText('Start day')).toHaveValue('');
    expect(screen.getByLabelText('End day')).toHaveValue('');
    expect(screen.getByLabelText('From')).toHaveValue('09:00');
    expect(screen.getByLabelText('To')).toHaveValue('18:00');
  });

  it('clears the value when the start day is reset to the placeholder', async () => {
    const user = userEvent.setup();
    const onValue = vi.fn();
    render(<ControlledPicker value="Mon → Fri | 09:00 - 18:00" onValue={onValue} />);

    await user.selectOptions(screen.getByLabelText('Start day'), '');

    expect(onValue).toHaveBeenLastCalledWith('');
  });

  it('disables day and time selects when disabled', () => {
    render(<ControlledPicker value="Mon → Fri | 09:00 - 18:00" disabled />);

    expect(screen.getByLabelText('Start day')).toBeDisabled();
    expect(screen.getByLabelText('End day')).toBeDisabled();
    expect(screen.getByLabelText('From')).toBeDisabled();
    expect(screen.getByLabelText('To')).toBeDisabled();
  });

  it('"Every day" ticks Mon–Sun, locks the day selects, and commits once times are set', async () => {
    const user = userEvent.setup();
    const onValue = vi.fn();
    render(<ControlledPicker onValue={onValue} />);

    await user.click(screen.getByLabelText('Every day'));
    expect(screen.getByLabelText('Start day')).toBeDisabled();
    expect(screen.getByLabelText('End day')).toBeDisabled();
    expect(screen.getByLabelText('Start day')).toHaveValue('0');
    expect(screen.getByLabelText('End day')).toHaveValue('6');

    await user.selectOptions(screen.getByLabelText('From'), '09:00');
    await user.selectOptions(screen.getByLabelText('To'), '18:00');
    expect(onValue).toHaveBeenLastCalledWith('Mon → Sun | 09:00 - 18:00');

    // Unticking frees the day selects again.
    await user.click(screen.getByLabelText('Every day'));
    expect(screen.getByLabelText('Start day')).toBeEnabled();
  });

  it('shows "Every day" pre-checked when the saved value already spans Mon–Sun', () => {
    render(<ControlledPicker value="Mon → Sun | 10:00 - 19:00" />);
    expect(screen.getByLabelText('Every day')).toBeChecked();
    expect(screen.getByLabelText('Start day')).toBeDisabled();
  });
});
