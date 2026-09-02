import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { QuickFilterChips } from './QuickFilterChips';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
}));

function renderChips(values: Record<string, string> = {}) {
  const setValues = vi.fn();
  render(
    <I18nProvider initialDictionary={az}>
      <QuickFilterChips
        values={values}
        setValues={setValues}
        onToggleCredit={vi.fn()}
        onToggleBarter={vi.fn()}
      />
    </I18nProvider>,
  );
  return setValues;
}

describe('QuickFilterChips availability', () => {
  it('renders Satışdadır and Sifarişlə toggles in the filter sheet', () => {
    renderChips();
    expect(
      screen.getByRole('button', { name: az['listing.filters.availabilityInStock'] }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: az['listing.filters.availabilityByOrder'] }),
    ).toBeInTheDocument();
  });

  it('sets availableByOrder=false when Satışdadır is chosen', async () => {
    const user = userEvent.setup();
    const setValues = renderChips();
    await user.click(screen.getByRole('button', { name: az['listing.filters.availabilityInStock'] }));
    const updater = setValues.mock.calls[0][0] as (prev: Record<string, string>) => Record<string, string>;
    expect(updater({})).toEqual({ availableByOrder: 'false' });
  });
});
