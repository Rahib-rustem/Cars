import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import type { VehicleOption } from '@cars/types';
import { ChipPicker } from './ChipPicker';
import { ExtrasPicker } from './ExtrasPicker';

/**
 * R5 (real-data e2e, 2026-11-26): the chosen chip was shown by colour only — a screen reader heard
 * a plain button, and tests had to read CSS classes. Every selection button in the form now carries
 * aria-pressed, like ColorMenu already did.
 */

const MARKETS: VehicleOption[] = [
  { id: 'eu', name: 'Avropa' },
  { id: 'us', name: 'Amerika' },
  { id: 'kr', name: 'Koreya' },
];

const EXTRAS: VehicleOption[] = [
  { id: 'abs', name: 'ABS' },
  { id: 'cam', name: '360° kamera' },
  { id: 'lyuk', name: 'Lyuk' },
];

function SingleChoice() {
  const [value, setValue] = useState('');
  return <ChipPicker options={MARKETS} value={value} onChange={(o) => setValue(o.id)} />;
}

function MultiChoice() {
  const [value, setValue] = useState<string[]>([]);
  return <ExtrasPicker options={EXTRAS} value={value} onChange={setValue} />;
}

describe('selection buttons expose their state', () => {
  it('ChipPicker: only the chosen option is pressed, and the choice moves', async () => {
    const user = userEvent.setup();
    render(<SingleChoice />);

    for (const name of ['Avropa', 'Amerika', 'Koreya']) {
      expect(screen.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'false');
    }

    await user.click(screen.getByRole('button', { name: 'Amerika' }));
    expect(screen.getByRole('button', { name: 'Amerika' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Avropa' })).toHaveAttribute('aria-pressed', 'false');

    await user.click(screen.getByRole('button', { name: 'Koreya' }));
    expect(screen.getByRole('button', { name: 'Koreya' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Amerika' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('ExtrasPicker: several can be pressed, and pressing again releases one', async () => {
    const user = userEvent.setup();
    render(<MultiChoice />);

    await user.click(screen.getByRole('button', { name: 'ABS' }));
    await user.click(screen.getByRole('button', { name: 'Lyuk' }));
    expect(screen.getByRole('button', { name: 'ABS' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Lyuk' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: '360° kamera' })).toHaveAttribute('aria-pressed', 'false');

    await user.click(screen.getByRole('button', { name: 'ABS' }));
    expect(screen.getByRole('button', { name: 'ABS' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('button', { name: 'Lyuk' })).toHaveAttribute('aria-pressed', 'true');
  });
});
