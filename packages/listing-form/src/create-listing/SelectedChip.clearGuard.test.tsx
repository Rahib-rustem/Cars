import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CHIP_CLEAR_GUARD_MS, SelectedChip } from './ListingDetailsForm';

/**
 * The chip replaces the option menu in place and the whole chip clears the field. A single option
 * is auto-selected after 480 ms; a click aimed at that option landing on the fresh chip silently
 * undid the selection (2026-10-23 e2e cascade failures). Clicks in the chip's first moments are
 * ignored; a deliberate later click still clears.
 */
describe('SelectedChip clear guard', () => {
  beforeEach(() => vi.useFakeTimers({ toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  function renderChip(onClear = vi.fn()) {
    render(<SelectedChip id="body" fieldLabel="Ban növü" value="Liftbek" clearLabel="Seçimi ləğv et" onClear={onClear} />);
    return onClear;
  }

  it('a click right as the chip appears does not clear the selection', () => {
    const onClear = renderChip();
    fireEvent.click(screen.getByRole('button', { name: 'Seçimi ləğv et' }));
    vi.advanceTimersByTime(CHIP_CLEAR_GUARD_MS - 50);
    fireEvent.click(screen.getByRole('button', { name: 'Seçimi ləğv et' }));
    expect(onClear).not.toHaveBeenCalled();
  });

  it('a deliberate click after the guard clears it', () => {
    const onClear = renderChip();
    vi.advanceTimersByTime(CHIP_CLEAR_GUARD_MS + 1);
    fireEvent.click(screen.getByRole('button', { name: 'Seçimi ləğv et' }));
    expect(onClear).toHaveBeenCalledTimes(1);
  });

  it('the guard is short — no longer than the auto-select delay window', () => {
    expect(CHIP_CLEAR_GUARD_MS).toBeLessThanOrEqual(600);
  });
});
