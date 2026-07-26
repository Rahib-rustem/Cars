import { useEffect, useState } from 'react';
import {
  useCreateDealerMutation,
  useGetDealerQuery,
  useUpdateDealerMutation,
  type AdminCreateDealerPayload,
  type AdminUpdateDealerPayload,
} from '@/services/endpoints/dealers/dealersApi';
import type { AdminDealer, SalonProfileData } from '@cars/types';
import { displayEmail } from '@/shared/utils/otpEmail';
import { Alert, Button, Input, PageLoader, Textarea } from '@cars/ui/components';
import { Checkbox } from '@cars/ui/data-table';
import { FileUpload } from '@cars/ui/file-upload';
import { Modal, useToast } from '@cars/ui/overlays';
import { CitySelect } from '@cars/ui/searchable-select';
import { t } from '@/shared/utils/t';
import { extractApiErrorBody, getApiErrorMessage, mapValidationErrors } from '@/shared/utils/apiError';
import { useLoadCities } from '@/shared/hooks/useLoadCities';
import { importMediaFromUrl, uploadFileViaPresign } from '@/shared/media/upload';
import { validateImageFile } from '@cars/shared/media';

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
  enabled: boolean;
  description: string;
  logoUrl: string;
  coverPhotoUrls: string[];
  salonPhone: string;
  whatsapp: string;
  workingHours: string;
  offersFinancing: boolean;
  offersTradeIn: boolean;
  offersWarranty: boolean;
  offersTestDrive: boolean;
  taxId: string;
  businessRegNo: string;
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
  enabled: true,
  description: '',
  logoUrl: '',
  coverPhotoUrls: [],
  salonPhone: '',
  whatsapp: '',
  workingHours: '',
  offersFinancing: false,
  offersTradeIn: false,
  offersWarranty: false,
  offersTestDrive: false,
  taxId: '',
  businessRegNo: '',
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
    address: (profile?.address ?? d.address) ?? '',
    enabled: d.enabled,
    description: (profile?.description ?? d.description) ?? '',
    logoUrl: (profile?.logoUrl ?? d.logoUrl) ?? '',
    coverPhotoUrls: resolveCovers(d),
    salonPhone: (profile?.phone ?? d.phone) ?? '',
    whatsapp: profile?.whatsapp ?? '',
    workingHours: profile?.workingHours ?? '',
    offersFinancing: Boolean(profile?.offersFinancing),
    offersTradeIn: Boolean(profile?.offersTradeIn),
    offersWarranty: Boolean(profile?.offersWarranty),
    offersTestDrive: Boolean(profile?.offersTestDrive),
    taxId: profile?.taxId ?? '',
    businessRegNo: profile?.businessRegNo ?? '',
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
  const loadCities = useLoadCities();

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

  async function handleUploadFile(file: File): Promise<string> {
    const check = validateImageFile(file);
    if (!check.ok) {
      throw new Error(t(check.error === 'size' ? 'listing.media.imageSize' : 'listing.media.imageType'));
    }
    return uploadFileViaPresign(file, 'IMAGE');
  }

  async function handleImportUrl(url: string): Promise<string> {
    return importMediaFromUrl(url);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    try {
      if (isEdit && dealer) {
        const covers = form.coverPhotoUrls.filter(Boolean);
        const body: AdminUpdateDealerPayload = {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          companyName: form.companyName.trim(),
          city: form.city.trim() || undefined,
          website: form.website.trim() || undefined,
          address: form.address.trim() || undefined,
          enabled: form.enabled,
          description: form.description.trim() || undefined,
          logoUrl: form.logoUrl || undefined,
          coverPhotoUrl: covers[0] || undefined,
          coverPhotoUrls: covers,
          salonPhone: form.salonPhone.trim() || undefined,
          whatsapp: form.whatsapp.trim() || undefined,
          workingHours: form.workingHours.trim() || undefined,
          offersFinancing: form.offersFinancing,
          offersTradeIn: form.offersTradeIn,
          offersWarranty: form.offersWarranty,
          offersTestDrive: form.offersTestDrive,
          taxId: form.taxId.trim() || undefined,
          businessRegNo: form.businessRegNo.trim() || undefined,
          ...(form.password ? { password: form.password } : {}),
        };
        await updateDealer({ id: dealer.id, body }).unwrap();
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
          <Input label={t('auth.phone')} value={form.phone} error={fieldErrors.phone} onChange={(e) => setField('phone', e.target.value)} required />
          <Input
            label={isEdit ? t('admin.staff.passwordOptional') : t('auth.password')}
            type="password"
            value={form.password}
            error={fieldErrors.password}
            onChange={(e) => setField('password', e.target.value)}
            required={!isEdit}
          />
          {isEdit && (
            <Checkbox
              label={t('status.active')}
              checked={form.enabled}
              onChange={(e) => setField('enabled', e.target.checked)}
            />
          )}
        </section>

        {isEdit && (
          <>
            <section className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                {t('dash.salon.section.basic')}
              </h3>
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
                />
                <Input label={t('dealer.website')} value={form.website} onChange={(e) => setField('website', e.target.value)} />
              </div>
              <Input label={t('admin.verification.address')} value={form.address} onChange={(e) => setField('address', e.target.value)} />
              <div className="grid gap-3 sm:grid-cols-2">
                <Input label={t('dash.salon.form.phone')} value={form.salonPhone} onChange={(e) => setField('salonPhone', e.target.value)} />
                <Input label={t('dealer.whatsapp')} value={form.whatsapp} onChange={(e) => setField('whatsapp', e.target.value)} />
              </div>
              <Textarea
                label={t('account.workingHours')}
                value={form.workingHours}
                onChange={(e) => setField('workingHours', e.target.value)}
                rows={3}
              />
              <Textarea
                label={t('dash.salon.form.description')}
                value={form.description}
                onChange={(e) => setField('description', e.target.value)}
                rows={4}
              />
            </section>

            <section className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                {t('dash.salon.section.media')}
              </h3>
              <div>
                <p className="mb-2 text-sm font-medium text-gray-700">{t('dash.salon.form.logo')}</p>
                <FileUpload
                  variant="avatar"
                  value={form.logoUrl}
                  onChange={(v) => setField('logoUrl', typeof v === 'string' ? v : v[0] ?? '')}
                  onUploadFile={handleUploadFile}
                  onImportUrl={handleImportUrl}
                  maxFiles={1}
                  labels={labels}
                  onError={(msg) => setError(msg)}
                />
              </div>
              <div>
                <p className="mb-2 text-sm font-medium text-gray-700">{t('dash.salon.form.cover')}</p>
                <p className="mb-2 text-xs text-gray-500">{t('dash.salon.form.coverHint')}</p>
                <FileUpload
                  variant="cover"
                  multiple
                  maxFiles={5}
                  value={form.coverPhotoUrls}
                  onChange={(v) => setField('coverPhotoUrls', Array.isArray(v) ? v : v ? [v] : [])}
                  onUploadFile={handleUploadFile}
                  onImportUrl={handleImportUrl}
                  labels={labels}
                  onError={(msg) => setError(msg)}
                />
              </div>
            </section>

            <section className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                {t('dash.salon.section.services')}
              </h3>
              <div className="grid gap-2 sm:grid-cols-2">
                <Checkbox label={t('dealer.finance')} checked={form.offersFinancing} onChange={(e) => setField('offersFinancing', e.target.checked)} />
                <Checkbox label={t('dealer.tradeIn')} checked={form.offersTradeIn} onChange={(e) => setField('offersTradeIn', e.target.checked)} />
                <Checkbox label={t('dealer.warranty')} checked={form.offersWarranty} onChange={(e) => setField('offersWarranty', e.target.checked)} />
                <Checkbox label={t('dealer.testDrive')} checked={form.offersTestDrive} onChange={(e) => setField('offersTestDrive', e.target.checked)} />
              </div>
            </section>

            <section className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                {t('dash.salon.section.documents')}
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input label={t('dash.verify.form.taxId')} value={form.taxId} onChange={(e) => setField('taxId', e.target.value)} />
                <Input label={t('dash.verify.form.regNo')} value={form.businessRegNo} onChange={(e) => setField('businessRegNo', e.target.value)} />
              </div>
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
        </div>
      </form>
      )}
    </Modal>
  );
}
