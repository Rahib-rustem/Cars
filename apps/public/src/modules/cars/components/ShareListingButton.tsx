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
}

export function ShareListingButton({ title, slug, className }: ShareListingButtonProps) {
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
