import { useEffect, useRef, useState } from 'react';
import {
  useCreateDealerMutation,
  useGetDealerApplicationQuery,
  useGetDealerQuery,
  useUpdateDealerMutation,
  useVerifyDealerMutation,
  type AdminCreateDealerPayload,
  type AdminUpdateDealerPayload,
} from '@/services/endpoints/dealers/dealersApi';
import type { AdminDealer, SalonProfileData } from '@cars/types';
import { displayEmail } from '@/shared/utils/otpEmail';
import { Alert, Button, Input, PageLoader, Textarea, AddressChipInput, WorkingHoursPicker } from '@cars/ui/components';
import { BusinessApplicationSummary } from './BusinessApplicationSummary';
import { Checkbox } from '@cars/ui/data-table';
import { FileUpload, type FileUploadHandle } from '@cars/ui/file-upload';
import { Modal, useToast } from '@cars/ui/overlays';
import { CitySelect } from '@cars/ui/searchable-select';
import { BadgeCheckIcon } from '@cars/ui/icons';
import { cn } from '@cars/ui';
import { t } from '@/shared/utils/t';
import { extractApiErrorBody, getApiErrorMessage, mapValidationErrors } from '@/shared/utils/apiError';
import { useLoadCities } from '@/shared/hooks/useLoadCities';
import { adminMediaErrorMessage, importMediaFromUrl, uploadFileViaPresign } from '@/shared/media/upload';
import { validateDealerImageFile } from '@cars/shared/media';

/** A whole clickable card reads as a real choice — a bare checkbox+label row doesn't, for a business capability picker. */
function ServiceToggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition-colors',
        checked ? 'border-primary-300 bg-primary-50/60' : 'border-gray-200 bg-white hover:border-gray-300',
      )}
    >
      <Checkbox checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className={cn('text-sm font-medium', checked ? 'text-primary-800' : 'text-gray-700')}>
        {label}
      </span>
    </label>
  );
}

/** Dealers have no salon profile to edit — this shows the business application they were approved from instead, read-only. */
function BusinessApplicationSection({ dealerId }: { dealerId: number }) {
  const { data, isFetching } = useGetDealerApplicationQuery(dealerId);

  if (isFetching && !data) {
    return (
      <section className="space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
          {t('admin.business.section.company')}
        </h3>
        <PageLoader />
      </section>
    );
  }

  if (!data) return null;

  return (
    <section className="space-y-3">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
        {t('admin.business.applicationId', { id: String(data.id) })}
      </h3>
      <BusinessApplicationSummary detail={data} />
    </section>
  );
}

/** Backend requireCompleteProfile() throws one code at a time — map each to its form field. */
const SALON_ERROR_FIELD_MAP: Partial<Record<string, keyof FormState>> = {
  'salon.company_required': 'companyName',
  'salon.address_required': 'addresses',
  'salon.city_required': 'city',
  'salon.hours_required': 'workingHours',
  'salon.description_required': 'description',
  'salon.logo_required': 'logoUrl',
  'salon.cover_required': 'coverPhotoUrls',
};

/** Mirrors backend requireCompleteProfile() so all missing fields surface at once, client-side. */
function firstMissingSalonFields(
  form: FormState,
  hasPendingLogo = false,
  hasPendingCover = false,
): Partial<Record<keyof FormState, string>> {
  const required = t('common.fieldRequired');
  const errors: Partial<Record<keyof FormState, string>> = {};
  if (!form.companyName.trim()) errors.companyName = required;
  if (form.addresses.filter(Boolean).length === 0) errors.addresses = required;
  if (!form.city.trim()) errors.city = required;
  if (!form.workingHours.trim()) errors.workingHours = required;
  if (!form.description.trim()) errors.description = required;
  if (!form.logoUrl.trim() && !hasPendingLogo) errors.logoUrl = required;
  if (form.coverPhotoUrls.filter(Boolean).length === 0 && !hasPendingCover) errors.coverPhotoUrls = required;
  return errors;
}

interface FormState {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  companyName: string;
  city: string;
  website: string;
  address: string;
  addresses: string[];
  enabled: boolean;
  description: string;
  logoUrl: string;
  coverPhotoUrls: string[];
  salonPhone: string;
  salonEmail: string;
  whatsapp: string;
  workingHours: string;
  offersFinancing: boolean;
  offersTradeIn: boolean;
  offersWarranty: boolean;
  offersTestDrive: boolean;
  taxId: string;
  businessRegNo: string;
  officialRepresentative: boolean;
}

const EMPTY: FormState = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  password: '',
  companyName: '',
  city: '',
  website: '',
  address: '',
  addresses: [],
  enabled: true,
  description: '',
  logoUrl: '',
  coverPhotoUrls: [],
  salonPhone: '',
  salonEmail: '',
  whatsapp: '',
  workingHours: '',
  offersFinancing: false,
  offersTradeIn: false,
  offersWarranty: false,
  offersTestDrive: false,
  taxId: '',
  businessRegNo: '',
  officialRepresentative: false,
};

function coverUrlsFromProfile(
  profile?: SalonProfileData | null,
  fallbackSingle?: string | null,
): string[] {
  const fromList = (profile?.coverPhotoUrls ?? [])
    .map((u) => u?.trim())
    .filter((u): u is string => Boolean(u));
  if (fromList.length > 0) return [...new Set(fromList)];
  const single = (profile?.coverPhotoUrl ?? fallbackSingle)?.trim();
  return single ? [single] : [];
}

function resolveCovers(d: AdminDealer): string[] {
  // Pending edits first (multi-cover changes live here until approved)
  const pending = coverUrlsFromProfile(d.pendingProfile);
  if (pending.length > 0) return pending;
  return coverUrlsFromProfile(d.publishedProfile, d.coverPhotoUrl);
}

function addressesFromProfile(
  profile?: SalonProfileData | null,
  fallbackSingle?: string | null,
): string[] {
  const fromList = (profile?.addresses ?? [])
    .map((a) => a?.trim())
    .filter((a): a is string => Boolean(a));
  if (fromList.length > 0) return [...new Set(fromList)];
  const single = (profile?.address ?? fallbackSingle)?.trim();
  return single ? [single] : [];
}

function resolveAddresses(d: AdminDealer): string[] {
  const pending = addressesFromProfile(d.pendingProfile);
  if (pending.length > 0) return pending;
  return addressesFromProfile(d.publishedProfile, d.address);
}

function dealerToForm(d: AdminDealer): FormState {
  const profile = d.pendingProfile ?? d.publishedProfile;
  return {
    firstName: d.firstName,
    lastName: d.lastName,
    email: displayEmail(d.email) ?? '',
    phone: d.phone ?? '',
    password: '',
    companyName: d.companyName,
    city: (profile?.city ?? d.city) ?? '',
    website: (profile?.website ?? d.website) ?? '',
    address: resolveAddresses(d)[0] ?? '',
    addresses: resolveAddresses(d),
    enabled: d.enabled,
    description: (profile?.description ?? d.description) ?? '',
    logoUrl: (profile?.logoUrl ?? d.logoUrl) ?? '',
    coverPhotoUrls: resolveCovers(d),
    salonPhone: (profile?.phone ?? d.phone) ?? '',
    salonEmail: profile?.email ?? '',
    whatsapp: profile?.whatsapp ?? '',
    workingHours: profile?.workingHours ?? '',
    offersFinancing: Boolean(profile?.offersFinancing),
    offersTradeIn: Boolean(profile?.offersTradeIn),
    offersWarranty: Boolean(profile?.offersWarranty),
    offersTestDrive: Boolean(profile?.offersTestDrive),
    taxId: profile?.taxId ?? '',
    businessRegNo: profile?.businessRegNo ?? '',
    officialRepresentative: Boolean(d.officialRepresentative),
  };
}

const uploadLabels = {
  dropHint: () => t('fileUpload.dropHint'),
  browse: () => t('fileUpload.browse'),
  orPasteUrl: () => t('fileUpload.orPasteUrl'),
  urlPlaceholder: () => t('fileUpload.urlPlaceholder'),
  addUrl: () => t('fileUpload.addUrl'),
  uploading: () => t('fileUpload.uploading'),
  remove: () => t('action.delete'),
  maxReached: () => t('fileUpload.maxReached'),
  invalidUrl: () => t('fileUpload.invalidUrl'),
};

interface Props {
  dealer?: AdminDealer | null;
  onClose: () => void;
}

export function DealerFormModal({ dealer, onClose }: Props) {
  const isEdit = !!dealer;
  const toast = useToast();
  const { data: freshDealer, isFetching } = useGetDealerQuery(dealer?.id ?? 0, {
    skip: !dealer?.id,
    refetchOnMountOrArgChange: true,
  });
  const source = (freshDealer ?? dealer) ?? null;
  const [form, setForm] = useState<FormState>(source ? dealerToForm(source) : EMPTY);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [createDealer, { isLoading: creating }] = useCreateDealerMutation();
  const [updateDealer, { isLoading: updating }] = useUpdateDealerMutation();
  const [verifyDealer, { isLoading: verifying }] = useVerifyDealerMutation();
  const loadCities = useLoadCities();
  const logoUploadRef = useRef<FileUploadHandle>(null);
  const coverUploadRef = useRef<FileUploadHandle>(null);

  useEffect(() => {
    if (freshDealer) setForm(dealerToForm(freshDealer));
    else if (dealer) setForm(dealerToForm(dealer));
    else setForm(EMPTY);
    setFieldErrors({});
    setError(null);
  }, [dealer, freshDealer]);

  function setField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  /** The same logo/cover rule as the dealer's own forms (before 2026-10-31 only type/size, INV-009). */
  async function validateDealerImage(file: File, mediaType: 'LOGO' | 'COVER'): Promise<void> {
    try {
      await validateDealerImageFile(file, mediaType);
    } catch (err) {
      throw new Error(adminMediaErrorMessage(err));
    }
  }

  async function handleUploadFile(file: File, mediaType: 'LOGO' | 'COVER'): Promise<string> {
    await validateDealerImage(file, mediaType);
    try {
      return await uploadFileViaPresign(file, mediaType);
    } catch (err) {
      throw new Error(adminMediaErrorMessage(err));
    }
  }

  async function handleImportUrl(url: string, mediaType: 'LOGO' | 'COVER'): Promise<string> {
    try {
      return await importMediaFromUrl(url, mediaType);
    } catch (err) {
      throw new Error(adminMediaErrorMessage(err));
    }
  }

  /** Uploads any locally-staged logo/cover files, then builds the update payload from the real URLs. */
  async function buildUpdateBody(): Promise<AdminUpdateDealerPayload> {
    const [logoUrl, coverPhotoUrls] = await Promise.all([
      logoUploadRef.current?.flush() ?? form.logoUrl,
      coverUploadRef.current?.flush() ?? form.coverPhotoUrls,
    ]);
    const covers = (Array.isArray(coverPhotoUrls) ? coverPhotoUrls : form.coverPhotoUrls).filter(Boolean);
    return {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      companyName: form.companyName.trim(),
      city: form.city.trim() || undefined,
      website: form.website.trim() || undefined,
      addresses: form.addresses.filter(Boolean),
      enabled: form.enabled,
      description: form.description.trim() || undefined,
      logoUrl: (typeof logoUrl === 'string' ? logoUrl : form.logoUrl) || undefined,
      coverPhotoUrl: covers[0] || undefined,
      coverPhotoUrls: covers,
      salonPhone: form.salonPhone.trim() || undefined,
      salonEmail: form.salonEmail.trim() || undefined,
      whatsapp: form.whatsapp.trim() || undefined,
      workingHours: form.workingHours.trim() || undefined,
      offersFinancing: form.offersFinancing,
      offersTradeIn: form.offersTradeIn,
      offersWarranty: form.offersWarranty,
      offersTestDrive: form.offersTestDrive,
      taxId: form.taxId.trim() || undefined,
      businessRegNo: form.businessRegNo.trim() || undefined,
      officialRepresentative: form.officialRepresentative,
      ...(form.password ? { password: form.password } : {}),
    };
  }

  async function handleVerifyClick() {
    if (!dealer) return;
    const missing = firstMissingSalonFields(
      form,
      logoUploadRef.current?.hasPending(),
      coverUploadRef.current?.hasPending(),
    );
    if (Object.keys(missing).length > 0) {
      setFieldErrors(missing);
      setError(null);
      return;
    }
    setError(null);
    setFieldErrors({});
    try {
      // Persist current edits first so the completeness check sees up-to-date data.
      await updateDealer({ id: dealer.id, body: await buildUpdateBody() }).unwrap();
      await verifyDealer({ id: dealer.id, tier: 'TIER_2' }).unwrap();
      toast.success(t('toast.dealers.verified'));
      onClose();
    } catch (err) {
      const body = extractApiErrorBody(err);
      const field = body?.code ? SALON_ERROR_FIELD_MAP[body.code] : undefined;
      if (field) {
        setFieldErrors({ [field]: getApiErrorMessage(err, t('common.error'), t) });
        setError(null);
      } else {
        setFieldErrors({});
        setError(getApiErrorMessage(err, t('common.error'), t));
      }
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    try {
      if (isEdit && dealer) {
        await updateDealer({ id: dealer.id, body: await buildUpdateBody() }).unwrap();
        toast.success(t('toast.dealers.updated'));
      } else {
        const body: AdminCreateDealerPayload = {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          password: form.password,
          companyName: form.companyName.trim(),
          city: form.city.trim() || undefined,
          website: form.website.trim() || undefined,
          address: form.address.trim() || undefined,
        };
        await createDealer(body).unwrap();
        toast.success(t('toast.dealers.created'));
      }
      onClose();
    } catch (err) {
      const body = extractApiErrorBody(err);
      const apiFieldErrors = mapValidationErrors(body, t);
      if (Object.keys(apiFieldErrors).length > 0) {
        setFieldErrors(apiFieldErrors as Partial<Record<keyof FormState, string>>);
        setError(null);
      } else {
        setFieldErrors({});
        setError(getApiErrorMessage(err, t('common.error'), t));
      }
    }
  }

  const labels = {
    dropHint: uploadLabels.dropHint(),
    browse: uploadLabels.browse(),
    orPasteUrl: uploadLabels.orPasteUrl(),
    urlPlaceholder: uploadLabels.urlPlaceholder(),
    addUrl: uploadLabels.addUrl(),
    uploading: uploadLabels.uploading(),
    remove: uploadLabels.remove(),
    maxReached: uploadLabels.maxReached(),
    invalidUrl: uploadLabels.invalidUrl(),
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={isEdit ? t('admin.dealers.edit') : t('admin.dealers.create')}
      className="max-w-3xl"
      bodyClassName="max-h-[80vh] overflow-y-auto"
    >
      {isEdit && isFetching && !freshDealer ? (
        <PageLoader />
      ) : (
      <form noValidate onSubmit={handleSubmit} className="space-y-6">
        {error && <Alert variant="error">{error}</Alert>}

        {isEdit && source && (
          <div className="flex items-center gap-2">
            <span
              className={cn(
                'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                source.verified ? 'bg-emerald-50 text-emerald-600' : 'bg-gray-100 text-gray-400',
              )}
            >
              <BadgeCheckIcon size={16} />
            </span>
            <p
              className={cn(
                'text-sm font-semibold',
                source.verified ? 'text-emerald-700' : 'text-gray-500',
              )}
            >
              {source.verified ? t('dash.salon.verifyBadge.verified') : t('dash.salon.verifyBadge.notVerified')}
            </p>
          </div>
        )}

        <section className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
            {t('admin.dealers.section.account')}
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <Input label={t('auth.name.first')} value={form.firstName} error={fieldErrors.firstName} onChange={(e) => setField('firstName', e.target.value)} required />
            <Input label={t('auth.name.last')} value={form.lastName} error={fieldErrors.lastName} onChange={(e) => setField('lastName', e.target.value)} required />
          </div>
          <Input label={t('dealer.title')} value={form.companyName} error={fieldErrors.companyName} onChange={(e) => setField('companyName', e.target.value)} required />
          <Input label={t('auth.email')} value={form.email} error={fieldErrors.email} onChange={(e) => setField('email', e.target.value)} required />
          <Input
            label={t('auth.phone')}
            value={form.phone}
            error={fieldErrors.phone}
            hint={isEdit ? t('dash.salon.loginPhoneHint') : undefined}
            onChange={(e) => setField('phone', e.target.value)}
            disabled={isEdit}
            required={!isEdit}
          />
          <Input
            label={isEdit ? t('admin.staff.passwordOptional') : t('auth.password')}
            type="password"
            value={form.password}
            error={fieldErrors.password}
            onChange={(e) => setField('password', e.target.value)}
            required={!isEdit}
          />
          {isEdit && (
            <div className="flex flex-col gap-2 pt-1">
              <Checkbox
                label={t('status.active')}
                checked={form.enabled}
                onChange={(e) => setField('enabled', e.target.checked)}
              />
              <Checkbox
                label={t('admin.business.officialRequested')}
                checked={form.officialRepresentative}
                onChange={(e) => setField('officialRepresentative', e.target.checked)}
              />
            </div>
          )}
        </section>

        {isEdit && source && (
          <>
            <BusinessApplicationSection dealerId={source.id} />
            <section className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                {t('dash.salon.section.basic')}
              </h3>
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-gray-700">
                  {t('admin.verification.address')} <span className="text-red-500">*</span>
                </label>
                <AddressChipInput
                  value={form.addresses}
                  onChange={(addresses) => {
                    setForm((prev) => ({ ...prev, addresses, address: addresses[0] ?? '' }));
                    if (fieldErrors.addresses) setFieldErrors((prev) => ({ ...prev, addresses: undefined }));
                  }}
                  error={fieldErrors.addresses}
                  labels={{ add: t('action.add'), remove: t('action.delete') }}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <CitySelect
                  label={t('admin.dealers.city')}
                  value={form.city}
                  onChange={(city) => setField('city', city)}
                  loadCities={loadCities}
                  placeholder={t('admin.dealers.selectCity')}
                  searchPlaceholder={t('action.search')}
                  emptyMessage={t('listing.filters.suggestEmpty')}
                  loadFailedMessage={t('admin.cars.citiesLoadError')}
                  error={fieldErrors.city}
                />
                <Input label={t('dealer.website')} value={form.website} onChange={(e) => setField('website', e.target.value)} />
                <Input
                  label={t('admin.dealers.salonPhone')}
                  value={form.salonPhone}
                  error={fieldErrors.salonPhone}
                  onChange={(e) => setField('salonPhone', e.target.value)}
                />
                <Input
                  label={t('dealer.whatsapp')}
                  value={form.whatsapp}
                  error={fieldErrors.whatsapp}
                  onChange={(e) => setField('whatsapp', e.target.value)}
                />
                <Input
                  label={t('admin.dealers.salonEmail')}
                  type="email"
                  value={form.salonEmail}
                  error={fieldErrors.salonEmail}
                  hint={t('dash.salon.form.emailHint')}
                  onChange={(e) => setField('salonEmail', e.target.value)}
                />
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-gray-700">
                    {t('account.workingHours')} <span className="text-red-500">*</span>
                  </label>
                  <WorkingHoursPicker
                    value={form.workingHours}
                    onChange={(v) => setField('workingHours', v)}
                    error={fieldErrors.workingHours}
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
              <Textarea
                label={t('dash.salon.form.description')}
                value={form.description}
                error={fieldErrors.description}
                onChange={(e) => setField('description', e.target.value)}
                rows={4}
                required
                maxLength={4000}
              />
            </section>

            <section className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                {t('dash.salon.section.media')}
              </h3>
              <div className="flex flex-col gap-4 rounded-xl border border-gray-200 bg-gray-50/60 p-4 sm:flex-row">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-700">
                    {t('dash.salon.form.logo')} <span className="text-red-500">*</span>
                  </p>
                  <FileUpload
                    ref={logoUploadRef}
                    deferUpload
                    variant="avatar"
                    validateFile={(file) => validateDealerImage(file, 'LOGO')}
                    value={form.logoUrl}
                    onChange={(v) => setField('logoUrl', typeof v === 'string' ? v : v[0] ?? '')}
                    onUploadFile={(file) => handleUploadFile(file, 'LOGO')}
                    onImportUrl={(url) => handleImportUrl(url, 'LOGO')}
                    maxFiles={1}
                    labels={labels}
                    onError={(msg) => setError(msg)}
                  />
                  {fieldErrors.logoUrl && <p className="mt-1 text-xs text-red-600">{fieldErrors.logoUrl}</p>}
                </div>
                <div className="min-w-0 flex-1 space-y-2 border-t border-gray-200 pt-4 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
                  <p className="text-sm font-medium text-gray-700">
                    {t('dash.salon.form.cover')} <span className="text-red-500">*</span>
                  </p>
                  <p className="text-xs text-gray-500">{t('dash.salon.form.coverHint')}</p>
                  <FileUpload
                    ref={coverUploadRef}
                    deferUpload
                    variant="cover"
                    validateFile={(file) => validateDealerImage(file, 'COVER')}
                    multiple
                    maxFiles={5}
                    value={form.coverPhotoUrls}
                    onChange={(v) => setField('coverPhotoUrls', Array.isArray(v) ? v : v ? [v] : [])}
                    onUploadFile={(file) => handleUploadFile(file, 'COVER')}
                    onImportUrl={(url) => handleImportUrl(url, 'COVER')}
                    labels={labels}
                    onError={(msg) => setError(msg)}
                  />
                  {fieldErrors.coverPhotoUrls && (
                    <p className="mt-1 text-xs text-red-600">{fieldErrors.coverPhotoUrls}</p>
                  )}
                </div>
              </div>
            </section>

            <section className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                {t('dash.salon.section.services')}
              </h3>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <ServiceToggle label={t('dealer.finance')} checked={form.offersFinancing} onChange={(v) => setField('offersFinancing', v)} />
                <ServiceToggle label={t('dealer.tradeIn')} checked={form.offersTradeIn} onChange={(v) => setField('offersTradeIn', v)} />
                <ServiceToggle label={t('dealer.warranty')} checked={form.offersWarranty} onChange={(v) => setField('offersWarranty', v)} />
                <ServiceToggle label={t('dealer.testDrive')} checked={form.offersTestDrive} onChange={(v) => setField('offersTestDrive', v)} />
              </div>
            </section>

            <section className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                {t('dash.salon.section.documents')}
              </h3>
              <Input label={t('dash.verify.form.taxId')} value={form.taxId} onChange={(e) => setField('taxId', e.target.value)} />
            </section>
          </>
        )}

        {!isEdit && (
          <section className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <CitySelect
                label={t('admin.dealers.city')}
                value={form.city}
                onChange={(city) => setField('city', city)}
                loadCities={loadCities}
                placeholder={t('admin.dealers.selectCity')}
                searchPlaceholder={t('action.search')}
                emptyMessage={t('listing.filters.suggestEmpty')}
                loadFailedMessage={t('admin.cars.citiesLoadError')}
              />
              <Input label={t('dealer.website')} value={form.website} onChange={(e) => setField('website', e.target.value)} />
            </div>
            <Input label={t('admin.verification.address')} value={form.address} onChange={(e) => setField('address', e.target.value)} />
          </section>
        )}

        <div className="flex justify-end gap-2 border-t border-gray-100 pt-4">
          <Button type="button" variant="secondary" onClick={onClose}>{t('action.cancel')}</Button>
          <Button type="submit" isLoading={creating || updating}>{t('common.save')}</Button>
          {isEdit && source && source.businessType === 'SHOWROOM' && !source.verified
            && source.salonStatus !== 'PENDING_REVIEW' && source.profileChangeStatus !== 'PENDING' && (
            <Button type="button" isLoading={verifying} disabled={updating} onClick={handleVerifyClick}>
              {t('action.verify')}
            </Button>
          )}
        </div>
      </form>
      )}
    </Modal>
  );
}
