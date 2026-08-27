import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { AvailabilityFilterField } from './PrimaryFilterFields';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
}));

function renderField(value = '', onChange = vi.fn()) {
  return render(
    <I18nProvider initialDictionary={az}>
      <AvailabilityFilterField value={value} onChange={onChange} />
    </I18nProvider>,
  );
}

describe('AvailabilityFilterField', () => {
  it('renders Hamısı / Satışdadır / Sifarişlə inside the filter sheet', () => {
    renderField();
    const group = screen.getByRole('group', { name: az['listing.filters.availability'] });
    expect(group).toBeInTheDocument();
    expect(group).toHaveClass('border');
    expect(screen.getByRole('button', { name: az['listing.filters.availabilityAll'] })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: az['listing.filters.availabilityInStock'] }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: az['listing.filters.availabilityByOrder'] }),
    ).toBeInTheDocument();
  });

  it('reports Satışdadır as in-stock (availableByOrder=false)', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderField('', onChange);
    await user.click(screen.getByRole('button', { name: az['listing.filters.availabilityInStock'] }));
    expect(onChange).toHaveBeenCalledWith('false');
  });
});
