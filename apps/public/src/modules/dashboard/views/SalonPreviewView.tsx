'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Alert, Button, SalonVerificationSkeleton } from '@/design-system';
import { ArrowLeftIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import type { DealerSalon } from '@cars/types';
import { getApiErrorMessage } from '@cars/shared/errors';
import { dashboardApi } from '@/modules/dashboard/services/dashboardApi';
import { SalonPreviewCard, type SalonPreviewData } from '@/modules/dealers/components/SalonPreviewCard';
import { readSalonPreviewDraft } from '@/modules/dashboard/services/salonPreviewDraft';

function resolveCoverUrls(p?: { coverPhotoUrl?: string | null; coverPhotoUrls?: string[] | null } | null): string[] {
  const fromList = (p?.coverPhotoUrls ?? []).map((u) => u?.trim()).filter((u): u is string => Boolean(u));
  if (fromList.length > 0) return [...new Set(fromList)];
  const single = p?.coverPhotoUrl?.trim();
  return single ? [single] : [];
}

export function SalonPreviewView() {
  const { t } = useI18n();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [salon, setSalon] = useState<DealerSalon | null>(null);
  const [loadError, setLoadError] = useState('');
  const [activating, setActivating] = useState(false);
  const [activateError, setActivateError] = useState('');

  useEffect(() => {
    dashboardApi
      .getSalon()
      .then(setSalon)
      .catch((err: unknown) => setLoadError(getApiErrorMessage(err, t('common.error'), t)))
      .finally(() => setLoading(false));
  }, [t]);

  async function handleActivate() {
    setActivating(true);
    setActivateError('');
    try {
      const next = await dashboardApi.activateSalon();
      setSalon(next);
    } catch (err: unknown) {
      setActivateError(getApiErrorMessage(err, t('common.error'), t));
    } finally {
      setActivating(false);
    }
  }

  if (loading) return <SalonVerificationSkeleton />;

  const draft = readSalonPreviewDraft();
  const source = salon?.pending ?? salon?.published;
  const data: SalonPreviewData = draft
    ? {
        coverUrls: draft.coverPhotoUrls,
        logoUrl: draft.logoUrl,
        companyName: draft.companyName,
        tagline: draft.tagline,
        address: draft.address,
        city: draft.city,
        phone: draft.phone || user?.phone,
        workingHours: draft.workingHours,
        description: draft.description,
        verified: salon?.verified,
      }
    : {
        coverUrls: resolveCoverUrls(source),
        logoUrl: source?.logoUrl,
        companyName: source?.companyName,
        tagline: source?.tagline,
        address: source?.address,
        city: source?.city,
        phone: source?.phone || user?.phone,
        verified: salon?.verified,
        workingHours: source?.workingHours,
        description: source?.description,
      };

  const isLive = salon?.salonStatus === 'ACTIVE';

  return (
    <div className="space-y-4">
      <Link
        href="/dashboard/verification"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900"
      >
        <ArrowLeftIcon size={16} />
        {t('action.back')}
      </Link>

      {loadError && <Alert variant="error">{loadError}</Alert>}

      {!loadError && (
        <>
          <Alert variant={isLive ? 'success' : 'info'}>
            {isLive ? t('dash.salon.preview.notice.live') : t('dash.salon.preview.notice.notLive')}
            {salon?.salonStatus && !isLive && (
              <>
                {' '}
                <span className="font-semibold">
                  {t('car.status')}: {t(`dash.salon.status.${salon.salonStatus}`)}
                </span>
              </>
            )}
          </Alert>

          <SalonPreviewCard data={data} />

          {activateError && <Alert variant="error">{activateError}</Alert>}

          <div className="flex flex-wrap gap-2">
            {salon?.canActivate && (
              <Button size="sm" isLoading={activating} disabled={activating} onClick={handleActivate}>
                {t('dash.salon.activate')}
              </Button>
            )}
            <Button asChild variant="secondary" size="sm">
              <Link href="/dashboard/verification">{t('dash.salon.preview.backToEdit')}</Link>
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
