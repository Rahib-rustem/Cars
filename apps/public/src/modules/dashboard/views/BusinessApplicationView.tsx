'use client';

import { validateDealerImageFile } from '@cars/shared/media';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Alert, Badge, Button, Card, CardBody, Checkbox, Input, Skeleton, Textarea } from '@/design-system';
import { WorkingHoursPicker, InfoTooltip, AddressChipInput } from '@cars/ui/components';
import { FileUpload, type FileUploadHandle } from '@cars/ui/file-upload';
import {
  CheckCircleIcon,
  ChevronDownIcon,
  ClockIcon,
  XCircleIcon,
  UserIcon,
  PhoneIcon,
  WhatsappIcon,
  BuildingIcon,
  GlobeIcon,
  MailIcon,
  SparkleIcon,
} from '@cars/ui/icons';
import { Breadcrumbs } from '@/shared/components/Breadcrumbs';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { AsyncStatus, type AuthResponse, type BusinessApplication } from '@cars/types';
import { dashboardApi } from '../services/dashboardApi';
import { authApi } from '@/modules/auth/services/authApi';
import { getApiErrorMessage } from '@cars/shared/errors';
import { uploadFileViaPresign, importMediaFromUrl, resolveMediaUploadErrorMessage } from '@/shared/hooks/useMediaUpload';
import { fileContentHash, isDuplicateImageHash } from '@/shared/utils/fileHash';
import { formatAzPhoneDisplay, normalizeAzPhone, parseAzPhoneInput } from '@/shared/utils/azPhone';
import { splitPersonName } from '@/shared/utils/personName';
import { MakeMultiChipPicker } from '../components/MakeMultiChipPicker';
import { BusinessApplicationOtpModal } from '../components/BusinessApplicationOtpModal';
import axios from 'axios';

const MAX_COVERS = 5;

interface BusinessApplicationViewProps {
  embedded?: boolean;
}

function asList(value: string | string[] | undefined): string[] {
  if (Array.isArray(value)) return value.filter(Boolean);
  return value ? [value] : [];
}

function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
      {children}
    </section>
  );
}

function StatusPanel({
  tone,
  icon,
  title,
  description,
  action,
}: {
  tone: 'pending' | 'approved' | 'rejected';
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  const tones = {
    pending: 'border-amber-200 bg-amber-50 text-amber-900',
    approved: 'border-emerald-200 bg-emerald-50 text-emerald-900',
    rejected: 'border-red-200 bg-red-50 text-red-900',
  } as const;
  const iconTone = {
    pending: 'text-amber-500',
    approved: 'text-emerald-600',
    rejected: 'text-red-600',
  } as const;

  return (
    <div className={`rounded-xl border px-4 py-4 ${tones[tone]}`}>
      <div className="flex gap-3">
        <span className={`mt-0.5 shrink-0 ${iconTone[tone]}`}>{icon}</span>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="font-semibold">{title}</p>
          <p className="text-sm opacity-90">{description}</p>
          {action ? <div className="pt-2">{action}</div> : null}
        </div>
      </div>
    </div>
  );
}

function FieldSkeleton() {
  return (
    <div className="space-y-1.5">
      <Skeleton className="h-3.5 w-28" />
      <Skeleton className="h-10 w-full rounded-lg" />
    </div>
  );
}

/** Mirrors the real form: breadcrumb + heading, then the applicant, business, collapsed
 * "more details" and submit blocks — so nothing jumps when the data resolves. */
function BusinessApplicationSkeleton({ embedded }: { embedded: boolean }) {
  return (
    <div className="mx-auto max-w-2xl space-y-5" aria-busy="true" aria-live="polite">
      {!embedded && (
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-44" />
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-72 max-w-full" />
        </div>
      )}
      <Card>
        <CardBody className="space-y-6">
          <div className="space-y-3">
            <Skeleton className="h-4 w-32" />
            <FieldSkeleton />
          </div>

          <div className="space-y-3">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-6 w-40 rounded-full" />
            <Skeleton className="h-20 w-full rounded-xl" />
            <FieldSkeleton />
            <div className="grid gap-3 sm:grid-cols-2">
              <FieldSkeleton />
              <FieldSkeleton />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <FieldSkeleton />
              <FieldSkeleton />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <FieldSkeleton />
              <FieldSkeleton />
            </div>
          </div>

          <Skeleton className="h-11 w-full rounded-xl" />
          <Skeleton className="h-10 w-36 rounded-lg" />
        </CardBody>
      </Card>
    </div>
  );
}

export function BusinessApplicationView({ embedded = false }: BusinessApplicationViewProps) {
  const { t } = useI18n();
  const { user, isLoading: authLoading, login, patchUser } = useAuth();
  const isGuest = !authLoading && !user;

  const [application, setApplication] = useState<BusinessApplication | null>(null);
  const [applicantName, setApplicantName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [tagline, setTagline] = useState('');
  const [website, setWebsite] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [addresses, setAddresses] = useState<string[]>([]);
  const [workingHours, setWorkingHours] = useState('');
  const [about, setAbout] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [coverPhotoUrls, setCoverPhotoUrls] = useState<string[]>([]);
  const [offersFinancing, setOffersFinancing] = useState(false);
  const [offersTradeIn, setOffersTradeIn] = useState(false);
  const [offersWarranty, setOffersWarranty] = useState(false);
  const [offersTestDrive, setOffersTestDrive] = useState(false);
  const [officialRequested, setOfficialRequested] = useState(false);
  const [makes, setMakes] = useState<string[]>([]);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const [status, setStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [justSubmitted, setJustSubmitted] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [showOtpGate, setShowOtpGate] = useState(false);

  const logoUploadRef = useRef<FileUploadHandle>(null);
  const coverUploadRef = useRef<FileUploadHandle>(null);
  // Content hashes of whatever's been picked this session, keyed by the
  // resulting URL for cover photos (there can be several) — the resulting
  // public URL differs per upload even for identical bytes, so a duplicate
  // has to be caught on the file itself, before it ever uploads (a real
  // report: the same photo could be picked as both the logo and a cover,
  // or added as a cover twice, with no feedback that anything was wrong).
  const logoHashRef = useRef<string | null>(null);
  const coverHashesRef = useRef<Map<string, string>>(new Map());

  const fileUploadLabels = useMemo(
    () => ({
      dropHint: t('fileUpload.dropHint'),
      browse: t('fileUpload.browse'),
      orPasteUrl: t('fileUpload.orPasteUrl'),
      urlPlaceholder: t('fileUpload.urlPlaceholder'),
      addUrl: t('fileUpload.addUrl'),
      uploading: t('fileUpload.uploading'),
      remove: t('action.delete'),
      maxReached: t('fileUpload.maxReached'),
      invalidUrl: t('fileUpload.invalidUrl'),
    }),
    [t],
  );

  const workingHoursLabels = useMemo(
    () => ({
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
    }),
    [t],
  );

  useEffect(() => {
    const accountName = [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim();
    if (accountName) setApplicantName(accountName);
  }, [user?.firstName, user?.lastName]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setInitialLoading(false);
      return;
    }
    let cancelled = false;
    async function load() {
      try {
        const current = await dashboardApi.getBusinessApplication();
        if (cancelled) return;
        setApplication(current);
        if (current) {
          setOfficialRequested(Boolean(current.officialRequested));
          setMakes(current.makes ?? []);
          setCompanyName(current.companyName);
          setTagline(current.tagline ?? '');
          setWebsite(current.website ?? '');
          setContactEmail(current.contactEmail ?? '');
          setPhone(current.phone ?? '');
          setWhatsapp(current.whatsapp ?? '');
          setAddresses(current.addresses ?? (current.address ? [current.address] : []));
          setWorkingHours(current.workingHours ?? '');
          setAbout(current.notes ?? '');
          setLogoUrl(current.logoUrl ?? '');
          setCoverPhotoUrls(current.coverPhotoUrls ?? []);
          setOffersFinancing(Boolean(current.offersFinancing));
          setOffersTradeIn(Boolean(current.offersTradeIn));
          setOffersWarranty(Boolean(current.offersWarranty));
          setOffersTestDrive(Boolean(current.offersTestDrive));
          if (
            current.workingHours || current.notes || current.logoUrl ||
            (current.coverPhotoUrls?.length ?? 0) > 0 ||
            current.offersFinancing || current.offersTradeIn || current.offersWarranty || current.offersTestDrive
          ) {
            setDetailsOpen(true);
          }
        }
      } catch (err: unknown) {
        if (cancelled) return;
        const forbidden = axios.isAxiosError(err) && err.response?.status === 403;
        if (forbidden) {
          try {
            const me = await authApi.me();
            if (me.userId) login(me);
            const current = await dashboardApi.getBusinessApplication();
            if (cancelled) return;
            setApplication(current);
            return;
          } catch {
            setError(t('business.session.wrongAccount'));
            return;
          }
        }
        // a 5xx or a dropped connection reads as "Xəta baş verdi" — keep the real cause findable
        console.error('[business-application] loading the application failed', err);
        setError(getApiErrorMessage(err, t('common.error'), t));
      } finally {
        if (!cancelled) setInitialLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
    // Bootstrap once auth settles and again only if the signed-in identity itself
    // changes. `login`/`t` are stable (memoised in their providers); depending on
    // the whole `user` object instead re-ran this on every render that handed back
    // a fresh reference, and the server-copy hydration below (fresh `[]` defaults)
    // then looped setState -> re-render until the heap was exhausted.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user?.id]);

  useEffect(() => {
    if (application?.status !== 'APPROVED') return;
    if (user?.role === 'DEALER' && user.dealerId != null) return;
    let cancelled = false;
    authApi.me()
      .then((me) => {
        if (!cancelled && me.userId) login(me);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [application?.status, user?.role, user?.dealerId, login]);

  const pending = application?.status === 'PENDING';
  const approved = application?.status === 'APPROVED';
  const rejected = application?.status === 'REJECTED';
  const alreadyADealer = user?.role === 'DEALER';
  const locked = pending || approved || alreadyADealer;

  function validate(): Record<string, string> {
    const required = t('common.fieldRequired');
    const errors: Record<string, string> = {};
    if (!applicantName.trim()) errors.applicantName = required;
    if (!companyName.trim()) errors.companyName = required;
    if (phone.trim() && !normalizeAzPhone(phone)) errors.phone = t('listing.validation.contactPhone');
    if (whatsapp.trim() && !normalizeAzPhone(whatsapp)) errors.whatsapp = t('listing.validation.contactPhone');
    if (contactEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())) errors.contactEmail = t('auth.error.email');
    // Distributor status is meaningless without at least one represented make.
    if (officialRequested && makes.length === 0) errors.makes = required;
    return errors;
  }

  /** The logo/cover rule before anything is sent — for a pick and for a pasted link alike
   * (the logo had no check here before 2026-10-31, UPLOAD-INVENTORY INV-010). */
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
    try {
      const url = await uploadFileViaPresign(file, mediaType);
      if (mediaType === 'LOGO') logoHashRef.current = hash;
      else coverHashesRef.current.set(url, hash);
      return url;
    } catch (err: unknown) {
      throw new Error(resolveMediaUploadErrorMessage(err, t('common.error'), t));
    }
  }

  async function handleImportUrl(url: string, mediaType: 'LOGO' | 'COVER'): Promise<string> {
    try {
      return await importMediaFromUrl(url, mediaType);
    } catch (err: unknown) {
      throw new Error(resolveMediaUploadErrorMessage(err, t('common.error'), t));
    }
  }

  /** Fires the POST. Returns a result so the guest OTP modal can show success/error in place. */
  async function doSubmit(): Promise<{ ok: boolean; error?: string }> {
    setStatus(AsyncStatus.LOADING);
    setError('');
    setJustSubmitted(false);
    const trimmedPhone = phone.trim();
    const trimmedWhatsapp = whatsapp.trim();
    try {
      const [flushedLogo, flushedCover] = await Promise.all([
        logoUploadRef.current?.flush() ?? logoUrl,
        coverUploadRef.current?.flush() ?? coverPhotoUrls,
      ]);
      const resolvedLogo = Array.isArray(flushedLogo) ? flushedLogo[0] ?? '' : flushedLogo;
      const resolvedCovers = asList(flushedCover);
      setLogoUrl(resolvedLogo);
      setCoverPhotoUrls(resolvedCovers);

      const cleanedAddresses = addresses.map((a) => a.trim()).filter(Boolean);
      const saved = await dashboardApi.submitBusinessApplication({
        applicantName: applicantName.trim(),
        companyName: companyName.trim(),
        tagline: officialRequested ? '' : tagline.trim() || undefined,
        website: website.trim() || undefined,
        contactEmail: contactEmail.trim() || undefined,
        phone: trimmedPhone ? normalizeAzPhone(trimmedPhone) : undefined,
        whatsapp: trimmedWhatsapp ? normalizeAzPhone(trimmedWhatsapp) : undefined,
        addresses: cleanedAddresses.length ? cleanedAddresses : undefined,
        workingHours: workingHours.trim() || undefined,
        notes: about.trim() || undefined,
        logoUrl: resolvedLogo.trim() || undefined,
        coverPhotoUrls: resolvedCovers.length ? resolvedCovers : undefined,
        offersFinancing,
        offersTradeIn,
        offersWarranty,
        offersTestDrive,
        officialRequested,
        makes: officialRequested ? makes : [],
      });
      setApplication(saved);
      setJustSubmitted(true);
      setStatus(AsyncStatus.SUCCESS);
      patchUser(splitPersonName(applicantName));
      return { ok: true };
    } catch (err: unknown) {
      const message = err instanceof Error && err.message
        ? err.message
        : getApiErrorMessage(err, t('common.error'), t);
      setError(message);
      setStatus(AsyncStatus.ERROR);
      return { ok: false, error: message };
    }
  }

  function submit() {
    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      requestAnimationFrame(() => {
        const firstInvalid = document.querySelector<HTMLElement>('[aria-invalid="true"]');
        if (typeof firstInvalid?.scrollIntoView === 'function') {
          firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        firstInvalid?.focus();
      });
      return;
    }
    setFieldErrors({});
    // Logged-in: the POST goes straight through. Guest: confirm a mobile number via OTP first.
    if (isGuest) {
      setError('');
      setShowOtpGate(true);
      return;
    }
    void doSubmit();
  }

  async function handleOtpVerified(response: AuthResponse): Promise<{ ok: boolean; error?: string }> {
    login(response);
    return doSubmit();
  }

  if (initialLoading) {
    return <BusinessApplicationSkeleton embedded={embedded} />;
  }

  const submitting = status === AsyncStatus.LOADING;
  const clearErr = (key: string) => setFieldErrors((prev) => ({ ...prev, [key]: '' }));
  const iconProps = { size: 16 } as const;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {!embedded ? (
        <div className="space-y-2">
          <Breadcrumbs
            items={[
              { label: t('autoServices.title'), href: '/avtosalonlar' },
              { label: t('business.join') },
            ]}
            ariaLabel={t('nav.breadcrumb')}
            showHomeIcon={false}
            moreLabel={t('nav.breadcrumbMore')}
          />
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{t('business.title')}</h1>
            <p className="mt-0.5 text-sm text-gray-500">{t('business.subtitle')}</p>
          </div>
        </div>
      ) : null}

      {justSubmitted && pending ? (
        <Alert variant="success">{t('business.submitSuccess')}</Alert>
      ) : null}

      {pending ? (
        <StatusPanel
          tone="pending"
          icon={<ClockIcon size={22} />}
          title={t('business.status.pending.title')}
          description={t('business.status.pending.desc')}
        />
      ) : null}

      {approved ? (
        <StatusPanel
          tone="approved"
          icon={<CheckCircleIcon size={22} />}
          title={t('business.status.approved.showroom.title')}
          description={t('business.status.approved.showroom.desc')}
          action={user?.role === 'DEALER' ? (
            <Button asChild size="sm">
              <Link href="/dashboard/verification">{t('business.status.approved.showroom.cta')}</Link>
            </Button>
          ) : undefined}
        />
      ) : null}

      {rejected ? (
        <StatusPanel
          tone="rejected"
          icon={<XCircleIcon size={22} />}
          title={t('business.status.rejected.title')}
          description={application?.reviewNote?.trim() || t('business.status.rejected.desc')}
        />
      ) : null}

      {alreadyADealer && !application ? (
        <StatusPanel
          tone="approved"
          icon={<CheckCircleIcon size={22} />}
          title={t('business.status.alreadyDealer.title')}
          description={t('business.status.alreadyDealer.desc')}
          action={(
            <Button asChild size="sm">
              <Link href="/dashboard">{t('business.status.alreadyDealer.cta')}</Link>
            </Button>
          )}
        />
      ) : null}

      {error ? <Alert variant="error">{error}</Alert> : null}

      {!locked && (
        <Card>
          <CardBody className="space-y-6">
            <FormSection title={t('business.section.applicant')}>
              <Input
                label={t('business.applicantName')}
                leftIcon={<UserIcon {...iconProps} />}
                value={applicantName}
                onChange={(e) => { setApplicantName(e.target.value); clearErr('applicantName'); }}
                required
                error={fieldErrors.applicantName}
              />
            </FormSection>

            <FormSection title={t('business.section.business')}>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-gray-700">{t('business.activity.label')}:</span>
                <Badge variant="green">{t('business.type.showroom')}</Badge>
              </div>

              <div className="rounded-xl border border-gray-200 bg-gray-50/60 p-3">
                <Checkbox
                  checked={officialRequested}
                  onChange={(e) => {
                    setOfficialRequested(e.target.checked);
                    if (!e.target.checked) { setMakes([]); clearErr('makes'); }
                  }}
                  label={t('business.official.checkbox')}
                />
                <p className="mt-1 text-xs text-gray-500">{t('business.official.hint')}</p>
                {officialRequested ? (
                  <div className="mt-3">
                    <MakeMultiChipPicker
                      value={makes}
                      onChange={(v) => { setMakes(v); clearErr('makes'); }}
                      label={t('business.official.makes')}
                      hint={t('business.official.makesHint')}
                    />
                    {fieldErrors.makes ? (
                      <p aria-invalid="true" className="mt-1 text-xs text-red-600">{fieldErrors.makes}</p>
                    ) : null}
                  </div>
                ) : null}
              </div>

              <Input
                label={t('business.companyName')}
                leftIcon={<BuildingIcon {...iconProps} />}
                value={companyName}
                onChange={(e) => { setCompanyName(e.target.value); clearErr('companyName'); }}
                required
                error={fieldErrors.companyName}
              />

              {!officialRequested && (
              <Input
                label={t('business.tagline')}
                leftIcon={<SparkleIcon {...iconProps} />}
                rightIcon={<InfoTooltip align="left" text={t('business.tagline.hint')} />}
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                maxLength={80}
              />
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label={t('business.phone')}
                  leftIcon={<PhoneIcon {...iconProps} />}
                  rightIcon={<InfoTooltip align="left" text={t('business.phoneHint')} />}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel-national"
                  placeholder={t('auth.phone.placeholder')}
                  value={formatAzPhoneDisplay(phone)}
                  onChange={(e) => { setPhone(parseAzPhoneInput(e.target.value)); clearErr('phone'); }}
                  error={fieldErrors.phone}
                />
                <Input
                  label={t('business.whatsapp')}
                  leftIcon={<WhatsappIcon {...iconProps} />}
                  rightIcon={<InfoTooltip align="left" text={t('business.whatsappHint')} />}
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel-national"
                  placeholder={t('auth.phone.placeholder')}
                  value={formatAzPhoneDisplay(whatsapp)}
                  onChange={(e) => { setWhatsapp(parseAzPhoneInput(e.target.value)); clearErr('whatsapp'); }}
                  error={fieldErrors.whatsapp}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label={t('business.website')}
                  leftIcon={<GlobeIcon {...iconProps} />}
                  type="url"
                  inputMode="url"
                  placeholder="https://"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
                <Input
                  label={t('business.email')}
                  leftIcon={<MailIcon {...iconProps} />}
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={contactEmail}
                  onChange={(e) => { setContactEmail(e.target.value); clearErr('contactEmail'); }}
                  error={fieldErrors.contactEmail}
                />
              </div>

              <div className="space-y-1.5">
                <span className="text-sm font-medium text-gray-700">{t('business.address')}</span>
                <AddressChipInput
                  value={addresses}
                  onChange={setAddresses}
                  placeholder={t('dash.verify.form.addressPlaceholder')}
                  labels={{ add: t('action.add'), remove: t('action.delete') }}
                />
              </div>
            </FormSection>

            {/* Optional profile — collapsed by default so the form stays short. */}
            <div className="rounded-xl border border-gray-200">
              <button
                type="button"
                onClick={() => setDetailsOpen((o) => !o)}
                aria-expanded={detailsOpen}
                className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-sm font-semibold text-gray-900"
              >
                <span>
                  {t('business.section.details')}
                  <span className="ml-1.5 text-xs font-normal text-gray-400">{t('business.section.detailsHint')}</span>
                </span>
                <ChevronDownIcon size={16} className={`shrink-0 text-gray-400 transition-transform ${detailsOpen ? 'rotate-180' : ''}`} />
              </button>

              {detailsOpen && (
                <div className="space-y-5 border-t border-gray-100 px-4 py-4">
                  <div className="flex flex-col gap-1.5">
                    <span className="text-sm font-medium text-gray-700">{t('dash.salon.form.hours')}</span>
                    <WorkingHoursPicker value={workingHours} onChange={setWorkingHours} labels={workingHoursLabels} />
                  </div>

                  <Textarea
                    label={t('dealer.about')}
                    rows={3}
                    maxLength={2000}
                    value={about}
                    onChange={(e) => setAbout(e.target.value)}
                  />

                  <div className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-gray-50/60 p-4 sm:flex-row sm:p-5">
                    <div className="space-y-1.5">
                      <p className="text-sm font-medium text-gray-700">{t('dash.salon.form.logo')}</p>
                      <p className="text-xs text-gray-500">{t('dash.salon.form.logoHint')}</p>
                      <FileUpload
                        ref={logoUploadRef}
                        deferUpload
                        variant="avatar"
                        validateFile={(file) => validateDealerImage(file, 'LOGO')}
                        maxFiles={1}
                        value={logoUrl}
                        onChange={(v) => {
                          const next = Array.isArray(v) ? v[0] ?? '' : v;
                          if (!next) logoHashRef.current = null;
                          setLogoUrl(next);
                        }}
                        onUploadFile={(file) => handleUploadFile(file, 'LOGO')}
                        onImportUrl={(url) => handleImportUrl(url, 'LOGO')}
                        labels={fileUploadLabels}
                        onError={(msg) => setError(msg)}
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1.5 border-t border-gray-200 pt-4 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                      <p className="text-sm font-medium text-gray-700">{t('dash.salon.form.cover')}</p>
                      <p className="text-xs text-gray-500">{t('dash.salon.form.coverHint')}</p>
                      <FileUpload
                        ref={coverUploadRef}
                        deferUpload
                        variant="cover"
                        validateFile={(file) => validateDealerImage(file, 'COVER')}
                        multiple
                        maxFiles={MAX_COVERS}
                        value={coverPhotoUrls}
                        onChange={(v) => {
                          const next = asList(v);
                          for (const url of Array.from(coverHashesRef.current.keys())) {
                            if (!next.includes(url)) coverHashesRef.current.delete(url);
                          }
                          setCoverPhotoUrls(next);
                        }}
                        onUploadFile={(file) => handleUploadFile(file, 'COVER')}
                        onImportUrl={(url) => handleImportUrl(url, 'COVER')}
                        labels={fileUploadLabels}
                        onError={(msg) => setError(msg)}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <span className="text-sm font-medium text-gray-700">{t('business.section.services')}</span>
                    <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
                      <Checkbox checked={offersFinancing} onChange={(e) => setOffersFinancing(e.target.checked)} label={t('dealer.finance')} />
                      <Checkbox checked={offersTradeIn} onChange={(e) => setOffersTradeIn(e.target.checked)} label={t('dealer.tradeIn')} />
                      <Checkbox checked={offersWarranty} onChange={(e) => setOffersWarranty(e.target.checked)} label={t('dealer.warranty')} />
                      <Checkbox checked={offersTestDrive} onChange={(e) => setOffersTestDrive(e.target.checked)} label={t('dealer.testDrive')} />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <Button type="button" onClick={submit} isLoading={submitting}>
              {t('business.submit')}
            </Button>
          </CardBody>
        </Card>
      )}

      <BusinessApplicationOtpModal
        open={showOtpGate}
        onClose={() => setShowOtpGate(false)}
        onVerified={handleOtpVerified}
      />
    </div>
  );
}
