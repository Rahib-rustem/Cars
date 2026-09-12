'use client';

import { useState } from 'react';
import { Button, cn } from '@/design-system';
import { FlagIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { ReportListingModal } from './ReportListingModal';

interface ReportListingButtonProps {
  carId: number;
  className?: string;
}

export function ReportListingButton({ carId, className }: ReportListingButtonProps) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Quiet, matching the mobile app's own "Elanı şikayət et" action —
          a plain muted text+icon link, not a bordered secondary button.
          It's a low-priority, easy-to-misfire action (reporting someone's
          listing) sitting right next to the primary contact actions, so it
          shouldn't visually compete with them the way a bordered pill does. */}
      <Button variant="ghost" size="sm" className={cn('gap-1.5 px-2 text-gray-500 hover:text-gray-700', className)} onClick={() => setOpen(true)}>
        <FlagIcon size={15} />
        {t('listing.report.action')}
      </Button>
      <ReportListingModal open={open} onClose={() => setOpen(false)} carId={carId} />
    </>
  );
}
