import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { CatalogFilterSheetProvider } from '@/shared/contexts/CatalogFilterSheetContext';
import { CarFilters } from './CarFilters';
import { MobileFilterTrigger } from './MobileFilterTrigger';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
}));

vi.mock('@/modules/dashboard/services/vehicleCatalogApi', () => ({
  vehicleCatalogApi: {
    popularMakes: vi.fn().mockResolvedValue({ data: [] }),
    meta: vi.fn().mockResolvedValue({ data: null }),
    searchMakes: vi.fn().mockResolvedValue({ data: [] }),
    groupedMakes: vi.fn().mockResolvedValue({ data: [] }),
    modelsForMake: vi.fn().mockResolvedValue({ data: [] }),
  },
}));

// CarFilters no longer owns its own mobile trigger button — the results
// row's MobileFilterTrigger opens it via CatalogFilterSheetContext, same
// siblings-under-one-provider composition the real page uses (layout.tsx
// mounts the provider, CarsListingInfinite mounts the trigger).
function renderFilters() {
  return render(
    <I18nProvider initialDictionary={az}>
      <CatalogFilterSheetProvider>
        <MobileFilterTrigger />
        <CarFilters initialParams={{}} basePath="/elanlar" />
      </CatalogFilterSheetProvider>
    </I18nProvider>,
  );
}

describe('CarFilters mobile sheet', () => {
  beforeEach(() => {
    vi.stubGlobal('requestIdleCallback', (cb: IdleRequestCallback) => {
      cb({ didTimeout: false, timeRemaining: () => 50 });
      return 1;
    });
    vi.stubGlobal('cancelIdleCallback', () => {});
  });

  it('opens compact, pins Axtar/Sıfırla, and reveals advanced only after Ətraflı', async () => {
    const user = userEvent.setup();
    renderFilters();

    expect(screen.getByRole('button', { name: az['action.filter'] })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: az['action.filter'] }));

    const dialog = screen.getByRole('dialog');
    const inDialog = within(dialog);
    const search = inDialog.getByRole('button', { name: az['listing.filters.showResults'] });
    const reset = inDialog.getByRole('button', { name: az['listing.filters.reset'] });
    const scroll = dialog.querySelector('.overflow-y-auto');

    expect(search).toBeInTheDocument();
    expect(reset).toBeInTheDocument();
    expect(scroll?.contains(search)).toBe(false);
    expect(scroll?.contains(reset)).toBe(false);
    // Three separate groups now, not one flat row — see QuickFilterChips.
    expect(inDialog.getByRole('group', { name: az['listing.filters.condition'] })).toBeInTheDocument();
    expect(inDialog.getByRole('group', { name: az['listing.filters.availability'] })).toBeInTheDocument();
    expect(inDialog.getByRole('group', { name: az['listing.filters.financing'] })).toBeInTheDocument();
    expect(
      inDialog.getByRole('button', { name: az['listing.filters.availabilityInStock'] }),
    ).toBeInTheDocument();
    expect(inDialog.getByRole('button', { name: az['listing.filters.more'] })).toBeInTheDocument();
    expect(inDialog.queryByRole('button', { name: az['listing.filters.vinVerified'] })).toBeNull();
    expect(inDialog.queryByText('Sıralama')).toBeNull();

    await user.click(inDialog.getByRole('button', { name: az['listing.filters.more'] }));

    expect(inDialog.getByRole('button', { name: az['listing.filters.vinVerified'] })).toBeInTheDocument();
    expect(inDialog.getByRole('button', { name: az['listing.filters.showCompact'] })).toBeInTheDocument();
    expect(inDialog.queryByText('Sıralama')).toBeNull();
    expect(scroll?.contains(search)).toBe(false);
  });

  it('keeps the sheet open when Sıfırla is clicked', async () => {
    const user = userEvent.setup();
    renderFilters();

    await user.click(screen.getByRole('button', { name: az['action.filter'] }));
    const dialog = screen.getByRole('dialog');
    const inDialog = within(dialog);

    await user.click(inDialog.getByRole('button', { name: az['listing.filters.availabilityInStock'] }));
    await user.click(inDialog.getByRole('button', { name: az['listing.filters.reset'] }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(
      inDialog.getByRole('group', { name: az['listing.filters.availability'] }),
    ).toBeInTheDocument();
  });
});
