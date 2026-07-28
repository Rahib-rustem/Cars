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
    <div className={cn('flex items-center gap-1.5', className)}>
      <span className="text-xs text-gray-500">
        {t('car.listingId', { id: String(listingId) })}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-7 w-7 text-gray-400 hover:text-gray-700"
        aria-label={copied ? t('car.listingId.copied') : t('car.listingId.copy')}
        onClick={handleCopy}
      >
        {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
      </Button>
    </div>
  );
}
