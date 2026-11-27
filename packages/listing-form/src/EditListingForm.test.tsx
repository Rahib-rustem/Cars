import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import type { Car } from '@cars/types';
import { ListingFormTestEnv } from './test/ListingFormTestEnv';
import { EditListingForm } from './EditListingForm';

// Moved from apps/public/src/modules/dashboard/views/EditListingView.test.tsx (2026-11-25) with the
// form itself; the cases are the same, the stubs now target the package's own modules.

const getCar = vi.fn();
const updateListing = vi.fn();

// The catalog can't fill anything in (no match for this car) — the form keeps what the listing has.
vi.mock('./create-listing/hydrateListingCatalog', () => ({
  hydrateListingCatalog: async (_catalog: unknown, form: unknown) => form,
}));
vi.mock('./api/catalogApi', () => {
  const api = {
    meta: async () => ({ data: { colors: [], markets: [{ id: '1', name: 'Avropa' }], gears: [] } }),
  };
  return { catalogApiFor: () => api };
});
// A model with generations and modifications — the create form would demand all of them.
vi.mock('./create-listing/useVehicleCascadeProfile', () => ({
  useVehicleCascadeProfile: () => ({
    profile: { generations: [{ id: 'g1', name: 'IV' }], modifications: [{ id: 'm1' }] },
  }),
}));
vi.mock('./create-listing/Step2Specs', () => ({ Step2Specs: () => <div /> }));
vi.mock('./create-listing/Step3Media', () => ({ Step3Media: () => <div /> }));
vi.mock('./create-listing/ColorMenu', () => ({ ColorMenu: () => <div /> }));
vi.mock('./create-listing/ListingResultModal', () => ({
  ListingResultModal: ({ result }: { result: Car | null }) => (result ? <p>saved {result.status}</p> : null),
}));
vi.mock('@cars/ui/rich-text-editor', async () => ({
  ...(await vi.importActual<typeof import('@cars/ui/rich-text-editor')>('@cars/ui/rich-text-editor')),
  RichTextEditor: () => <div />,
}));

/** A bulk-import draft: no generation, modification, drivetrain or market — as stored. */
function importDraft(overrides: Partial<Car> = {}): Car {
  return {
    id: 205, make: 'Kia', model: 'Rio', year: 2023, status: 'DRAFT', condition: 'USED',
    bodyType: 'Sedan', generationId: null, modificationId: null, marketId: null, drivetrain: 'Ön',
    extraCodes: [], color: 'Ağ', price: 18000, priceCurrency: 'USD', mileage: 42000, mileageUnit: 'km',
    fuelType: 'GASOLINE', transmission: 'AUTOMATIC', engineSize: 1600, horsepower: 123,
    location: 'Bakı', description: '', hasHit: false, painted: false, forParts: false,
    contactName: 'Test Salon', contactPhone: '+994501112233', contactEmail: null,
    isOfficial: false, hasShowroom: true, vinVerified: false, availableByOrder: false,
    creditAvailable: false, barterPossible: false,
    media: [1, 2, 3].map((n) => ({ id: n, url: `https://cdn/x/${n}.jpg`, mediaType: 'IMAGE' })),
    ...overrides,
  } as unknown as Car;
}

function renderForm() {
  return render(
    <ListingFormTestEnv dictionary={az}>
      <EditListingForm
        listingId={205}
        load={(id) => getCar(id)}
        submit={(id, request) => updateListing(id, request)}
        onDone={() => {}}
        breadcrumb={<a href="/dashboard/listings">{az['account.myListings']}</a>}
      />
    </ListingFormTestEnv>,
  );
}

beforeEach(() => {
  getCar.mockReset();
  updateListing.mockReset();
});

describe('EditListingForm — locked vehicle section', () => {
  it('publishes an import draft that has no generation, modification or market', async () => {
    getCar.mockResolvedValue(importDraft());
    updateListing.mockResolvedValue({ ...importDraft(), status: 'PENDING_REVIEW' });
    renderForm();

    await userEvent.click(await screen.findByRole('button', { name: az['listing.edit.publishDraft'] }));

    await waitFor(() => expect(updateListing).toHaveBeenCalledTimes(1));
    expect(getCar).toHaveBeenCalledWith(205);
    expect(updateListing.mock.calls[0][0]).toBe(205);
    expect(updateListing.mock.calls[0][1]).toMatchObject({ make: 'Kia', model: 'Rio', price: 18000 });
    expect(await screen.findByText('saved PENDING_REVIEW')).toBeInTheDocument();
    expect(screen.queryByText(az['common.error'])).toBeNull();
  });

  it('still blocks what the page does let you change — too few photos', async () => {
    getCar.mockResolvedValue(importDraft({ media: [] }));
    renderForm();

    await userEvent.click(await screen.findByRole('button', { name: az['listing.edit.publishDraft'] }));

    expect(await screen.findByText(az['common.error'])).toBeInTheDocument();
    expect(updateListing).not.toHaveBeenCalled();
  });
});

describe('EditListingForm — loading the listing fails', () => {
  it('says why — someone else\'s listing — instead of a bare "no data"', async () => {
    getCar.mockRejectedValue({ response: { status: 403, data: { status: 403, code: 'listing.not_owned' } } });
    renderForm();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(az['error.listing.not_owned']);
  });
});
