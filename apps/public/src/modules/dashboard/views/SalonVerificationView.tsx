'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Alert,
  Button,
  Card,
  CardBody,
  Checkbox,
  Input,
  SalonVerificationSkeleton,
  Textarea,
  Badge,
  cn,
} from '@/design-system';
import { BadgeCheckIcon, BuildingIcon } from '@cars/ui/icons';
import { FileUpload } from '@cars/ui/file-upload';
import { useI18n } from '@/shared/contexts/I18nContext';
import { AsyncStatus, type DealerSalon, type SalonProfileData } from '@cars/types';
import { getApiErrorMessage } from '@cars/shared/errors';
import type { TranslationKey } from '@cars/shared/i18n';
import { dashboardApi } from '@/modules/dashboard/services/dashboardApi';
import { importMediaFromUrl, uploadFileViaPresign } from '@/shared/hooks/useMediaUpload';
import { validateImageFile } from '@cars/shared/media';
import { SalonPreviewCard } from '@/modules/dealers/components/SalonPreviewCard';
import { writeSalonPreviewDraft } from '@/modules/dashboard/services/salonPreviewDraft';
import { PUBLIC_SHOWROOM_PROGRAM_ENABLED } from '@cars/shared/product';

const MAX_COVERS = 5;

type SalonAction = 'draft' | 'submit' | 'activate' | 'deactivate';

type FormState = {
  companyName: string;
  description: string;
  logoUrl: string;
  coverPhotoUrls: string[];
  website: string;
  address: string;
  city: string;
  phone: string;
  whatsapp: string;
  workingHours: string;
  businessRegNo: string;
  taxId: string;
  documents: string[];
  offersFinancing: boolean;
  offersTradeIn: boolean;
  offersWarranty: boolean;
  offersTestDrive: boolean;
};

function resolveCoverUrls(p?: SalonProfileData | null): string[] {
  const fromList = (p?.coverPhotoUrls ?? [])
    .map((u) => u?.trim())
    .filter((u): u is string => Boolean(u));
  if (fromList.length > 0) return [...new Set(fromList)];
  const single = p?.coverPhotoUrl?.trim();
  return single ? [single] : [];
}

function fromProfile(p?: SalonProfileData | null, fallbackName = ''): FormState {
  return {
    companyName: p?.companyName ?? fallbackName,
    description: p?.description ?? '',
    logoUrl: p?.logoUrl ?? '',
    coverPhotoUrls: resolveCoverUrls(p),
    website: p?.website ?? '',
    address: p?.address ?? '',
    city: p?.city ?? '',
    phone: p?.phone ?? '',
    whatsapp: p?.whatsapp ?? '',
    workingHours: p?.workingHours ?? '',
    businessRegNo: p?.businessRegNo ?? '',
    taxId: p?.taxId ?? '',
    documents: p?.documents ?? [],
    offersFinancing: Boolean(p?.offersFinancing),
    offersTradeIn: Boolean(p?.offersTradeIn),
    offersWarranty: Boolean(p?.offersWarranty),
    offersTestDrive: Boolean(p?.offersTestDrive),
  };
}

function toPayload(form: FormState) {
  const covers = form.coverPhotoUrls.filter(Boolean);
  return {
    companyName: form.companyName.trim() || undefined,
    description: form.description.trim() || undefined,
    logoUrl: form.logoUrl || undefined,
    coverPhotoUrl: covers[0] || undefined,
    coverPhotoUrls: covers,
    website: form.website.trim() || undefined,
    address: form.address.trim() || undefined,
    city: form.city.trim() || undefined,
    phone: form.phone.trim() || undefined,
    whatsapp: form.whatsapp.trim() || undefined,
    workingHours: form.workingHours.trim() || undefined,
    businessRegNo: form.businessRegNo.trim() || undefined,
    taxId: form.taxId.trim() || undefined,
    // Preserve verification docs (no longer edited in UI)
    documents: form.documents,
    offersFinancing: form.offersFinancing,
    offersTradeIn: form.offersTradeIn,
    offersWarranty: form.offersWarranty,
    offersTestDrive: form.offersTestDrive,
  };
}

/** Returns i18n error key for first missing required field, or null if complete. */
function firstMissingRequiredKey(form: FormState): TranslationKey | null {
  if (!form.companyName.trim()) return 'error.salon.company_required';
  if (!form.address.trim()) return 'error.salon.address_required';
  if (!form.city.trim()) return 'error.salon.city_required';
  if (!form.phone.trim()) return 'error.salon.phone_required';
  if (!form.whatsapp.trim()) return 'error.salon.whatsapp_required';
  if (!form.workingHours.trim()) return 'error.salon.hours_required';
  if (!form.description.trim()) return 'error.salon.description_required';
  if (!form.logoUrl.trim()) return 'error.salon.logo_required';
  if (form.coverPhotoUrls.length === 0) return 'error.salon.cover_required';
  return null;
}

export function SalonVerificationView() {
  const { t } = useI18n();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [salon, setSalon] = useState<DealerSalon | null>(null);
  const [form, setForm] = useState<FormState>(fromProfile(null));
  const [loadError, setLoadError] = useState('');
  const [actionStatus, setActionStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [actionKind, setActionKind] = useState<SalonAction | null>(null);
  const [actionError, setActionError] = useState('');
  const [mediaBusy, setMediaBusy] = useState(false);

  useEffect(() => {
    dashboardApi
      .getSalon()
      .then((s) => {
        setSalon(s);
        const source = s.pending ?? s.published;
        setForm(fromProfile(source, s.published?.companyName ?? ''));
      })
      .catch((err: unknown) => setLoadError(getApiErrorMessage(err, t('common.error'), t)))
      .finally(() => setLoading(false));
  }, [t]);

  const pendingReview =
    salon?.salonStatus === 'PENDING_REVIEW' || salon?.profileChangeStatus === 'PENDING';
  const rejected = salon?.profileChangeStatus === 'REJECTED';
  const ready = salon?.salonStatus === 'READY';
  const active = salon?.salonStatus === 'ACTIVE';
  const canEdit = salon?.canEdit !== false && !pendingReview;
  const busy = mediaBusy || actionStatus === AsyncStatus.LOADING;

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function setBool(key: 'offersFinancing' | 'offersTradeIn' | 'offersWarranty' | 'offersTestDrive') {
    return (e: { target: { checked: boolean } }) => setField(key, e.target.checked);
  }

  async function handleUploadFile(file: File): Promise<string> {
    const check = validateImageFile(file);
    if (!check.ok) {
      throw new Error(t('dash.verify.error.image'));
    }
    setMediaBusy(true);
    setActionError('');
    try {
      return await uploadFileViaPresign(file, 'IMAGE');
    } finally {
      setMediaBusy(false);
    }
  }

  async function handleImportUrl(url: string): Promise<string> {
    setMediaBusy(true);
    setActionError('');
    try {
      return await importMediaFromUrl(url);
    } finally {
      setMediaBusy(false);
    }
  }

  /** Stage logo/cover changes locally only — persisted when the dealer saves/submits the form. */
  function setMediaField(patch: Partial<Pick<FormState, 'logoUrl' | 'coverPhotoUrls'>>) {
    setForm((prev) => ({ ...prev, ...patch }));
  }

  /** Resolves what the public page will show — published data where live, falling back to the draft form. */
  function resolvePreviewData() {
    return {
      coverUrls: resolveCoverUrls(salon?.published).length
        ? resolveCoverUrls(salon?.published)
        : form.coverPhotoUrls,
      logoUrl: salon?.published?.logoUrl || form.logoUrl,
      companyName: salon?.published?.companyName || form.companyName,
      address: salon?.published?.address || form.address,
      city: salon?.published?.city || form.city,
      phone: salon?.published?.phone || form.phone,
      workingHours: salon?.published?.workingHours || form.workingHours,
      description: salon?.published?.description || form.description,
      verified: salon?.verified,
    };
  }

  /** Stash the in-progress draft (not yet saved) so the standalone preview route can render it. */
  function openPreview() {
    writeSalonPreviewDraft({
      companyName: form.companyName,
      description: form.description,
      logoUrl: form.logoUrl,
      coverPhotoUrls: form.coverPhotoUrls,
      address: form.address,
      city: form.city,
      phone: form.phone,
      workingHours: form.workingHours,
    });
    router.push('/dashboard/verification/preview');
  }

  async function runAction(kind: SalonAction, fn: () => Promise<DealerSalon>) {
    setActionKind(kind);
    setActionStatus(AsyncStatus.LOADING);
    setActionError('');
    try {
      const next = await fn();
      setSalon(next);
      const source = next.pending ?? next.published;
      setForm(fromProfile(source, next.published?.companyName ?? ''));
      setActionKind(null);
      setActionStatus(AsyncStatus.SUCCESS);
    } catch (err: unknown) {
      setActionKind(null);
      setActionError(getApiErrorMessage(err, t('common.error'), t));
      setActionStatus(AsyncStatus.ERROR);
    }
  }

  if (loading) return <SalonVerificationSkeleton />;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('dash.salon.title')}</h1>
        <p className="mt-1 text-sm text-gray-500">{t('dash.salon.subtitle')}</p>
      </div>

      {loadError && <Alert variant="error">{loadError}</Alert>}

      {salon && (
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full',
                salon.verified ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-400',
              )}
            >
              <BadgeCheckIcon size={18} />
            </span>
            <div>
              <p
                className={cn(
                  'text-sm font-semibold',
                  salon.verified ? 'text-emerald-700' : 'text-gray-500',
                )}
              >
                {salon.verified ? t('dash.salon.verifyBadge.verified') : t('dash.salon.verifyBadge.notVerified')}
              </p>
              <p className="text-xs text-gray-400">{t(`dash.salon.status.${salon.salonStatus}`)}</p>
            </div>
          </div>
          {salon.profileChangeStatus === 'PENDING' && (
            <Badge variant="orange">{t('dash.salon.profilePending')}</Badge>
          )}
        </div>
      )}

      {active && (
        <Card>
          <CardBody className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <BadgeCheckIcon size={22} />
            </span>
            <div className="flex-1">
              <p className="font-semibold text-gray-900">{t('dash.salon.active.title')}</p>
              <p className="mt-1 text-sm text-gray-600">
                {t(PUBLIC_SHOWROOM_PROGRAM_ENABLED ? 'dash.salon.active.desc' : 'dash.salon.active.descPending')}
              </p>
              {salon?.canDeactivate && (
                <Button
                  className="mt-3"
                  variant="secondary"
                  size="sm"
                  isLoading={actionKind === 'deactivate'}
                  disabled={busy}
                  onClick={() => runAction('deactivate', () => dashboardApi.deactivateSalon())}
                >
                  {t('dash.salon.deactivate')}
                </Button>
              )}
            </div>
          </CardBody>
        </Card>
      )}

      {ready && !pendingReview && (
        <Card>
          <CardBody className="space-y-4">
            <div>
              <p className="font-semibold text-gray-900">{t('dash.salon.ready.title')}</p>
              <p className="mt-1 text-sm text-gray-600">{t('dash.salon.ready.desc')}</p>
            </div>

            <SalonPreviewCard data={resolvePreviewData()} />

            {salon?.canActivate ? (
              <Button
                size="sm"
                isLoading={actionKind === 'activate'}
                disabled={busy}
                onClick={() => {
                  const missing = firstMissingRequiredKey({
                    ...form,
                    companyName: salon.published?.companyName ?? form.companyName,
                    address: salon.published?.address ?? form.address,
                    city: salon.published?.city ?? form.city,
                    phone: salon.published?.phone ?? form.phone,
                    whatsapp: salon.published?.whatsapp ?? form.whatsapp,
                    workingHours: salon.published?.workingHours ?? form.workingHours,
                    logoUrl: salon.published?.logoUrl ?? form.logoUrl,
                    coverPhotoUrls: resolveCoverUrls(salon.published).length
                      ? resolveCoverUrls(salon.published)
                      : form.coverPhotoUrls,
                    description: salon.published?.description ?? form.description,
                  });
                  if (missing) {
                    setActionError(t(missing));
                    return;
                  }
                  runAction('activate', () => dashboardApi.activateSalon());
                }}
              >
                {t('dash.salon.activate')}
              </Button>
            ) : null}
          </CardBody>
        </Card>
      )}

      {pendingReview && (
        <Card>
          <CardBody className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600">
              <BuildingIcon size={22} />
            </span>
            <div>
              <p className="font-semibold text-gray-900">{t('dash.salon.pending.title')}</p>
              <p className="mt-1 text-sm text-gray-600">{t('dash.salon.pending.desc')}</p>
            </div>
          </CardBody>
        </Card>
      )}

      {rejected && (
        <Alert variant="error">
          <p className="font-semibold">{t('dash.salon.rejected.title')}</p>
          {salon?.profileRejectReason && (
            <p className="mt-1 text-sm">{salon.profileRejectReason}</p>
          )}
          <p className="mt-2 text-sm">{t('dash.salon.rejected.desc')}</p>
        </Alert>
      )}

      {active && salon?.published && (
        <Card>
          <CardBody className="space-y-1 text-sm text-gray-600">
            <p className="font-medium text-gray-900">{t('dash.salon.publishedPreview')}</p>
            <p>{salon.published.companyName}</p>
            {salon.published.website && <p>{salon.published.website}</p>}
            {salon.published.address && <p>{salon.published.address}</p>}
          </CardBody>
        </Card>
      )}

      <Card>
        <CardBody>
          <form
            noValidate
            className="space-y-6"
            onSubmit={(e) => {
              e.preventDefault();
              if (busy) return;
              const missing = firstMissingRequiredKey(form);
              if (missing) {
                setActionError(t(missing));
                return;
              }
              runAction('submit', () => dashboardApi.submitSalon(toPayload(form)));
            }}
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm text-gray-600">{t('dash.salon.form.intro')}</p>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="shrink-0"
                onClick={openPreview}
              >
                {t('dash.salon.preview.show')}
              </Button>
            </div>

            <section className="space-y-4">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
                {t('dash.salon.section.basic')}
              </h2>
              <Input
                label={t('dash.salon.form.companyName')}
                value={form.companyName}
                onChange={(e) => setField('companyName', e.target.value)}
                required
                disabled={!canEdit}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label={t('dash.verify.form.taxId')}
                  value={form.taxId}
                  onChange={(e) => setField('taxId', e.target.value)}
                  disabled={!canEdit}
                />
                <Input
                  label={t('dash.verify.form.regNo')}
                  value={form.businessRegNo}
                  onChange={(e) => setField('businessRegNo', e.target.value)}
                  disabled={!canEdit}
                />
              </div>
              <Textarea
                label={t('dash.salon.form.description')}
                value={form.description}
                onChange={(e) => setField('description', e.target.value)}
                rows={4}
                required
                disabled={!canEdit}
              />
              <Textarea
                label={t('dash.verify.form.address')}
                value={form.address}
                onChange={(e) => setField('address', e.target.value)}
                placeholder={t('dash.verify.form.addressPlaceholder')}
                rows={3}
                required
                disabled={!canEdit}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label={t('dealer.city')}
                  value={form.city}
                  onChange={(e) => setField('city', e.target.value)}
                  required
                  disabled={!canEdit}
                />
                <Input
                  label={t('dash.salon.form.phone')}
                  value={form.phone}
                  onChange={(e) => setField('phone', e.target.value)}
                  required
                  disabled={!canEdit}
                />
                <Input
                  label={t('dealer.whatsapp')}
                  value={form.whatsapp}
                  onChange={(e) => setField('whatsapp', e.target.value)}
                  required
                  disabled={!canEdit}
                />
                <Input
                  label={t('dash.salon.form.hours')}
                  value={form.workingHours}
                  onChange={(e) => setField('workingHours', e.target.value)}
                  required
                  disabled={!canEdit}
                />
              </div>
              <Input
                label={t('dash.salon.form.website')}
                value={form.website}
                onChange={(e) => setField('website', e.target.value)}
                placeholder={t('common.placeholder.url')}
                disabled={!canEdit}
              />
            </section>

            <section className="space-y-4">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
                {t('dash.salon.section.media')}
              </h2>
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-700">
                    {t('dash.salon.form.logo')}
                    <span className="ml-1 text-red-500">*</span>
                  </p>
                  <FileUpload
                    variant="avatar"
                    value={form.logoUrl}
                    onChange={(v) => {
                      setMediaField({
                        logoUrl: typeof v === 'string' ? v : v[0] ?? '',
                      });
                    }}
                    onUploadFile={handleUploadFile}
                    onImportUrl={handleImportUrl}
                    maxFiles={1}
                    disabled={!canEdit}
                    labels={{
                      dropHint: t('fileUpload.dropHint'),
                      browse: t('fileUpload.browse'),
                      orPasteUrl: t('fileUpload.orPasteUrl'),
                      urlPlaceholder: t('fileUpload.urlPlaceholder'),
                      addUrl: t('fileUpload.addUrl'),
                      uploading: t('fileUpload.uploading'),
                      remove: t('action.delete'),
                      maxReached: t('fileUpload.maxReached'),
                      invalidUrl: t('fileUpload.invalidUrl'),
                    }}
                    onError={(msg) => setActionError(msg)}
                  />
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-700">
                    {t('dash.salon.form.cover')}
                    <span className="ml-1 text-red-500">*</span>
                  </p>
                  <p className="text-xs text-gray-500">{t('dash.salon.form.coverHint')}</p>
                  <FileUpload
                    variant="cover"
                    multiple
                    maxFiles={MAX_COVERS}
                    value={form.coverPhotoUrls}
                    onChange={(v) => {
                      setMediaField({
                        coverPhotoUrls: Array.isArray(v) ? v : v ? [v] : [],
                      });
                    }}
                    onUploadFile={handleUploadFile}
                    onImportUrl={handleImportUrl}
                    disabled={!canEdit}
                    labels={{
                      dropHint: t('fileUpload.dropHint'),
                      browse: t('fileUpload.browse'),
                      orPasteUrl: t('fileUpload.orPasteUrl'),
                      urlPlaceholder: t('fileUpload.urlPlaceholder'),
                      addUrl: t('fileUpload.addUrl'),
                      uploading: t('fileUpload.uploading'),
                      remove: t('action.delete'),
                      maxReached: t('fileUpload.maxReached'),
                      invalidUrl: t('fileUpload.invalidUrl'),
                    }}
                    onError={(msg) => setActionError(msg)}
                  />
                </div>
              </div>
            </section>

            <section className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500">
                {t('dash.salon.section.services')}
              </h2>
              <div className="grid gap-2 sm:grid-cols-2">
                <Checkbox
                  label={t('dealer.finance')}
                  checked={form.offersFinancing}
                  onChange={setBool('offersFinancing')}
                  disabled={!canEdit}
                />
                <Checkbox
                  label={t('dealer.tradeIn')}
                  checked={form.offersTradeIn}
                  onChange={setBool('offersTradeIn')}
                  disabled={!canEdit}
                />
                <Checkbox
                  label={t('dealer.warranty')}
                  checked={form.offersWarranty}
                  onChange={setBool('offersWarranty')}
                  disabled={!canEdit}
                />
                <Checkbox
                  label={t('dealer.testDrive')}
                  checked={form.offersTestDrive}
                  onChange={setBool('offersTestDrive')}
                  disabled={!canEdit}
                />
              </div>
            </section>

            {actionError && <Alert variant="error">{actionError}</Alert>}
            {actionStatus === AsyncStatus.SUCCESS && !pendingReview && (
              <Alert variant="success">{t('dash.salon.saved')}</Alert>
            )}

            <div className="flex flex-wrap gap-2 border-t border-gray-100 pt-4">
              {canEdit && (
                <Button
                  type="button"
                  variant="secondary"
                  disabled={busy}
                  isLoading={actionKind === 'draft'}
                  onClick={() => runAction('draft', () => dashboardApi.saveSalonDraft(toPayload(form)))}
                >
                  {t('dash.salon.saveDraft')}
                </Button>
              )}
              {canEdit && salon?.canSubmit !== false && (
                <Button
                  type="submit"
                  disabled={busy}
                  isLoading={actionKind === 'submit'}
                >
                  {t('dash.salon.submit')}
                </Button>
              )}
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
