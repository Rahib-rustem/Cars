'use client';

import { useState } from 'react';
import { Button, cn } from '@/design-system';
import { BookmarkIcon } from '@cars/ui/icons';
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
   * `overlay`: white circular chip (border/bg-white/90/shadow) for sitting directly on a
   * photo — same treatment as ShareListingButton's own `overlay` variant, since the two
   * sit side by side there (listing-detail gallery).
   * `default`: plain icon, no chip/circle around it — for sitting in a text
   * area on a plain white background (listing-detail header, card footer),
   * where a bordered white-on-white circle would just read as visual noise.
   */
  variant?: 'default' | 'overlay';
  /** Bumps the box/icon up one notch at lg+ only, mobile unchanged — istifadəçi: "Yadda
   * saxla iconu mobil üçün ok dur amma desktopda balacadır ... desktopda size bir az
   * artıraq amma mobilə toxunmadan". */
  biggerOnDesktop?: boolean;
}

export function FavoriteButton({
  carId,
  size = 'md',
  className,
  onChanged,
  variant = 'default',
  biggerOnDesktop = false,
}: FavoriteButtonProps) {
  const { t } = useI18n();
  const toast = useToast();
  const { loaded, isFavorited, add, remove } = useFavorites();
  const [busy, setBusy] = useState(false);

  const favorited = loaded && isFavorited(carId);
  const overlay = variant === 'overlay';
  const iconSize = size === 'sm' ? 12 : 16;
  /** `default` hugs the box tightly to the icon (a couple px of padding) so the icon itself
   * can sit right at a corner without a visibly oversized, mostly-empty circle around it —
   * `overlay` keeps a bigger box (legibility/consistency sitting on a photo). The tappable
   * area is still expanded to Google/Lighthouse's ~44px minimum via an invisible
   * pseudo-element regardless of this visual box size — see docs/SEO_TODO.md.
   *
   * Every size below repeats itself with an sm: prefix — the underlying Button's
   * size="icon" sets h-11 w-11 sm:h-10 sm:w-10, and tailwind-merge only cancels a class
   * sharing the exact same responsive prefix (see Button.tsx's own comment on this), so an
   * unprefixed override alone leaves sm:h-10/w-10 in effect from 640px up, ballooning the
   * box back to 40px there while it stays correctly sized below that — which is exactly
   * why this looked fine on mobile but had a big gap on desktop. */
  const btnSize = overlay
    ? size === 'sm'
      ? 'h-6 w-6 sm:h-6 sm:w-6'
      : 'h-8 w-8 sm:h-8 sm:w-8'
    : size === 'sm'
      ? 'h-4 w-4 sm:h-4 sm:w-4'
      : 'h-5 w-5 sm:h-5 sm:w-5';
  const tapAreaExpand = size === 'sm' ? 'before:-inset-2.5' : 'before:-inset-1.5';
  // lg: only — mobile stays exactly as-is (istifadəçi: "mobilə toxunmadan"). Same
  // cancel-the-competing-breakpoint caveat as above: a bare lg:h-10 does override cleanly
  // here since nothing else in btnSize already claims the lg: prefix.
  // Card footer's `default` variant starts much smaller (sm: 16px box/12px icon) than the
  // gallery's `overlay` chip (32px+), so it gets its own, more modest bump — istifadəçi:
  // "listing cardlarda save iconu normaldan balacadır, desktopda bir az böyüdək amma yalnız
  // desktopda" (mobile web + mobile app already read fine, left untouched).
  const desktopBump = biggerOnDesktop ? (overlay ? 'lg:h-10 lg:w-10' : 'lg:h-5 lg:w-5') : '';
  const desktopIconBump = biggerOnDesktop ? (overlay ? 'lg:w-5 lg:h-5' : 'lg:w-4 lg:h-4') : '';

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
          ? 'border border-gray-200 bg-white/90 shadow-sm backdrop-blur-sm hover:bg-white'
          // No hover/active background — just cursor:pointer (default on <button>). Must
          // explicitly override hover:bg-gray-100/active:bg-gray-200 from the underlying
          // Button's own variant="ghost" styles (packages/ui/Button.tsx) — omitting a
          // hover class here doesn't remove ghost's, it just leaves it in effect.
          : 'border-transparent bg-transparent shadow-none hover:bg-transparent active:bg-transparent',
        btnSize,
        desktopBump,
        className,
      )}
    >
      {/* Save (bookmark), not like (heart) — a primary-tinted fill once saved (both variants),
       * same as ShareIcon's own gray-600 glyph on its matching white chip. */}
      <BookmarkIcon
        size={iconSize}
        className={cn(
          desktopIconBump,
          favorited && 'fill-current',
          favorited ? 'text-primary-600' : overlay ? 'text-gray-600' : 'text-gray-500',
        )}
      />
    </Button>
  );
}
