'use client';

import { useState } from 'react';
import { Button, cn } from '@/design-system';
import { ShareIcon } from '@cars/ui/icons';
import { useToast } from '@cars/ui/overlays';
import { absoluteUrl } from '@cars/shared/seo';
import { useI18n } from '@/shared/contexts/I18nContext';
import { localizeHref } from '@/shared/i18n/localizeHref';

interface ShareListingButtonProps {
  title: string;
  slug: string;
  className?: string;
  /**
   * `overlay`: icon-only circular control that sits directly on the gallery photo
   * (top-right, next to the favorite heart) — mirrors FavoriteButton's overlay
   * variant and the mobile app's detail-screen share action.
   */
  variant?: 'default' | 'overlay';
  /** Mirrors FavoriteButton's own prop — the two sit side by side as matching-diameter
   * chips, so when one grows on desktop the other has to as well (istifadəçi only asked
   * about the save icon, but leaving share at the old size would break that pairing). */
  biggerOnDesktop?: boolean;
}

export function ShareListingButton({ title, slug, className, variant = 'default', biggerOnDesktop = false }: ShareListingButtonProps) {
  const { t, locale } = useI18n();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const url = absoluteUrl(localizeHref(locale, `/elanlar/${slug}`));

  async function handleShare() {
    if (busy) return;
    setBusy(true);
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title, url });
        return;
      }

      await navigator.clipboard.writeText(url);
      toast.success(t('share.copied'));
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      try {
        await navigator.clipboard.writeText(url);
        toast.success(t('share.copied'));
      } catch {
        toast.error(t('share.failed'));
      }
    } finally {
      setBusy(false);
    }
  }

  if (variant === 'overlay') {
    return (
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={handleShare}
        disabled={busy}
        aria-label={t('share.listing')}
        title={t('share.listing')}
        // White circular chip with a dark glyph — same treatment as FavoriteButton's
        // overlay variant and the app's _GalleryActionSurface. Tap area ~44px.
        // sm:h-8 sm:w-8 alongside the plain h-8 w-8 is required, not decorative — the
        // underlying Button's size="icon" sets h-11 w-11 sm:h-10 sm:w-10, and
        // tailwind-merge only cancels a class sharing the exact same responsive prefix
        // (see Button.tsx's own comment on this and FavoriteButton's matching fix), so an
        // unprefixed h-8 w-8 alone leaves sm:h-10/w-10 in effect from 640px up — this was
        // rendering at 40px, visibly bigger than FavoriteButton's matching 32px chip.
        className={cn(
          'relative h-8 w-8 sm:h-8 sm:w-8 rounded-full border border-gray-200 bg-white/90 shadow-sm backdrop-blur-sm hover:bg-white disabled:opacity-60',
          "before:absolute before:-inset-1.5 before:content-['']",
          biggerOnDesktop && 'lg:h-10 lg:w-10',
          className,
        )}
      >
        <ShareIcon size={16} className={cn('text-gray-600', biggerOnDesktop && 'lg:w-5 lg:h-5')} />
      </Button>
    );
  }

  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      leftIcon={<ShareIcon size={16} />}
      onClick={handleShare}
      disabled={busy}
      // Visual size unchanged, tappable area expanded to ~44px via an invisible
      // pseudo-element — see docs/SEO_TODO.md's mobile tap-target audit.
      className={cn('relative !h-8 px-2.5 text-sm', "before:absolute before:-inset-1.5 before:content-['']", className)}
    >
      {t('share.listing')}
    </Button>
  );
}
