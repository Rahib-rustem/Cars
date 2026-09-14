import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { ToastProvider } from '@cars/ui/overlays';
import { GalleryActionsOverlay } from './GalleryActionsOverlay';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => '/',
}));

vi.mock('@/shared/contexts/FavoritesContext', () => ({
  useFavorites: () => ({
    loaded: true,
    isFavorited: () => false,
    add: vi.fn(),
    remove: vi.fn(),
  }),
  LocalFavoritesLimitError: class LocalFavoritesLimitError extends Error {},
}));

function renderOverlay() {
  return render(
    <ToastProvider>
      <I18nProvider initialDictionary={az}>
        <GalleryActionsOverlay carId={10679} shareSlug="10679-bmw-320" shareTitle="2019 BMW 320" />
      </I18nProvider>
    </ToastProvider>,
  );
}

describe('GalleryActionsOverlay', () => {
  it('pins share + favorite to the photo top-right at every breakpoint', () => {
    const { container } = renderOverlay();
    const cluster = container.firstElementChild;
    expect(cluster).toHaveClass('right-2', 'top-2');
    expect(cluster).not.toHaveClass('lg:hidden');
    expect(container.querySelectorAll('button')).toHaveLength(2);
  });

  it('renders share as an icon-only white circular chip (no text label)', () => {
    const { getByRole } = renderOverlay();
    const share = getByRole('button', { name: az['share.listing'] });
    expect(share).toHaveClass('rounded-full', 'bg-white/90');
    expect(share).toHaveTextContent('');
  });

  it('renders save (bookmark) as a matching white circular chip', () => {
    const { getByRole } = renderOverlay();
    const save = getByRole('button', { name: az['favorites.add'] });
    expect(save).toHaveClass('rounded-full', 'bg-white/90');
    expect(save).toHaveTextContent('');
  });
});
