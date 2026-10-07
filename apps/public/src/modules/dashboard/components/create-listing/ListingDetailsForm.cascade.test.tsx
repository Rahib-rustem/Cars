import { useEffect, useState } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { VehicleMeta, VehicleModelProfile } from '@cars/types';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { ListingDetailsForm } from './ListingDetailsForm';
import { classifyCascadePatch, EMPTY_FORM, type ListingFormState } from './listingFormSchema';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
}));

// jsdom has no ResizeObserver — ListingDetailsForm's SmoothHeight wrapper
// (real, unrelated animation code) needs one to mount at all. A no-op is
// fine: this suite doesn't assert on layout heights.
class NoopResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = NoopResizeObserver as unknown as typeof ResizeObserver;

// jsdom doesn't implement real layout, so scrollToSection's window.scrollTo
// calls (real, unrelated to what this suite tests) would otherwise log
// "Not implemented" noise on every reveal.
vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

// Real, end-to-end "act like a user" coverage for the pause/resume contract
// added to CreateListingView + useAutoSelectSingleOption: this renders the
// actual ListingDetailsForm tree (real MakePicker, ModelPickerPanel,
// BodyTypeMenu, GenerationPicker, ChipPicker, ColorMenu — only the network
// layer is stubbed) and drives it with real clicks, the same way
// CreateListingView's patch() wires cascadePaused today.

const { PROFILE, META } = vi.hoisted(() => {
  const profile: VehicleModelProfile = {
    makeId: 'bmw',
    modelId: 'x5',
    years: [2023],
    categories: [
      { id: 'suv', name: 'SUV' },
      { id: 'sedan', name: 'Sedan' },
    ],
    generations: [{ id: 'g05', name: 'G05', yearsLabel: '2018-2023' }],
    // Fuel type, drivetrain and transmission each have exactly one option —
    // this is what makes a clear-then-idle window meaningful to test: each
    // would have silently refilled itself (and everything chained after
    // it) without the cascadePaused freeze.
    fuelTypes: [{ id: 'petrol', name: 'Benzin' }],
    gears: [{ id: 'front', name: 'Ön' }],
    transmissions: [{ id: 'auto', name: 'Avtomat' }],
    modifications: [],
    variants: [],
  };

  const meta: VehicleMeta = {
    categories: [],
    colors: [{ id: 'black', name: 'Qara', hex: '#000000' }],
    years: [2023],
    fuelTypes: [],
    transmissions: [],
    gears: [],
    markets: [],
    extras: [],
    seats: [],
    source: 'test',
    fetchedAt: new Date().toISOString(),
  };

  return { PROFILE: profile, META: meta };
});

vi.mock('../../services/vehicleCatalogApi', () => ({
  vehicleCatalogApi: {
    groupedMakes: vi.fn().mockResolvedValue({
      data: {
        popular: [{ id: 'bmw', name: 'BMW', logoUrl: null, modelCount: 1, popular: true }],
        other: [],
      },
    }),
    searchMakes: vi.fn().mockResolvedValue({ data: [] }),
    pickerModelsForMake: vi.fn().mockResolvedValue({
      data: [{ id: 'x5', name: 'X5', series: false, suggested: true }],
    }),
    categoriesForModel: vi.fn().mockResolvedValue({ data: [] }),
    modelProfile: vi.fn().mockResolvedValue({ data: PROFILE }),
    meta: vi.fn().mockResolvedValue({ data: META }),
  },
}));

/** Mirrors CreateListingView's own form/cascadePaused state and patch() —
 * the real production wiring — so the test exercises the actual contract,
 * not a re-implementation of it. */
function Harness({
  onState,
}: {
  onState: (state: { form: ListingFormState; cascadePaused: boolean }) => void;
}) {
  const [form, setForm] = useState<ListingFormState>(EMPTY_FORM);
  const [cascadePaused, setCascadePaused] = useState(false);

  useEffect(() => {
    onState({ form, cascadePaused });
  });

  function patch(update: Partial<ListingFormState>) {
    const kind = classifyCascadePatch(update);
    if (kind === 'clear') setCascadePaused(true);
    else if (kind === 'pick') setCascadePaused(false);
    setForm((f) => ({ ...f, ...update }));
  }

  return (
    <I18nProvider initialDictionary={az}>
      <ListingDetailsForm form={form} errors={[]} cascadePaused={cascadePaused} onChange={patch} />
    </I18nProvider>
  );
}

describe('ListingDetailsForm — real cascade pause/resume', () => {
  it(
    'tapping an answered fuel type to clear it freezes the auto-select cascade — ' +
      "drivetrain and transmission (each the vehicle's own single option) do not " +
      'silently refill themselves until the user taps fuel type again',
    async () => {
      let latest!: { form: ListingFormState; cascadePaused: boolean };
      render(<Harness onState={(s) => { latest = s; }} />);

      fireEvent.click(await screen.findByText('BMW'));
      await waitFor(() => expect(latest.form.modelId).toBe('x5'), { timeout: 2000 });
      await waitFor(() => expect(latest.form.year).toBe('2023'), { timeout: 2000 });

      fireEvent.click(await screen.findByText('SUV'));
      expect(latest.form.bodyTypeId).toBe('suv');

      await waitFor(() => expect(latest.form.generationId).toBe('g05'), { timeout: 2000 });
      await waitFor(() => expect(latest.form.fuelTypeId).toBe('petrol'), { timeout: 2000 });
      await waitFor(() => expect(latest.form.drivetrainId).toBe('front'), { timeout: 2000 });
      await waitFor(() => expect(latest.form.transmissionId).toBe('auto'), { timeout: 2000 });
      expect(latest.cascadePaused).toBe(false);

      // The user taps the answered fuel-type chip to clear it — the chip
      // shows the translated label for the canonical value (t(fuelTypeKey
      // ('GASOLINE')) === 'Benzin'), not the raw enum string. It happens to
      // read the same as the catalog's own label here, but only one of the
      // two is ever rendered at once (answered chip vs. unanswered picker).
      fireEvent.click(await screen.findByText('Benzin'));
      expect(latest.cascadePaused).toBe(true);
      expect(latest.form.fuelTypeId).toBe('');
      expect(latest.form.drivetrainId).toBe('');
      expect(latest.form.transmissionId).toBe('');

      // Real time, well past the 480ms auto-select delay: the sole fuel
      // type, drivetrain and transmission must all stay unanswered while
      // paused — this is exactly the live-reported bug, reproduced with
      // real component renders and a real clock instead of a unit stub.
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 700));
      });
      expect(latest.form.fuelTypeId).toBe('');
      expect(latest.form.drivetrainId).toBe('');
      expect(latest.form.transmissionId).toBe('');

      // The user taps the sole fuel type again — a fresh pick — resuming
      // normal flow: drivetrain and transmission auto-fill right behind it
      // again, same as the very first time.
      fireEvent.click(await screen.findByText('Benzin'));
      expect(latest.cascadePaused).toBe(false);
      await waitFor(() => expect(latest.form.drivetrainId).toBe('front'), { timeout: 2000 });
      await waitFor(() => expect(latest.form.transmissionId).toBe('auto'), { timeout: 2000 });
    },
    20000,
  );

  it(
    'clearing an already-picked color does not scroll the page back down to ' +
      'it — the live-reported bug on both platforms: resolveFirstIncompleteSection ' +
      'moving back to "color" must not be treated the same as reaching a new step',
    async () => {
      const scrollTo = window.scrollTo as unknown as ReturnType<typeof vi.fn>;
      let latest!: { form: ListingFormState; cascadePaused: boolean };
      render(<Harness onState={(s) => { latest = s; }} />);

      fireEvent.click(await screen.findByText('BMW'));
      await waitFor(() => expect(latest.form.modelId).toBe('x5'), { timeout: 2000 });
      await waitFor(() => expect(latest.form.year).toBe('2023'), { timeout: 2000 });
      fireEvent.click(await screen.findByText('SUV'));
      await waitFor(() => expect(latest.form.generationId).toBe('g05'), { timeout: 2000 });
      await waitFor(() => expect(latest.form.fuelTypeId).toBe('petrol'), { timeout: 2000 });
      await waitFor(() => expect(latest.form.drivetrainId).toBe('front'), { timeout: 2000 });
      await waitFor(() => expect(latest.form.transmissionId).toBe('auto'), { timeout: 2000 });

      // Pick color — the vehicle core is done, so this is a real, legitimate
      // step; any reveal-scroll it triggers (e.g. toward price, since this
      // catalog has no markets/extras) is expected and not what's under test.
      fireEvent.click(await screen.findByText('Qara'));
      await waitFor(() => expect(latest.form.color).toBe('Qara'), { timeout: 2000 });

      // scrollToSection defers through a requestAnimationFrame *and* a
      // >=400ms setTimeout — let the pick's own legitimate scroll (toward
      // price, since this catalog has no markets/extras) actually fire
      // before clearing the spy, or that deferred call would land *after*
      // the upcoming clear and be mistaken for one it triggered.
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 500));
      });
      scrollTo.mockClear();

      // Clear it — tapping the collapsed chip's onClear, same as the user
      // report ("rəngi remove edəndə aşağı scroll olur").
      fireEvent.click(await screen.findByText('Qara'));
      expect(latest.cascadePaused).toBe(true);
      expect(latest.form.color).toBe('');

      // Give any (incorrect) reveal effect a real chance to fire.
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 400));
      });
      expect(scrollTo).not.toHaveBeenCalled();
    },
    20000,
  );
});
