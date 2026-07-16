'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  CardBody,
  Input,
  PageLoader,
  Textarea,
  Badge,
} from '@/design-system';
import { Checkbox } from '@cars/ui/data-table';
import { BadgeCheckIcon, BuildingIcon, UploadIcon, XIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { AsyncStatus, type DealerSalon, type SalonProfileData } from '@cars/types';
import { getApiErrorMessage } from '@cars/shared/errors';
import { dashboardApi } from '@/modules/dashboard/services/dashboardApi';
import { uploadFileViaPresign } from '@/shared/hooks/useMediaUpload';
import { validateImageFile } from '@cars/shared/media';
import { ListingImage } from '@/shared/components/ListingImage';

const MAX_DOCS = 5;

type FormState = {
  companyName: string;
  description: string;
  logoUrl: string;
  coverPhotoUrl: string;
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

function fromProfile(p?: SalonProfileData | null, fallbackName = ''): FormState {
  return {
    companyName: p?.companyName ?? fallbackName,
    description: p?.description ?? '',
    logoUrl: p?.logoUrl ?? '',
    coverPhotoUrl: p?.coverPhotoUrl ?? '',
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
  return {
    companyName: form.companyName.trim() || undefined,
    description: form.description.trim() || undefined,
    logoUrl: form.logoUrl || undefined,
    coverPhotoUrl: form.coverPhotoUrl || undefined,
    website: form.website.trim() || undefined,
    address: form.address.trim() || undefined,
    city: form.city.trim() || undefined,
    phone: form.phone.trim() || undefined,
    whatsapp: form.whatsapp.trim() || undefined,
    workingHours: form.workingHours.trim() || undefined,
    businessRegNo: form.businessRegNo.trim() || undefined,
    taxId: form.taxId.trim() || undefined,
    documents: form.documents.length ? form.documents : undefined,
    offersFinancing: form.offersFinancing,
    offersTradeIn: form.offersTradeIn,
    offersWarranty: form.offersWarranty,
    offersTestDrive: form.offersTestDrive,
  };
}

export function SalonVerificationView() {
  const { t } = useI18n();
  const logoRef = useRef<HTMLInputElement>(null);
  const coverRef = useRef<HTMLInputElement>(null);
  const docsRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(true);
  const [salon, setSalon] = useState<DealerSalon | null>(null);
  const [form, setForm] = useState<FormState>(fromProfile(null));
  const [loadError, setLoadError] = useState('');
  const [actionStatus, setActionStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [actionError, setActionError] = useState('');
  const [uploading, setUploading] = useState(false);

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

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function setBool(key: 'offersFinancing' | 'offersTradeIn' | 'offersWarranty' | 'offersTestDrive') {
    return (e: { target: { checked: boolean } }) => setField(key, e.target.checked);
  }

  async function uploadImage(
    files: FileList | null,
    onUrl: (url: string) => void,
  ) {
    if (!files?.[0]) return;
    setUploading(true);
    setActionError('');
    try {
      const check = validateImageFile(files[0]);
      if (!check.ok) {
        setActionError(t('dash.verify.error.image'));
        return;
      }
      onUrl(await uploadFileViaPresign(files[0], 'IMAGE'));
    } catch (err: unknown) {
      setActionError(getApiErrorMessage(err, t('common.error'), t));
    } finally {
      setUploading(false);
    }
  }

  async function uploadDocs(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    setActionError('');
    try {
      const next = [...form.documents];
      for (const file of Array.from(files)) {
        if (next.length >= MAX_DOCS) break;
        const check = validateImageFile(file);
        if (!check.ok) {
          setActionError(t('dash.verify.error.image'));
          continue;
        }
        next.push(await uploadFileViaPresign(file, 'IMAGE'));
      }
      setField('documents', next);
    } catch (err: unknown) {
      setActionError(getApiErrorMessage(err, t('common.error'), t));
    } finally {
      setUploading(false);
      if (docsRef.current) docsRef.current.value = '';
    }
  }

  async function runAction(fn: () => Promise<DealerSalon>) {
    setActionStatus(AsyncStatus.LOADING);
    setActionError('');
    try {
      const next = await fn();
      setSalon(next);
      const source = next.pending ?? next.published;
      setForm(fromProfile(source, next.published?.companyName ?? ''));
      setActionStatus(AsyncStatus.SUCCESS);
    } catch (err: unknown) {
      setActionError(getApiErrorMessage(err, t('common.error'), t));
      setActionStatus(AsyncStatus.ERROR);
    }
  }

  if (loading) return <PageLoader />;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('dash.salon.title')}</h1>
        <p className="mt-1 text-sm text-gray-500">{t('dash.salon.subtitle')}</p>
      </div>

      {loadError && <Alert variant="error">{loadError}</Alert>}

      {salon && (
        <div className="flex flex-wrap gap-2">
          <Badge variant={active ? 'green' : ready ? 'blue' : pendingReview ? 'orange' : 'gray'}>
            {t(`dash.salon.status.${salon.salonStatus}`)}
          </Badge>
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
              <p className="mt-1 text-sm text-gray-600">{t('dash.salon.active.desc')}</p>
              {salon?.canDeactivate && (
                <Button
                  className="mt-3"
                  variant="secondary"
                  size="sm"
                  isLoading={actionStatus === AsyncStatus.LOADING}
                  onClick={() => runAction(() => dashboardApi.deactivateSalon())}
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
          <CardBody className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sky-50 text-sky-600">
              <BadgeCheckIcon size={22} />
            </span>
            <div className="flex-1">
              <p className="font-semibold text-gray-900">{t('dash.salon.ready.title')}</p>
              <p className="mt-1 text-sm text-gray-600">{t('dash.salon.ready.desc')}</p>
              {salon?.canActivate && (
                <Button
                  className="mt-3"
                  size="sm"
                  isLoading={actionStatus === AsyncStatus.LOADING}
                  onClick={() => runAction(() => dashboardApi.activateSalon())}
                >
                  {t('dash.salon.activate')}
                </Button>
              )}
            </div>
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
            {salon.published.address && <p>{salon.published.address}</p>}
          </CardBody>
        </Card>
      )}

      <Card>
        <CardBody>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!form.address.trim()) {
                setActionError(t('dash.verify.error.address'));
                return;
              }
              runAction(() => dashboardApi.submitSalon(toPayload(form)));
            }}
          >
            <p className="text-sm text-gray-600">{t('dash.salon.form.intro')}</p>

            <Input
              label={t('dash.salon.form.companyName')}
              value={form.companyName}
              onChange={(e) => setField('companyName', e.target.value)}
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
                disabled={!canEdit}
              />
              <Input
                label={t('dash.salon.form.phone')}
                value={form.phone}
                onChange={(e) => setField('phone', e.target.value)}
                disabled={!canEdit}
              />
              <Input
                label={t('dealer.whatsapp')}
                value={form.whatsapp}
                onChange={(e) => setField('whatsapp', e.target.value)}
                disabled={!canEdit}
              />
              <Input
                label={t('dash.salon.form.hours')}
                value={form.workingHours}
                onChange={(e) => setField('workingHours', e.target.value)}
                disabled={!canEdit}
              />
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

            <Input
              label={t('dash.salon.form.website')}
              value={form.website}
              onChange={(e) => setField('website', e.target.value)}
              disabled={!canEdit}
            />

            <Textarea
              label={t('dash.salon.form.description')}
              value={form.description}
              onChange={(e) => setField('description', e.target.value)}
              rows={4}
              disabled={!canEdit}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-1.5 text-sm font-medium text-gray-700">{t('dash.salon.form.logo')}</p>
                {form.logoUrl && (
                  <div className="relative mb-2 h-16 w-16 overflow-hidden rounded-lg bg-gray-100">
                    <ListingImage src={form.logoUrl} alt="" fill className="object-cover" sizes="64px" />
                  </div>
                )}
                <input
                  ref={logoRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  tabIndex={-1}
                  onChange={(e) => uploadImage(e.target.files, (url) => setField('logoUrl', url))}
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  leftIcon={<UploadIcon size={16} />}
                  disabled={!canEdit || uploading}
                  isLoading={uploading}
                  onClick={() => logoRef.current?.click()}
                >
                  {t('dash.salon.form.uploadLogo')}
                </Button>
              </div>
              <div>
                <p className="mb-1.5 text-sm font-medium text-gray-700">{t('dash.salon.form.cover')}</p>
                {form.coverPhotoUrl && (
                  <div className="relative mb-2 h-16 w-full overflow-hidden rounded-lg bg-gray-100">
                    <ListingImage src={form.coverPhotoUrl} alt="" fill className="object-cover" sizes="200px" />
                  </div>
                )}
                <input
                  ref={coverRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  tabIndex={-1}
                  onChange={(e) => uploadImage(e.target.files, (url) => setField('coverPhotoUrl', url))}
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  leftIcon={<UploadIcon size={16} />}
                  disabled={!canEdit || uploading}
                  isLoading={uploading}
                  onClick={() => coverRef.current?.click()}
                >
                  {t('dash.salon.form.uploadCover')}
                </Button>
              </div>
            </div>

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

            <div>
              <p className="mb-1.5 text-sm font-medium text-gray-700">
                {t('dash.verify.form.documents')}
              </p>
              <p className="mb-2 text-xs text-gray-500">{t('dash.verify.form.documentsHint')}</p>
              {form.documents.length > 0 && (
                <div className="mb-3 space-y-2">
                  {form.documents.map((url) => (
                    <div
                      key={url}
                      className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2"
                    >
                      <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded bg-gray-100">
                        <ListingImage src={url} alt="" fill className="object-cover" sizes="40px" />
                      </div>
                      <span className="min-w-0 flex-1 truncate text-xs text-gray-500">{url}</span>
                      {canEdit && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label={t('action.delete')}
                          onClick={() =>
                            setField(
                              'documents',
                              form.documents.filter((u) => u !== url),
                            )
                          }
                        >
                          <XIcon size={16} />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
              <input
                ref={docsRef}
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                tabIndex={-1}
                onChange={(e) => uploadDocs(e.target.files)}
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                leftIcon={<UploadIcon size={16} />}
                disabled={!canEdit || uploading || form.documents.length >= MAX_DOCS}
                isLoading={uploading}
                onClick={() => docsRef.current?.click()}
              >
                {t('dash.verify.form.upload')}
              </Button>
            </div>

            {actionError && <Alert variant="error">{actionError}</Alert>}
            {actionStatus === AsyncStatus.SUCCESS && !pendingReview && (
              <Alert variant="success">{t('dash.salon.saved')}</Alert>
            )}

            <div className="flex flex-wrap gap-2">
              {canEdit && (
                <Button
                  type="button"
                  variant="secondary"
                  disabled={uploading}
                  isLoading={actionStatus === AsyncStatus.LOADING}
                  onClick={() => runAction(() => dashboardApi.saveSalonDraft(toPayload(form)))}
                >
                  {t('dash.salon.saveDraft')}
                </Button>
              )}
              {canEdit && salon?.canSubmit !== false && (
                <Button
                  type="submit"
                  disabled={uploading}
                  isLoading={actionStatus === AsyncStatus.LOADING}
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
