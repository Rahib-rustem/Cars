import type { ReactNode } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import type { Car } from '@cars/types';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { EditListingView } from './EditListingView';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/dashboard/listings/205/edit',
}));
vi.mock('next/link', () => ({
  default: ({ children, href }: { children: ReactNode; href: string }) => <a href={href}>{children}</a>,
}));

const getCar = vi.fn();
vi.mock('@/shared/libs/api', () => ({ apiClient: { get: (...a: unknown[]) => getCar(...a) } }));

const updateListing = vi.fn();
vi.mock('../services/dashboardApi', () => ({
  dashboardApi: { updateListing: (...a: unknown[]) => updateListing(...a) },
}));

// The catalog can't fill anything in (no match for this car) — the form keeps what the listing has.
vi.mock('../services/hydrateListingCatalog', () => ({
  hydrateListingCatalog: async (form: unknown) => form,
}));
vi.mock('../services/vehicleCatalogApi', () => ({
  vehicleCatalogApi: {
    meta: async () => ({ data: { colors: [], markets: [{ id: '1', name: 'Avropa' }], gears: [] } }),
  },
}));
// A model with generations and modifications — the create form would demand all of them.
vi.mock('../components/create-listing/useVehicleCascadeProfile', () => ({
  useVehicleCascadeProfile: () => ({
    profile: { generations: [{ id: 'g1', name: 'IV' }], modifications: [{ id: 'm1' }] },
  }),
}));
vi.mock('../components/create-listing/Step2Specs', () => ({ Step2Specs: () => <div /> }));
vi.mock('../components/create-listing/Step3Media', () => ({ Step3Media: () => <div /> }));
vi.mock('../components/create-listing/ColorMenu', () => ({ ColorMenu: () => <div /> }));
vi.mock('@cars/ui/rich-text-editor', () => ({ RichTextEditor: () => <div /> }));
vi.mock('../components/create-listing/ListingResultModal', () => ({
  ListingResultModal: ({ result }: { result: Car | null }) => (result ? <p>saved {result.status}</p> : null),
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

function renderView() {
  return render(
    <I18nProvider initialDictionary={az}>
      <EditListingView listingId={205} />
    </I18nProvider>,
  );
}

beforeEach(() => {
  getCar.mockReset();
  updateListing.mockReset();
});

describe('EditListingView — locked vehicle section', () => {
  it('publishes an import draft that has no generation, modification or market', async () => {
    getCar.mockResolvedValue({ data: importDraft() });
    updateListing.mockResolvedValue({ ...importDraft(), status: 'PENDING_REVIEW' });
    renderView();

    await userEvent.click(await screen.findByRole('button', { name: az['listing.edit.publishDraft'] }));

    await waitFor(() => expect(updateListing).toHaveBeenCalledTimes(1));
    expect(updateListing.mock.calls[0][0]).toBe(205);
    expect(updateListing.mock.calls[0][1]).toMatchObject({ make: 'Kia', model: 'Rio', price: 18000 });
    expect(await screen.findByText('saved PENDING_REVIEW')).toBeInTheDocument();
    expect(screen.queryByText(az['common.error'])).toBeNull();
  });

  it('still blocks what the page does let you change — too few photos', async () => {
    getCar.mockResolvedValue({ data: importDraft({ media: [] }) });
    renderView();

    await userEvent.click(await screen.findByRole('button', { name: az['listing.edit.publishDraft'] }));

    expect(await screen.findByText(az['common.error'])).toBeInTheDocument();
    expect(updateListing).not.toHaveBeenCalled();
  });
});

describe('EditListingView — loading the listing fails', () => {
  it('says why — someone else\'s listing — instead of a bare "no data"', async () => {
    getCar.mockRejectedValue({ response: { status: 403, data: { status: 403, code: 'listing.not_owned' } } });
    renderView();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(az['error.listing.not_owned']);
  });
});
