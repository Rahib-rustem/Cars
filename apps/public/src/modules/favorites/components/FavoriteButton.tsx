'use client';

import { useState } from 'react';
import { Button, cn } from '@/design-system';
import { HeartIcon } from '@cars/ui/icons';
import { useToast } from '@cars/ui/overlays';
import { getApiErrorMessage } from '@cars/shared/errors';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useFavorites, LocalFavoritesLimitError } from '@/shared/contexts/FavoritesContext';

interface FavoriteButtonProps {
  carId: number;
  size?: 'sm' | 'md';
  className?: string;
  onChanged?: (favorited: boolean) => void;
  /**
   * `overlay`: for sitting directly on a photo (listing card thumbnail) — no
   * background/border, plain white icon (red when favorited) with a single
   * soft shadow for legibility against any photo, instead of a boxed button.
   */
  variant?: 'default' | 'overlay';
}

export function FavoriteButton({
  carId,
  size = 'md',
  className,
  onChanged,
  variant = 'default',
}: FavoriteButtonProps) {
  const { t } = useI18n();
  const toast = useToast();
  const { loaded, isFavorited, add, remove } = useFavorites();
  const [busy, setBusy] = useState(false);

  const favorited = loaded && isFavorited(carId);
  const overlay = variant === 'overlay';
  const iconSize = size === 'sm' ? 12 : 16;
  const btnSize = size === 'sm' ? 'h-6 w-6' : 'h-8 w-8';
  /** Visual size stays compact for dense card grids, but the tappable area is expanded
   * to Google/Lighthouse's ~44px minimum via an invisible pseudo-element rather than
   * growing the box itself — see docs/SEO_TODO.md's mobile tap-target audit. */
  const tapAreaExpand = size === 'sm' ? 'before:-inset-2.5' : 'before:-inset-1.5';

  async function handleClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();

    if (busy) return;
    setBusy(true);
    try {
      if (favorited) {
        await remove(carId);
        toast.success(t('favorites.removed'));
        onChanged?.(false);
      } else {
        await add(carId);
        toast.success(t('favorites.added'));
        onChanged?.(true);
      }
    } catch (err: unknown) {
      if (err instanceof LocalFavoritesLimitError) {
        toast.error(t('error.favorite.limit_reached'));
        return;
      }
      toast.error(getApiErrorMessage(err, t('common.error'), t));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={handleClick}
      disabled={busy}
      aria-label={favorited ? t('favorites.remove') : t('favorites.add')}
      title={favorited ? t('favorites.remove') : t('favorites.add')}
      aria-pressed={favorited}
      className={cn(
        'relative rounded-full disabled:opacity-60',
        "before:absolute before:content-['']",
        tapAreaExpand,
        overlay
          ? 'border-transparent bg-transparent shadow-none backdrop-blur-none hover:bg-black/10'
          : cn(
              'border bg-white/90 shadow-sm backdrop-blur-sm hover:bg-white',
              favorited ? 'border-red-200' : 'border-gray-200',
            ),
        btnSize,
        className,
      )}
    >
      <HeartIcon
        size={iconSize}
        className={cn(
          favorited && 'fill-current',
          overlay
            ? cn(
                favorited ? 'text-red-500' : 'text-white',
                '[filter:drop-shadow(0_1px_2px_rgba(0,0,0,0.5))]',
              )
            : favorited
              ? 'text-red-500'
              : 'text-gray-500 hover:text-red-500',
        )}
      />
    </Button>
  );
}
