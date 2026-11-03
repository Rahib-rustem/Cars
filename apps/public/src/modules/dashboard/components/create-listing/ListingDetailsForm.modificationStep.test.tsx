import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { VehicleMeta, VehicleModelProfile } from '@cars/types';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { ListingDetailsForm } from './ListingDetailsForm';
import { EMPTY_FORM, type ListingFormState } from './listingFormSchema';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
}));

class NoopResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = NoopResizeObserver as unknown as typeof ResizeObserver;
vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

// The source's posting form shows "Modifikasiya" only after a gearbox is picked — ours used to
// show it next to the gearbox choices (2026-11-03). Two gearboxes, so nothing auto-selects one.
const { PROFILE, META } = vi.hoisted(() => {
  const mod = (id: string, transmissionId: string, transmissionName: string) => ({
    id, label: id, optionName: id, generationId: 'mg', categoryId: '1', fuelTypeId: '1', fuelTypeName: 'Benzin',
    gearId: '2', gearName: 'Ön', transmissionId, transmissionName, engineCapacityLiters: 2, powerHp: 150, doors: 4,
  });
  const profile: VehicleModelProfile = {
    makeId: '8',
    modelId: '119',
    years: [2005],
    categories: [{ id: '1', name: 'Sedan' }],
    generations: [{ id: 'mg', name: 'II (MG)', yearsLabel: '2005 – 2008' }],
    fuelTypes: [{ id: '1', name: 'Benzin' }],
    gears: [{ id: '2', name: 'Ön' }],
    transmissions: [{ id: 'at', name: 'Avtomat (AT)' }, { id: 'mt', name: 'Mexaniki (MT)' }],
    modifications: [mod('2.0 l / 150 a.g. AT', 'at', 'Avtomat (AT)'), mod('2.0 l / 150 a.g. MT', 'mt', 'Mexaniki (MT)')],
    variants: [],
  };
  const meta: VehicleMeta = {
    categories: [], colors: [], years: [2005], fuelTypes: [], transmissions: [], gears: [], markets: [],
    extras: [], seats: [], source: 'test', fetchedAt: new Date().toISOString(),
  };
  return { PROFILE: profile, META: meta };
});

const profileState = { current: PROFILE };

vi.mock('../../services/vehicleCatalogApi', () => ({
  vehicleCatalogApi: {
    groupedMakes: vi.fn().mockResolvedValue({ data: { popular: [], other: [] } }),
    searchMakes: vi.fn().mockResolvedValue({ data: [] }),
    pickerModelsForMake: vi.fn().mockResolvedValue({ data: [] }),
    categoriesForModel: vi.fn().mockResolvedValue({ data: [] }),
    modelProfile: vi.fn(() => Promise.resolve({ data: profileState.current })),
    meta: vi.fn().mockResolvedValue({ data: META }),
  },
}));

const UP_TO_DRIVETRAIN: ListingFormState = {
  ...EMPTY_FORM,
  make: 'Kia', makeId: '8', model: 'Optima', modelId: '119', year: '2005',
  bodyType: 'Sedan', bodyTypeId: '1', generationId: 'mg', generationName: 'II (MG)',
  fuelTypeId: '1', drivetrainId: '2', drivetrain: 'Ön',
};

function renderForm(form: ListingFormState) {
  return render(
    <I18nProvider initialDictionary={az}>
      {/* cascadePaused: nothing auto-picks underneath the test */}
      <ListingDetailsForm form={form} errors={[]} cascadePaused onChange={() => {}} />
    </I18nProvider>,
  );
}

const modificationHeading = () => screen.queryByRole('heading', { name: 'Modifikasiya' });

describe('ListingDetailsForm — modification comes after the gearbox, as on the source', () => {
  it('shows the gearbox choices without the modifications while no gearbox is picked', async () => {
    profileState.current = PROFILE;
    renderForm(UP_TO_DRIVETRAIN);

    await waitFor(() => expect(screen.getByRole('heading', { name: 'Sürətlər qutusu' })).toBeInTheDocument());
    expect(modificationHeading()).toBeNull();
    expect(screen.queryByText('2.0 l / 150 a.g. AT')).toBeNull();
  });

  it('shows the modifications once a gearbox is picked', async () => {
    profileState.current = PROFILE;
    renderForm({ ...UP_TO_DRIVETRAIN, transmissionId: 'at', transmission: 'AUTOMATIC' });

    await waitFor(() => expect(modificationHeading()).toBeInTheDocument());
    expect(screen.queryByRole('heading', { name: 'Sürətlər qutusu' })).toBeNull();
  });

  it('a model with no gearbox options goes straight from drivetrain to modification', async () => {
    profileState.current = { ...PROFILE, transmissions: [] };
    renderForm(UP_TO_DRIVETRAIN);

    await waitFor(() => expect(modificationHeading()).toBeInTheDocument());
  });
});
