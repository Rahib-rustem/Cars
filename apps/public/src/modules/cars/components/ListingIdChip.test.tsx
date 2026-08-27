import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { ListingIdChip } from './ListingIdChip';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
}));

function renderChip() {
  return render(
    <I18nProvider initialDictionary={az}>
      <ListingIdChip listingId={10679} />
    </I18nProvider>,
  );
}

describe('ListingIdChip', () => {
  it('shows the short listing number on mobile and the full label on desktop', () => {
    renderChip();
    const short = screen.getByText(az['car.listingId.short'].replace('{{id}}', '10679'));
    const full = screen.getByText(az['car.listingId'].replace('{{id}}', '10679'));
    expect(short).toHaveClass('lg:hidden');
    expect(full).toHaveClass('hidden', 'lg:inline');
    const chip = screen.getByRole('button', { name: az['car.listingId.copy'] }).parentElement
      ?.parentElement;
    expect(chip?.firstElementChild).toHaveAttribute('aria-hidden');
    expect(chip?.firstElementChild).toHaveClass('w-px', 'bg-gray-300');
  });

  it('copies the listing id to the clipboard', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    renderChip();
    await user.click(screen.getByRole('button', { name: az['car.listingId.copy'] }));

    expect(writeText).toHaveBeenCalledWith('10679');
    expect(screen.getByRole('button', { name: az['car.listingId.copied'] })).toBeInTheDocument();
  });
});
