'use client';

import { useState } from 'react';
import { Button, cn } from '@/design-system';
import { CheckIcon, CopyIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';

interface ListingIdChipProps {
  listingId: number;
  className?: string;
}

export function ListingIdChip({ listingId, className }: ListingIdChipProps) {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);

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
    <div className={cn('flex shrink-0 items-center gap-2 whitespace-nowrap', className)}>
      <span aria-hidden className="h-4 w-px shrink-0 bg-gray-300" />
      <div className="flex items-center gap-0.5">
        <span className="text-xs text-gray-500">
          <span className="lg:hidden">{t('car.listingId.short', { id: String(listingId) })}</span>
          <span className="hidden lg:inline">{t('car.listingId', { id: String(listingId) })}</span>
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          // Visual size stays compact, tappable area expanded to ~44px via an invisible
          // pseudo-element — see docs/SEO_TODO.md's mobile tap-target audit.
          className="relative h-7 w-7 text-gray-400 before:absolute before:-inset-2 before:content-[''] hover:text-gray-700"
          aria-label={copied ? t('car.listingId.copied') : t('car.listingId.copy')}
          onClick={handleCopy}
        >
          {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
        </Button>
      </div>
    </div>
  );
}
