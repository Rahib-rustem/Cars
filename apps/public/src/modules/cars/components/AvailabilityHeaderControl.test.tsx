import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { AvailabilityHeaderControl } from './AvailabilityHeaderControl';

const nav = vi.hoisted(() => ({
  push: vi.fn(),
  path: '/elanlar',
  search: new URLSearchParams(),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: nav.push, replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => nav.path,
  useSearchParams: () => nav.search,
}));

function renderControl() {
  return render(
    <I18nProvider initialDictionary={az}>
      <AvailabilityHeaderControl />
    </I18nProvider>,
  );
}

describe('AvailabilityHeaderControl', () => {
  beforeEach(() => {
    nav.push.mockReset();
    nav.path = '/elanlar';
    nav.search = new URLSearchParams();
  });

  it('renders Hamısı / Satışdadır / Sifarişlə on the listing index', () => {
    renderControl();
    expect(screen.getByRole('group', { name: az['listing.filters.availability'] })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: az['listing.filters.availabilityAll'] })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: az['listing.filters.availabilityInStock'] }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: az['listing.filters.availabilityByOrder'] }),
    ).toBeInTheDocument();
    expect(screen.getByRole('group', { name: az['listing.filters.availability'] })).not.toHaveClass(
      'border',
    );
  });

  it('navigates to Satışdadır (in stock, not by order)', async () => {
    const user = userEvent.setup();
    renderControl();
    await user.click(screen.getByRole('button', { name: az['listing.filters.availabilityInStock'] }));
    expect(nav.push).toHaveBeenCalledWith('/elanlar?availableByOrder=false');
  });

  it('navigates to Sifarişlə and preserves other filters', async () => {
    const user = userEvent.setup();
    nav.search = new URLSearchParams('make=Ford&yearMin=2015');
    renderControl();
    await user.click(screen.getByRole('button', { name: az['listing.filters.availabilityByOrder'] }));
    expect(nav.push).toHaveBeenCalledWith('/elanlar?make=Ford&yearMin=2015&availableByOrder=true');
  });

  it('clears the param when Hamısı is chosen', async () => {
    const user = userEvent.setup();
    nav.search = new URLSearchParams('availableByOrder=false');
    renderControl();
    await user.click(screen.getByRole('button', { name: az['listing.filters.availabilityAll'] }));
    expect(nav.push).toHaveBeenCalledWith('/elanlar');
  });

  it('stays on the homepage when that is the catalog path', async () => {
    const user = userEvent.setup();
    nav.path = '/';
    renderControl();
    await user.click(screen.getByRole('button', { name: az['listing.filters.availabilityInStock'] }));
    expect(nav.push).toHaveBeenCalledWith('/?availableByOrder=false');
  });

  it('does not render on pages that never had this filter', () => {
    nav.path = '/elanlar/656-ford-fusion-north-america-2013';
    renderControl();
    expect(screen.queryByRole('group', { name: az['listing.filters.availability'] })).toBeNull();
  });
});
