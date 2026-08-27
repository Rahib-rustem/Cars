import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import az from '@cars/shared/i18n/translations/az';
import { I18nProvider } from '@/shared/contexts/I18nContext';
import { ToastProvider } from '@cars/ui/overlays';
import { GalleryFavoriteOverlay } from './GalleryFavoriteOverlay';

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

describe('GalleryFavoriteOverlay', () => {
  it('pins the favorite control to the photo top-right on mobile web only', () => {
    const { container } = render(
      <ToastProvider>
        <I18nProvider initialDictionary={az}>
          <GalleryFavoriteOverlay carId={10679} />
        </I18nProvider>
      </ToastProvider>,
    );
    expect(container.firstElementChild).toHaveClass('right-2', 'top-2', 'lg:hidden');
    expect(container.firstElementChild).not.toHaveClass('lg:flex');
    const button = container.querySelector('button');
    expect(button).not.toHaveClass('bg-black/50');
    expect(button).toHaveClass('bg-transparent', 'h-8', 'w-8');
    expect(button).not.toHaveClass('h-6', 'w-6');
  });
});
