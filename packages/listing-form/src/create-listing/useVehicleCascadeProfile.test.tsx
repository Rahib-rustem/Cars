import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ListingFormTestEnv as wrapper } from '../test/ListingFormTestEnv';
import { EMPTY_FORM, type ListingFormState } from './listingFormSchema';
import { useVehicleCascadeProfile } from './useVehicleCascadeProfile';

const { modelProfile } = vi.hoisted(() => ({ modelProfile: vi.fn() }));

vi.mock('../api/catalogApi', () => {
  const api = { modelProfile };
  return { catalogApiFor: () => api };
});

function form(patch: Partial<ListingFormState>): ListingFormState {
  return { ...EMPTY_FORM, ...patch };
}

describe('useVehicleCascadeProfile', () => {
  beforeEach(() => modelProfile.mockReset());

  it('does not request a profile until both make and model are selected', () => {
    const { result } = renderHook(() => useVehicleCascadeProfile(form({ makeId: 'make-1' })), { wrapper });
    expect(modelProfile).not.toHaveBeenCalled();
    expect(result.current.profile).toBeNull();
    expect(result.current.loading).toBe(false);
  });

  it('sends the selected cascade fields and exposes the loaded profile', async () => {
    const profile = { generations: [{ id: 'generation-1', name: 'XV70' }] };
    modelProfile.mockResolvedValue({ data: profile });

    const selected = form({
      makeId: 'make-1',
      modelId: 'model-1',
      model: 'Camry',
      year: '2024',
      generationId: 'generation-1',
      bodyTypeId: 'sedan',
      fuelTypeId: 'petrol',
      drivetrainId: 'fwd',
      transmissionId: 'automatic',
    });
    const { result } = renderHook(() => useVehicleCascadeProfile(selected), { wrapper });

    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.profile).toEqual(profile));
    expect(modelProfile).toHaveBeenCalledWith('make-1', 'model-1', {
      modelName: 'Camry',
      year: 2024,
      generationId: 'generation-1',
      categoryId: 'sedan',
      fuelTypeId: 'petrol',
      gearId: 'fwd',
      transmissionId: 'automatic',
    });
    expect(result.current.loading).toBe(false);
  });

  it('ignores a stale response after the selection changes', async () => {
    let resolveFirst: ((value: unknown) => void) | undefined;
    modelProfile
      .mockImplementationOnce(() => new Promise((resolve) => { resolveFirst = resolve; }))
      .mockResolvedValueOnce({ data: { generations: [{ id: 'new' }] } });

    const { result, rerender } = renderHook(
      ({ value }) => useVehicleCascadeProfile(value),
      { initialProps: { value: form({ makeId: 'make-1', modelId: 'old', model: 'Old' }) }, wrapper },
    );

    rerender({ value: form({ makeId: 'make-1', modelId: 'new', model: 'New' }) });
    await waitFor(() => expect(result.current.profile).toEqual({ generations: [{ id: 'new' }] }));

    await act(async () => {
      resolveFirst?.({ data: { generations: [{ id: 'stale' }] } });
      await Promise.resolve();
    });
    expect(result.current.profile).toEqual({ generations: [{ id: 'new' }] });
  });
});
