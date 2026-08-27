'use client';

import { useState } from 'react';
import { Button, cn } from '@/design-system';
import { CheckIcon, CopyIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { GALLERY_OVERLAY_PILL } from './GalleryMetaOverlay';

interface ListingIdChipProps {
  listingId: number;
  className?: string;
  /** Dark pill for sitting on a photo. Default is the gray text used next to breadcrumbs. */
  variant?: 'default' | 'onPhoto';
}

export function ListingIdChip({ listingId, className, variant = 'default' }: ListingIdChipProps) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const onPhoto = variant === 'onPhoto';

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(String(listingId));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore — clipboard may be denied */
    }
  }

  return (
    <div className={cn(onPhoto ? 'contents' : 'flex items-center gap-1.5', className)}>
      <span className={onPhoto ? undefined : 'text-xs text-gray-500'}>
        {t('car.listingId', { id: String(listingId) })}
      </span>
      <Button
        type="button"
        variant="ghost"
        size={onPhoto ? 'auto' : 'icon'}
        // Visual size stays compact, tappable area expanded to ~44px via an invisible
        // pseudo-element — see docs/SEO_TODO.md's mobile tap-target audit.
        className={cn(
          'relative before:absolute before:-inset-2 before:content-[\'\']',
          onPhoto
            ? '!h-[13px] !max-h-[13px] !min-h-0 !w-[13px] shrink-0 p-0 leading-none text-white hover:bg-transparent hover:text-white active:bg-transparent'
            : 'h-7 w-7 text-gray-400 hover:text-gray-700',
        )}
        aria-label={copied ? t('car.listingId.copied') : t('car.listingId.copy')}
        onClick={handleCopy}
      >
        {copied ? <CheckIcon size={onPhoto ? 13 : 14} /> : <CopyIcon size={onPhoto ? 13 : 14} />}
      </Button>
    </div>
  );
}

/** Mobile web only — listing ID on the photo, top-right. Desktop keeps the chip
 * on the breadcrumb row (see CarDetailView). */
export function GalleryListingIdOverlay({ listingId }: { listingId: number }) {
  return (
    <div className={cn('absolute right-2 top-2 z-20 flex lg:hidden', GALLERY_OVERLAY_PILL)}>
      <span className="flex items-center gap-1">
        <ListingIdChip listingId={listingId} variant="onPhoto" />
      </span>
    </div>
  );
}
