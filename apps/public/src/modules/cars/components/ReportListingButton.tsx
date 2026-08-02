'use client';

import { useState } from 'react';
import { Button } from '@/design-system';
import { AlertIcon } from '@cars/ui/icons';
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
      <Button variant="secondary" size="sm" className={className} onClick={() => setOpen(true)}>
        <AlertIcon size={16} />
        {t('listing.report.action')}
      </Button>
      <ReportListingModal open={open} onClose={() => setOpen(false)} carId={carId} />
    </>
  );
}
