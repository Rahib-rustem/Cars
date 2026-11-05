'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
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
import {
  BadgeCheckIcon,
  BuildingIcon,
  ChevronDownIcon,
  ImageIcon,
  InfoIcon,
  LocationIcon,
  SparkleIcon,
} from '@cars/ui/icons';
import { FileUpload, type FileUploadHandle } from '@cars/ui/file-upload';
import { AddressChipInput, WorkingHoursPicker } from '@cars/ui/components';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { AsyncStatus, type DealerSalon, type SalonProfileData } from '@cars/types';
import { getApiErrorMessage } from '@cars/shared/errors';
import type { TranslationKey } from '@cars/shared/i18n';
import { dashboardApi } from '@/modules/dashboard/services/dashboardApi';
import { importMediaFromUrl, resolveMediaUploadErrorMessage, uploadFileViaPresign } from '@/shared/hooks/useMediaUpload';
import { fileContentHash, isDuplicateImageHash } from '@/shared/utils/fileHash';
import { validateDealerImageFile } from '@cars/shared/media';
import { writeSalonPreviewDraft } from '@/modules/dashboard/services/salonPreviewDraft';
import { PUBLIC_SHOWROOM_PROGRAM_ENABLED } from '@cars/shared/product';
import {
  TAGLINE_MAX,
  firstMissingRequiredField,
  toPayload,
  validateSalonFields,
  type FormState,
} from './salonFormUtils';

const MAX_COVERS = 5;

type SalonAction = 'draft' | 'submit' | 'activate' | 'deactivate';

function resolveCoverUrls(p?: SalonProfileData | null): string[] {
  const fromList = (p?.coverPhotoUrls ?? [])
    .map((u) => u?.trim())
    .filter((u): u is string => Boolean(u));
  if (fromList.length > 0) return [...new Set(fromList)];
  const single = p?.coverPhotoUrl?.trim();
  return single ? [single] : [];
}

function resolveAddresses(p?: SalonProfileData | null): string[] {
  const fromList = (p?.addresses ?? [])
    .map((a) => a?.trim())
    .filter((a): a is string => Boolean(a));
  if (fromList.length > 0) return [...new Set(fromList)];
  const single = p?.address?.trim();
  return single ? [single] : [];
}

function fromProfile(p?: SalonProfileData | null, fallbackName = ''): FormState {
  const addresses = resolveAddresses(p);
  return {
    companyName: p?.companyName ?? fallbackName,
    description: p?.description ?? '',
    tagline: p?.tagline ?? '',
    logoUrl: p?.logoUrl ?? '',
    coverPhotoUrls: resolveCoverUrls(p),
    website: p?.website ?? '',
    address: addresses[0] ?? '',
    addresses,
    city: p?.city ?? '',
    phone: p?.phone ?? '',
    email: p?.email ?? '',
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

type SalonSectionKey = 'basic' | 'media' | 'about' | 'contact' | 'services';

/** Only these fields are ever validated (§ salonFormUtils) — used to auto-open the section
 *  a field error actually lives in, since a collapsed section's content isn't in the DOM. */
const FIELD_SECTION: Partial<Record<keyof FormState, SalonSectionKey>> = {
  companyName: 'basic',
  tagline: 'basic',
  email: 'contact',
};

/**
 * Collapsible section — icon + title, and either the hint (open) or a one-line summary of
 * what's already filled in (collapsed), so nothing reads as silently hidden. Every section
 * stays mounted in form state either way; only its content is hidden while collapsed.
 */
function AccordionSection({
  icon,
  title,
  hint,
  summary,
  open,
  onToggle,
  first = false,
  children,
}: {
  icon: ReactNode;
  title: string;
  hint?: string;
  summary: string;
  open: boolean;
  onToggle: () => void;
  /** Skips the top border/padding — for the section right under the intro row. */
  first?: boolean;
  children: ReactNode;
}) {
  return (
    <section className={cn('border-t border-gray-100 pt-6', first && 'border-t-0 pt-0')}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center gap-3 text-left"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-600">
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-semibold text-gray-900">{title}</h2>
          <p className="mt-0.5 truncate text-xs text-gray-500">{open ? hint : summary}</p>
        </div>
        <ChevronDownIcon
          size={16}
          className={cn('shrink-0 text-gray-400 transition-transform', open && 'rotate-180')}
        />
      </button>
      {open && <div className="mt-4 space-y-4">{children}</div>}
    </section>
  );
}

/** A whole clickable card reads as a real choice — a bare checkbox+label row doesn't, for a business capability picker. */
function ServiceToggle({
  label,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <label
      className={cn(
        'flex items-center gap-3 rounded-xl border px-4 py-3 transition-colors',
        checked ? 'border-primary-300 bg-primary-50/60' : 'border-gray-200 bg-white hover:border-gray-300',
        disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
      )}
    >
      <Checkbox
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
      />
      <span className={cn('text-sm font-medium', checked ? 'text-primary-800' : 'text-gray-700')}>
        {label}
      </span>
    </label>
  );
}

export function SalonVerificationView() {
  const { t } = useI18n();
  const { user } = useAuth();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [salon, setSalon] = useState<DealerSalon | null>(null);
  const [form, setForm] = useState<FormState>(fromProfile(null));
  const [loadError, setLoadError] = useState('');
  const [actionStatus, setActionStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [actionKind, setActionKind] = useState<SalonAction | null>(null);
  const [actionError, setActionError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof FormState, TranslationKey>>>({});
  const [mediaBusy, setMediaBusy] = useState(false);
  const logoUploadRef = useRef<FileUploadHandle>(null);
  const coverUploadRef = useRef<FileUploadHandle>(null);
  // See BusinessApplicationView's identical refs for why a duplicate has
  // to be caught on the file's own content hash, before it ever uploads.
  const logoHashRef = useRef<string | null>(null);
  const coverHashesRef = useRef<Map<string, string>>(new Map());
  // "Basic" opens by default (the anchor section); the rest start collapsed behind a
  // one-line summary so the page reads as a short overview, not a wall of inputs.
  const [openSections, setOpenSections] = useState<Record<SalonSectionKey, boolean>>({
    basic: true,
    media: false,
    about: false,
    contact: false,
    services: false,
  });

  function toggleSection(key: SalonSectionKey) {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  /** A collapsed section's content isn't mounted, so a field error inside it is invisible
   *  (and the scroll-to-invalid-field logic below would find nothing) unless we open it first. */
  function openSectionsWithErrors(errors: Partial<Record<keyof FormState, TranslationKey>>) {
    const keys = Object.keys(errors) as (keyof FormState)[];
    const sections = keys.map((k) => FIELD_SECTION[k]).filter((s): s is SalonSectionKey => Boolean(s));
    if (sections.length === 0) return;
    setOpenSections((prev) => {
      const next = { ...prev };
      sections.forEach((s) => { next[s] = true; });
      return next;
    });
  }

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
    if (fieldErrors[key]) setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
  }

  /** The logo/cover rule before anything is sent (a picked file, and a pasted link the browser
   * could download) — before 2026-10-31 only type/size were checked here, a cover of the wrong
   * shape went up and came back refused (UPLOAD-INVENTORY INV-008). */
  async function validateDealerImage(file: File, mediaType: 'LOGO' | 'COVER'): Promise<void> {
    try {
      await validateDealerImageFile(file, mediaType);
    } catch (err: unknown) {
      throw new Error(resolveMediaUploadErrorMessage(err, t('common.error'), t));
    }
  }

  async function handleUploadFile(file: File, mediaType: 'LOGO' | 'COVER'): Promise<string> {
    await validateDealerImage(file, mediaType);
    const hash = await fileContentHash(file);
    const isDuplicate = isDuplicateImageHash(hash, {
      logoHash: logoHashRef.current,
      coverHashes: coverHashesRef.current.values(),
    });
    if (isDuplicate) throw new Error(t('media.duplicateImage'));
    setMediaBusy(true);
    setActionError('');
    try {
      const url = await uploadFileViaPresign(file, mediaType);
      if (mediaType === 'LOGO') logoHashRef.current = hash;
      else coverHashesRef.current.set(url, hash);
      return url;
    } catch (err: unknown) {
      throw new Error(resolveMediaUploadErrorMessage(err, t('common.error'), t));
    } finally {
      setMediaBusy(false);
    }
  }

  async function handleImportUrl(url: string, mediaType: 'LOGO' | 'COVER'): Promise<string> {
    setMediaBusy(true);
    setActionError('');
    try {
      return await importMediaFromUrl(url, mediaType);
    } catch (err: unknown) {
      throw new Error(resolveMediaUploadErrorMessage(err, t('common.error'), t));
    } finally {
      setMediaBusy(false);
    }
  }

  /** Stage logo/cover changes locally only — persisted when the dealer saves/submits the form. */
  function setMediaField(patch: Partial<Pick<FormState, 'logoUrl' | 'coverPhotoUrls'>>) {
    setForm((prev) => ({ ...prev, ...patch }));
  }

  /** Uploads any locally-staged logo/cover files, then builds the payload from the real URLs. */
  async function buildPayloadWithFlush() {
    const [logoUrl, coverPhotoUrls] = await Promise.all([
      logoUploadRef.current?.flush() ?? form.logoUrl,
      coverUploadRef.current?.flush() ?? form.coverPhotoUrls,
    ]);
    return toPayload({
      ...form,
      logoUrl: typeof logoUrl === 'string' ? logoUrl : form.logoUrl,
      coverPhotoUrls: Array.isArray(coverPhotoUrls) ? coverPhotoUrls : form.coverPhotoUrls,
    });
  }

  /** Stash the in-progress draft (not yet saved) so the standalone preview route can render it. */
  function openPreview() {
    writeSalonPreviewDraft({
      companyName: form.companyName,
      tagline: form.tagline,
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

  // One-line "what's already here" summary per section, shown while collapsed.
  const basicSummary = form.companyName.trim()
    ? [form.companyName.trim(), form.tagline.trim()].filter(Boolean).join(' · ')
    : t('dash.salon.section.empty');

  const mediaSummaryParts: string[] = [];
  if (form.logoUrl) mediaSummaryParts.push(t('dash.salon.summary.hasLogo'));
  if (form.coverPhotoUrls.length > 0) {
    mediaSummaryParts.push(t('dash.salon.summary.coverCount', { count: String(form.coverPhotoUrls.length) }));
  }
  const mediaSummary = mediaSummaryParts.length > 0 ? mediaSummaryParts.join(' · ') : t('dash.salon.section.empty');

  const aboutTrimmed = form.description.trim();
  const aboutSummary = aboutTrimmed
    ? (aboutTrimmed.length > 70 ? `${aboutTrimmed.slice(0, 70)}…` : aboutTrimmed)
    : t('dash.salon.section.empty');

  const contactFilledCount = [
    form.addresses.length > 0,
    Boolean(form.phone.trim()),
    Boolean(form.whatsapp.trim()),
    Boolean(form.email.trim()),
    Boolean(form.workingHours.trim()),
  ].filter(Boolean).length;
  const contactSummary = contactFilledCount > 0
    ? t('dash.salon.summary.contactCount', { count: String(contactFilledCount), total: '5' })
    : t('dash.salon.section.empty');

  const servicesCount = [
    form.offersFinancing, form.offersTradeIn, form.offersWarranty, form.offersTestDrive,
  ].filter(Boolean).length;
  const servicesSummary = servicesCount > 0
    ? t('dash.salon.summary.servicesCount', { count: String(servicesCount) })
    : t('dash.salon.section.empty');

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('dash.salon.title')}</h1>
        <p className="mt-1 text-sm text-gray-500">{t('dash.salon.subtitle')}</p>
      </div>

      {loadError && <Alert variant="error">{loadError}</Alert>}

      {salon?.profileChangeStatus === 'PENDING' && (
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="orange">{t('dash.salon.profilePending')}</Badge>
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

            {salon?.canActivate ? (
              <Button
                size="sm"
                isLoading={actionKind === 'activate'}
                disabled={busy}
                onClick={() => {
                  const missing = firstMissingRequiredField(
                    {
                      ...form,
                      companyName: salon.published?.companyName ?? form.companyName,
                      addresses: resolveAddresses(salon.published).length
                        ? resolveAddresses(salon.published)
                        : form.addresses,
                      city: salon.published?.city ?? form.city,
                      workingHours: salon.published?.workingHours ?? form.workingHours,
                      logoUrl: salon.published?.logoUrl ?? form.logoUrl,
                      coverPhotoUrls: resolveCoverUrls(salon.published).length
                        ? resolveCoverUrls(salon.published)
                        : form.coverPhotoUrls,
                      description: salon.published?.description ?? form.description,
                    },
                    logoUploadRef.current?.hasPending() ?? false,
                    coverUploadRef.current?.hasPending() ?? false,
                  );
                  if (missing) {
                    setActionError(t(missing.message));
                    setFieldErrors((prev) => ({ ...prev, [missing.field]: missing.message }));
                    openSectionsWithErrors({ [missing.field]: missing.message });
                    // The activate button sits in its own card above the long form — without
                    // this, the actual missing field (and its error text) is off-screen, and
                    // the click reads as having done nothing at all.
                    requestAnimationFrame(() => {
                      const firstInvalid = document.querySelector<HTMLElement>('[aria-invalid="true"]');
                      firstInvalid?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      firstInvalid?.focus();
                    });
                    return;
                  }
                  runAction('activate', () => dashboardApi.activateSalon());
                }}
              >
                {t('dash.salon.activate')}
              </Button>
            ) : null}
            {/* Same actionError shown again down by the full form — but that copy is out of
             * view from this card, which is exactly what made a blocked activate click look
             * like it did nothing. Keep both: this one is what the user standing right here
             * actually sees. */}
            {actionError && <Alert variant="error">{actionError}</Alert>}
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
              const errors = validateSalonFields(
                form,
                logoUploadRef.current?.hasPending() ?? false,
                coverUploadRef.current?.hasPending() ?? false,
              );
              if (Object.keys(errors).length > 0) {
                setFieldErrors(errors);
                openSectionsWithErrors(errors);
                setActionError('');
                requestAnimationFrame(() => {
                  const firstInvalid = document.querySelector<HTMLElement>('[aria-invalid="true"]');
                  firstInvalid?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  firstInvalid?.focus();
                });
                return;
              }
              setFieldErrors({});
              runAction('submit', async () => dashboardApi.submitSalon(await buildPayloadWithFlush()));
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

            <AccordionSection
              first
              icon={<BuildingIcon size={18} />}
              title={t('dash.salon.section.basic')}
              hint={t('dash.salon.section.basicHint')}
              summary={basicSummary}
              open={openSections.basic}
              onToggle={() => toggleSection('basic')}
            >
              <Input
                label={t('dash.salon.form.companyName')}
                value={form.companyName}
                error={fieldErrors.companyName && t(fieldErrors.companyName)}
                onChange={(e) => setField('companyName', e.target.value)}
                required
                disabled={!canEdit}
              />
              <Input
                label={t('dash.salon.form.tagline')}
                value={form.tagline}
                hint={t('dash.salon.form.taglineHint')}
                error={fieldErrors.tagline && t(fieldErrors.tagline)}
                onChange={(e) => setField('tagline', e.target.value)}
                maxLength={TAGLINE_MAX}
                disabled={!canEdit}
              />
            </AccordionSection>

            <AccordionSection
              icon={<ImageIcon size={18} />}
              title={t('dash.salon.section.media')}
              hint={t('dash.salon.section.mediaHint')}
              summary={mediaSummary}
              open={openSections.media}
              onToggle={() => toggleSection('media')}
            >
              <div className="flex flex-col gap-5 rounded-2xl border border-gray-200 bg-gray-50/60 p-4 sm:flex-row sm:p-5">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-700">{t('dash.salon.form.logo')}</p>
                  <p className="text-xs text-gray-500">{t('dash.salon.form.logoHint')}</p>
                  <FileUpload
                    ref={logoUploadRef}
                    deferUpload
                    variant="avatar"
                    validateFile={(file) => validateDealerImage(file, 'LOGO')}
                    value={form.logoUrl}
                    onChange={(v) => {
                      const next = typeof v === 'string' ? v : v[0] ?? '';
                      if (!next) logoHashRef.current = null;
                      setMediaField({ logoUrl: next });
                    }}
                    onUploadFile={(file) => handleUploadFile(file, 'LOGO')}
                    onImportUrl={(url) => handleImportUrl(url, 'LOGO')}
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
                  {fieldErrors.logoUrl && (
                    <p aria-invalid="true" className="text-xs text-red-600">{t(fieldErrors.logoUrl)}</p>
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-2 border-t border-gray-200 pt-5 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                  <p className="text-sm font-medium text-gray-700">{t('dash.salon.form.cover')}</p>
                  <p className="text-xs text-gray-500">{t('dash.salon.form.coverHint')}</p>
                  <FileUpload
                    ref={coverUploadRef}
                    deferUpload
                    variant="cover"
                    validateFile={(file) => validateDealerImage(file, 'COVER')}
                    multiple
                    maxFiles={MAX_COVERS}
                    value={form.coverPhotoUrls}
                    onChange={(v) => {
                      const next = Array.isArray(v) ? v : v ? [v] : [];
                      for (const url of Array.from(coverHashesRef.current.keys())) {
                        if (!next.includes(url)) coverHashesRef.current.delete(url);
                      }
                      setMediaField({ coverPhotoUrls: next });
                    }}
                    onUploadFile={(file) => handleUploadFile(file, 'COVER')}
                    onImportUrl={(url) => handleImportUrl(url, 'COVER')}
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
                  {fieldErrors.coverPhotoUrls && (
                    <p aria-invalid="true" className="text-xs text-red-600">{t(fieldErrors.coverPhotoUrls)}</p>
                  )}
                </div>
              </div>
            </AccordionSection>

            <AccordionSection
              icon={<InfoIcon size={18} />}
              title={t('dash.salon.section.about')}
              hint={t('dash.salon.section.aboutHint')}
              summary={aboutSummary}
              open={openSections.about}
              onToggle={() => toggleSection('about')}
            >
              <Textarea
                label={t('dash.salon.form.description')}
                value={form.description}
                error={fieldErrors.description && t(fieldErrors.description)}
                onChange={(e) => setField('description', e.target.value)}
                rows={4}
                disabled={!canEdit}
                maxLength={4000}
              />
            </AccordionSection>

            <AccordionSection
              icon={<LocationIcon size={18} />}
              title={t('dash.salon.section.contact')}
              hint={t('dash.salon.section.contactHint')}
              summary={contactSummary}
              open={openSections.contact}
              onToggle={() => toggleSection('contact')}
            >
              <div className="space-y-4 rounded-xl border border-gray-100 bg-gray-50/50 p-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-gray-700">
                    {t('dash.verify.form.address')}
                  </label>
                  <p className="text-xs text-gray-500">{t('dash.salon.form.addressHint')}</p>
                  <AddressChipInput
                    value={form.addresses}
                    onChange={(addresses) => {
                      setForm((prev) => ({ ...prev, addresses, address: addresses[0] ?? '' }));
                      if (fieldErrors.addresses) setFieldErrors((prev) => ({ ...prev, addresses: undefined }));
                    }}
                    placeholder={t('dash.verify.form.addressPlaceholder')}
                    disabled={!canEdit}
                    error={fieldErrors.addresses && t(fieldErrors.addresses)}
                    labels={{ add: t('action.add'), remove: t('action.delete') }}
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-gray-700">{t('dash.salon.loginPhone')}</label>
                <div className="flex h-11 items-center rounded-xl border border-gray-200 bg-gray-50 px-4 text-sm text-gray-600">
                  {user?.phone || '—'}
                </div>
                <p className="text-xs text-gray-500">{t('dash.salon.loginPhoneHint')}</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label={t('dash.salon.form.website')}
                  value={form.website}
                  onChange={(e) => setField('website', e.target.value)}
                  placeholder={t('common.placeholder.url')}
                  disabled={!canEdit}
                />
                <Input
                  label={t('dash.salon.form.phone')}
                  value={form.phone}
                  error={fieldErrors.phone && t(fieldErrors.phone)}
                  onChange={(e) => setField('phone', e.target.value)}
                  disabled={!canEdit}
                />
                <Input
                  label={t('dealer.whatsapp')}
                  value={form.whatsapp}
                  error={fieldErrors.whatsapp && t(fieldErrors.whatsapp)}
                  onChange={(e) => setField('whatsapp', e.target.value)}
                  disabled={!canEdit}
                />
                <Input
                  label={t('dash.salon.form.email')}
                  type="email"
                  value={form.email}
                  error={fieldErrors.email && t(fieldErrors.email)}
                  onChange={(e) => setField('email', e.target.value)}
                  hint={t('dash.salon.form.emailHint')}
                  disabled={!canEdit}
                />
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-gray-700">
                    {t('dash.salon.form.hours')}
                  </label>
                  <WorkingHoursPicker
                    value={form.workingHours}
                    onChange={(v) => setField('workingHours', v)}
                    disabled={!canEdit}
                    error={fieldErrors.workingHours && t(fieldErrors.workingHours)}
                    labels={{
                      from: t('dash.salon.form.hoursFrom'),
                      to: t('dash.salon.form.hoursTo'),
                      select: t('dash.salon.form.hoursSelect'),
                      dayFrom: t('dash.salon.form.hoursDayFrom'),
                      dayTo: t('dash.salon.form.hoursDayTo'),
                      everyDay: t('dash.salon.form.hoursEveryDay'),
                      days: [
                        t('dash.salon.form.hoursDay.mon'),
                        t('dash.salon.form.hoursDay.tue'),
                        t('dash.salon.form.hoursDay.wed'),
                        t('dash.salon.form.hoursDay.thu'),
                        t('dash.salon.form.hoursDay.fri'),
                        t('dash.salon.form.hoursDay.sat'),
                        t('dash.salon.form.hoursDay.sun'),
                      ],
                    }}
                  />
                </div>
              </div>
            </AccordionSection>

            <AccordionSection
              icon={<SparkleIcon size={18} />}
              title={t('dash.salon.section.services')}
              hint={t('dash.salon.section.servicesHint')}
              summary={servicesSummary}
              open={openSections.services}
              onToggle={() => toggleSection('services')}
            >
              <div className="grid gap-2.5 sm:grid-cols-2">
                <ServiceToggle
                  label={t('dealer.finance')}
                  checked={form.offersFinancing}
                  onChange={(v) => setField('offersFinancing', v)}
                  disabled={!canEdit}
                />
                <ServiceToggle
                  label={t('dealer.tradeIn')}
                  checked={form.offersTradeIn}
                  onChange={(v) => setField('offersTradeIn', v)}
                  disabled={!canEdit}
                />
                <ServiceToggle
                  label={t('dealer.warranty')}
                  checked={form.offersWarranty}
                  onChange={(v) => setField('offersWarranty', v)}
                  disabled={!canEdit}
                />
                <ServiceToggle
                  label={t('dealer.testDrive')}
                  checked={form.offersTestDrive}
                  onChange={(v) => setField('offersTestDrive', v)}
                  disabled={!canEdit}
                />
              </div>
            </AccordionSection>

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
                  onClick={() => runAction('draft', async () => dashboardApi.saveSalonDraft(await buildPayloadWithFlush()))}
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
