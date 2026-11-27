import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { VehicleModelProfile } from '@cars/types';
import { EMPTY_FORM, type ListingFormState } from './listingFormSchema';
import { useAutoSelectSingleOption } from './useAutoSelectSingleOption';

function form(patch: Partial<ListingFormState>): ListingFormState {
  return { ...EMPTY_FORM, makeId: 'make-1', modelId: 'model-1', ...patch };
}

describe('useAutoSelectSingleOption', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('selects the only available year after the delay', () => {
    vi.useFakeTimers();
    const onChange = vi.fn();

    renderHook(() =>
      useAutoSelectSingleOption({
        form: form({}),
        profile: null,
        yearOptions: [2024],
        bodyCategories: [],
        hasCascade: true,
        onChange,
      }),
    );

    expect(onChange).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(480));

    expect(onChange).toHaveBeenCalledOnce();
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ year: '2024' }));
  });

  it('does not overwrite a year already selected by the user', () => {
    vi.useFakeTimers();
    const onChange = vi.fn();

    renderHook(() =>
      useAutoSelectSingleOption({
        form: form({ year: '2023' }),
        profile: null,
        yearOptions: [2024],
        bodyCategories: [],
        hasCascade: true,
        onChange,
      }),
    );

    act(() => vi.advanceTimersByTime(480));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('selects a single body category and clears downstream cascade values', () => {
    vi.useFakeTimers();
    const onChange = vi.fn();

    renderHook(() =>
      useAutoSelectSingleOption({
        form: form({
          year: '2024',
          generationId: 'old-generation',
          fuelTypeId: 'old-fuel',
          transmissionId: 'old-transmission',
        }),
        profile: null,
        yearOptions: [2024],
        bodyCategories: [{ id: 'sedan', name: 'Sedan' }],
        hasCascade: true,
        onChange,
      }),
    );

    act(() => vi.advanceTimersByTime(480));
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        bodyType: 'Sedan',
        bodyTypeId: 'sedan',
        generationId: '',
        fuelTypeId: '',
        transmissionId: '',
      }),
    );
  });

  it(
    'freezes a pending single-option auto-select while paused (e.g. right ' +
      "after the user clears an earlier field) and applies it again once " +
      'resumed by a later pick — mirrors the mobile app pause/resume contract',
    () => {
      vi.useFakeTimers();
      const onChange = vi.fn();
      const profile: VehicleModelProfile = {
        makeId: 'make-1',
        modelId: 'model-1',
        years: [2024],
        categories: [],
        fuelTypes: [{ id: 'fuel-1', name: 'Benzin' }],
        variants: [],
      };

      const { rerender } = renderHook(
        (props: { paused: boolean; generationId: string }) =>
          useAutoSelectSingleOption({
            form: form({
              year: '2024',
              bodyType: 'Sedan',
              bodyTypeId: 'sedan',
              generationId: props.generationId,
            }),
            profile,
            yearOptions: [2024],
            bodyCategories: [{ id: 'sedan', name: 'Sedan' }],
            hasCascade: true,
            paused: props.paused,
            onChange,
          }),
        { initialProps: { paused: true, generationId: 'gen-1' } },
      );

      // Paused: the sole fuel type must not silently fill itself in.
      act(() => vi.advanceTimersByTime(480));
      expect(onChange).not.toHaveBeenCalled();

      // Resumed by a fresh pick elsewhere (generation re-answered) — same
      // as the real form, where every pick that clears `paused` also
      // changes a tracked field in the very same update.
      rerender({ paused: false, generationId: 'gen-2' });
      act(() => vi.advanceTimersByTime(480));

      expect(onChange).toHaveBeenCalledWith(
        expect.objectContaining({ fuelTypeId: 'fuel-1', fuelType: expect.any(String) }),
      );
    },
  );
});
