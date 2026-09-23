'use client';

import { useEffect, useState } from 'react';
import { Button, cn } from '@/design-system';
import { FlagIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { apiClient } from '@/shared/libs/api';
import { ReportListingModal } from './ReportListingModal';

interface ReportListingButtonProps {
  carId: number;
  className?: string;
}

export function ReportListingButton({ carId, className }: ReportListingButtonProps) {
  const { t } = useI18n();
  const { isAuthenticated } = useAuth();
  const [open, setOpen] = useState(false);
  // Undecided (not just "known false") while anonymous or still loading — an anonymous
  // visitor may well have already reported this in a previous session, but there's no way
  // to know without a session; the modal's own auth step still runs the real check via the
  // 409 path on submit either way, this is purely a proactive UX shortcut when we can.
  const [reported, setReported] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    apiClient
      .get<{ reported: boolean }>(`/cars/${carId}/reports/me`)
      .then((res) => {
        if (!cancelled) setReported(res.data.reported);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [carId, isAuthenticated]);

  if (reported) {
    // Same "Elanı şikayət et" label stays in place — only the flag turns red and the
    // element goes inert (cursor-default, no hover state). The "already reported" copy
    // is a hover tooltip, not permanent page text.
    return (
      <span
        title={t('listing.report.alreadyReported')}
        className={cn('inline-flex cursor-default items-center gap-1.5 px-2 text-sm text-gray-500', className)}
      >
        {/* fill="currentColor" — FlagIcon is stroke-only by default (fill="none"), which
            would color just the outline; a "reported" indicator reads as a solid mark. */}
        <FlagIcon size={15} fill="currentColor" className="text-red-500" />
        {t('listing.report.action')}
      </span>
    );
  }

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
      <ReportListingModal
        open={open}
        onClose={() => setOpen(false)}
        carId={carId}
        onReported={() => setReported(true)}
      />
    </>
  );
}
