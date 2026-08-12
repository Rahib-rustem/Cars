import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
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
});
