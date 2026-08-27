import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { GalleryListingIdOverlay, ListingIdChip } from './ListingIdChip';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
}));

function renderChip(ui: React.ReactElement) {
  return render(<I18nProvider initialDictionary={az}>{ui}</I18nProvider>);
}

describe('ListingIdChip', () => {
  it('shows the listing number in the default (breadcrumb) style', () => {
    const { container } = renderChip(<ListingIdChip listingId={10679} />);
    expect(screen.getByText(az['car.listingId'].replace('{{id}}', '10679'))).toBeInTheDocument();
    expect(container.firstElementChild).not.toHaveClass('bg-black/60');
  });

  it('uses a dark pill when sitting on a photo', () => {
    const { container } = renderChip(<GalleryListingIdOverlay listingId={10679} />);
    expect(container.firstElementChild).toHaveClass('bg-black/60', 'py-1', 'px-2.5');
    expect(container.firstElementChild).not.toHaveClass('h-6');
    expect(screen.getByText(az['car.listingId'].replace('{{id}}', '10679'))).toBeInTheDocument();
    expect(screen.getByRole('button', { name: az['car.listingId.copy'] })).toHaveClass(
      '!h-[13px]',
      '!max-h-[13px]',
    );
  });

  it('copies the listing id to the clipboard', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    renderChip(<ListingIdChip listingId={10679} />);
    await user.click(screen.getByRole('button', { name: az['car.listingId.copy'] }));

    expect(writeText).toHaveBeenCalledWith('10679');
    expect(screen.getByRole('button', { name: az['car.listingId.copied'] })).toBeInTheDocument();
  });
});

describe('GalleryListingIdOverlay', () => {
  it('pins the listing id to the photo top-right on mobile web only', () => {
    const { container } = renderChip(<GalleryListingIdOverlay listingId={10679} />);
    expect(container.firstElementChild).toHaveClass('right-2', 'top-2', 'lg:hidden', 'py-1');
    expect(container.firstElementChild).not.toHaveClass('lg:block');
  });
});
