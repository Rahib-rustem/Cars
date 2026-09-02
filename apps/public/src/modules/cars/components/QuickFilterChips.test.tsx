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

function renderChips(
  values: Record<string, string> = {},
  overrides: Partial<{
    onToggleCredit: () => void;
    onToggleBarter: () => void;
  }> = {},
) {
  const setValues = vi.fn();
  return {
    setValues,
    ...render(
      <I18nProvider initialDictionary={az}>
        <QuickFilterChips
          values={values}
          setValues={setValues}
          onToggleCredit={overrides.onToggleCredit ?? vi.fn()}
          onToggleBarter={overrides.onToggleBarter ?? vi.fn()}
        />
      </I18nProvider>,
    ),
  };
}

describe('QuickFilterChips', () => {
  it('renders condition, availability, credit, and barter toggles', () => {
    renderChips();
    expect(screen.getByRole('group', { name: az['listing.filters.quickToggles'] })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: az['listing.filters.conditionNew'] })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: az['listing.filters.conditionUsed'] })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: az['listing.filters.availabilityInStock'] }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: az['listing.filters.availabilityByOrder'] }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: az['listing.filters.credit'] })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: az['listing.filters.barter'] })).toBeInTheDocument();
  });

  it('toggles in-stock availability (availableByOrder=false)', async () => {
    const user = userEvent.setup();
    const { setValues } = renderChips();
    await user.click(screen.getByRole('button', { name: az['listing.filters.availabilityInStock'] }));
    expect(setValues).toHaveBeenCalled();
    const updater = setValues.mock.calls[0][0] as (prev: Record<string, string>) => Record<string, string>;
    expect(updater({})).toEqual({ availableByOrder: 'false' });
  });
});
