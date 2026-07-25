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
}

export function FavoriteButton({ carId, size = 'md', className, onChanged }: FavoriteButtonProps) {
  const { t } = useI18n();
  const toast = useToast();
  const { loaded, isFavorited, add, remove } = useFavorites();
  const [busy, setBusy] = useState(false);

  const favorited = loaded && isFavorited(carId);
  const iconSize = size === 'sm' ? 18 : 20;
  const btnSize = size === 'sm' ? 'h-8 w-8' : 'h-10 w-10';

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
        'rounded-full border bg-white/90 shadow-sm backdrop-blur-sm',
        'hover:bg-white disabled:opacity-60',
        favorited
          ? 'border-red-200 text-red-500 hover:text-red-500'
          : 'border-gray-200 text-gray-500 hover:text-red-500',
        btnSize,
        className,
      )}
    >
      <HeartIcon
        size={iconSize}
        className={cn(favorited && 'fill-current')}
      />
    </Button>
  );
}
