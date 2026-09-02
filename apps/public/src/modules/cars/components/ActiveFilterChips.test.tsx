import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { ActiveFilterChips } from './ActiveFilterChips';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
}));

describe('ActiveFilterChips', () => {
  it('shows removable chips for active filters and clears all', async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();
    const onClearAll = vi.fn();

    render(
      <I18nProvider initialDictionary={az}>
        <ActiveFilterChips
          values={{ make: 'BMW', location: 'Bakı', creditAvailable: 'true' }}
          onRemove={onRemove}
          onClearAll={onClearAll}
        />
      </I18nProvider>,
    );

    expect(screen.getByText(`${az['car.make']}: BMW`)).toBeInTheDocument();
    expect(screen.getByText(`${az['car.location']}: Bakı`)).toBeInTheDocument();
    expect(screen.getByText(az['listing.filters.credit'])).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', {
        name: az['listing.filters.removeChip'].replace('{{label}}', `${az['car.make']}: BMW`),
      }),
    );
    expect(onRemove).toHaveBeenCalledWith({ location: 'Bakı', creditAvailable: 'true' });

    await user.click(screen.getByRole('button', { name: az['listing.filters.clearAll'] }));
    expect(onClearAll).toHaveBeenCalled();
  });

  it('renders nothing when no filters are active', () => {
    const { container } = render(
      <I18nProvider initialDictionary={az}>
        <ActiveFilterChips values={{}} onRemove={vi.fn()} onClearAll={vi.fn()} />
      </I18nProvider>,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
