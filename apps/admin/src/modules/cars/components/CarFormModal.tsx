import { useEffect, useMemo, useState } from 'react';
import {
  useCreateCarMutation,
  useUpdateCarMutation,
  useGetCarQuery,
} from '@/services/endpoints/cars/carsApi';
import { useGetDealersQuery } from '@/services/endpoints/dealers/dealersApi';
import type { AdminCar, CarCondition, CreateCarRequest, FuelType, Transmission } from '@cars/types';
import { LISTING_BADGE_LABEL_KEYS, type ListingBadgeKey } from '@cars/shared/listing-badges';
import { PUBLIC_ORDER_LISTINGS_ENABLED } from '@cars/shared/product';
import { LISTING_MEDIA, listingImageErrorKey, validateListingImageFile } from '@cars/shared/media';
import { Alert, Button, Input, Select, PageLoader } from '@cars/ui/components';
import { RadioGroup, RadioGroupItem } from '@cars/ui/data-table';
import { ListingBadgePicker } from '@cars/ui/listing-badges';
import { FileUpload } from '@cars/ui/file-upload';
import { RichTextEditor } from '@cars/ui/rich-text-editor';
import { Modal, useToast } from '@cars/ui/overlays';
import { CitySelect } from '@cars/ui/searchable-select';
import {
  CONDITION_LABELS,
  FUEL_TYPE_LABELS,
  TRANSMISSION_LABELS,
  conditionTypeKey,
  fuelTypeKey,
  transmissionTypeKey,
} from '@cars/shared';
import { t } from '@/shared/utils/t';
import { extractApiErrorBody, getApiErrorMessage, mapValidationErrors } from '@/shared/utils/apiError';
import { useLoadCities } from '@/shared/hooks/useLoadCities';
import { getRichTextEditorLabels } from '@/shared/utils/richTextEditorLabels';
import { adminMediaErrorMessage, importMediaFromUrl, uploadFileViaPresign } from '@/shared/media/upload';
import { AdminListingVideoField } from './AdminListingVideoField';
import type { TranslationKey } from '@cars/shared/i18n';

interface CarFormState {
  dealerId: string;
  make: string;
  model: string;
  year: string;
  price: string;
  mileage: string;
  color: string;
  fuelType: FuelType | '';
  transmission: Transmission | '';
  condition: CarCondition | '';
  bodyType: string;
  engineSize: string;
  horsepower: string;
  doors: string;
  seats: string;
  drivetrain: string;
  vin: string;
  location: string;
  description: string;
  imageUrls: string[];
  videoUrl: string;
  isOfficial: boolean;
  hasShowroom: boolean;
  vinVerified: boolean;
  availableByOrder: boolean;
  customsIncluded: boolean | null;
  barterPossible: boolean;
  creditAvailable: boolean;
  creditRate: string;
}

const EMPTY: CarFormState = {
  dealerId: '',
  make: '',
  model: '',
  year: '',
  price: '',
  mileage: '',
  color: '',
  fuelType: '',
  transmission: '',
  condition: '',
  bodyType: '',
  engineSize: '',
  horsepower: '',
  doors: '',
  seats: '',
  drivetrain: '',
  vin: '',
  location: '',
  description: '',
  imageUrls: [],
  videoUrl: '',
  isOfficial: false,
  hasShowroom: false,
  vinVerified: false,
  availableByOrder: false,
  customsIncluded: null,
  barterPossible: false,
  creditAvailable: false,
  creditRate: '',
};

const COMPACT_GRID =
  'grid grid-cols-2 gap-2 sm:grid-cols-3 [&_label]:text-xs [&_input]:h-8 [&_input]:py-1 [&_select]:h-8 [&_button]:min-h-8 [&_button]:py-1 [&_button]:text-sm [&>div]:gap-1';

const FIELD_SM = 'h-8 py-1';

export function carToForm(car: AdminCar): CarFormState {
  const images = (car.media ?? [])
    .filter((m) => m.mediaType === 'IMAGE')
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((m) => m.url);
  return {
    dealerId: car.dealerId != null ? String(car.dealerId) : '',
    make: car.make,
    model: car.model,
    year: String(car.year),
    price: String(car.price),
    mileage: String(car.mileage),
    color: car.color,
    fuelType: car.fuelType,
    transmission: car.transmission,
    condition: car.condition,
    bodyType: car.bodyType ?? '',
    engineSize: car.engineSize != null ? String(car.engineSize / 1000) : '',
    horsepower: car.horsepower != null ? String(car.horsepower) : '',
    doors: car.doors != null ? String(car.doors) : '',
    seats: car.seats != null ? String(car.seats) : '',
    drivetrain: car.drivetrain ?? '',
    vin: car.vin ?? '',
    location: car.location ?? '',
    description: car.description ?? '',
    imageUrls: images.length > 0 ? images : (car.primaryImageUrl ? [car.primaryImageUrl] : []),
    // carried on every save: the update replaces all media, so a missing video meant a deleted one
    videoUrl: (car.media ?? []).find((m) => m.mediaType === 'VIDEO')?.url ?? '',
    isOfficial: car.isOfficial,
    hasShowroom: car.hasShowroom,
    vinVerified: car.vinVerified,
    availableByOrder: car.availableByOrder,
    customsIncluded: car.customsIncluded ?? null,
    barterPossible: car.barterPossible,
    creditAvailable: car.creditAvailable,
    creditRate: car.creditRate != null ? String(car.creditRate) : '',
  };
}

export function toRequest(form: CarFormState): CreateCarRequest | null {
  if (!form.fuelType || !form.transmission || !form.condition) {
    return null;
  }
  if (form.imageUrls.length < LISTING_MEDIA.minImages || form.imageUrls.length > LISTING_MEDIA.maxImages) {
    return null;
  }

  return {
    make: form.make.trim(),
    model: form.model.trim(),
    year: Number(form.year),
    price: Number(form.price),
    mileage: Number(form.mileage),
    color: form.color.trim(),
    fuelType: form.fuelType,
    transmission: form.transmission,
    condition: form.condition,
    bodyType: form.bodyType.trim() || undefined,
    engineSize: form.engineSize ? Math.round(Number(form.engineSize) * 1000) : undefined,
    horsepower: form.horsepower ? Number(form.horsepower) : undefined,
    doors: form.doors ? Number(form.doors) : undefined,
    seats: form.seats ? Number(form.seats) : undefined,
    drivetrain: form.drivetrain.trim() || undefined,
    vin: form.vin.trim() || undefined,
    location: form.location.trim() || undefined,
    description: form.description.trim() || undefined,
    imageUrls: form.imageUrls,
    videoUrl: form.videoUrl || undefined,
    isOfficial: form.isOfficial,
    hasShowroom: form.hasShowroom,
    vinVerified: form.vinVerified,
    availableByOrder: form.availableByOrder,
    customsIncluded: form.availableByOrder ? form.customsIncluded : null,
    barterPossible: form.barterPossible,
    creditAvailable: form.creditAvailable,
    creditRate: form.creditAvailable && form.creditRate ? Number(form.creditRate) : undefined,
  };
}

function badgeLabel(key: ListingBadgeKey): string {
  return t(LISTING_BADGE_LABEL_KEYS[key] as TranslationKey);
}

interface Props {
  car?: AdminCar | null;
  onClose: () => void;
}

export function CarFormModal({ car, onClose }: Props) {
  const isEdit = !!car;
  const toast = useToast();
  const { data: fullCar, isLoading: loadingFull } = useGetCarQuery(car?.id ?? 0, {
    skip: !car?.id,
  });
  const source = fullCar ?? car ?? null;
  const [form, setForm] = useState<CarFormState>(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [createCar, { isLoading: creating }] = useCreateCarMutation();
  const [updateCar, { isLoading: updating }] = useUpdateCarMutation();
  const { data: dealersPage } = useGetDealersQuery({ size: 200 });
  const loadCities = useLoadCities();

  useEffect(() => {
    setForm(source ? carToForm(source) : EMPTY);
    setError(null);
  }, [source]);

  const dealerOptions = useMemo(
    () =>
      (dealersPage?.content ?? []).map((d) => ({
        value: String(d.id),
        label: d.companyName,
      })),
    [dealersPage],
  );

  const fuelOptions = (Object.keys(FUEL_TYPE_LABELS) as FuelType[]).map((v) => ({
    value: v,
    label: t(fuelTypeKey(v)),
  }));
  const transmissionOptions = (Object.keys(TRANSMISSION_LABELS) as Transmission[]).map((v) => ({
    value: v,
    label: t(transmissionTypeKey(v)),
  }));
  const conditionOptions = (Object.keys(CONDITION_LABELS) as CarCondition[]).map((v) => ({
    value: v,
    label: t(conditionTypeKey(v)),
  }));

  const uploadLabels = useMemo(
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
    [],
  );

  async function handleUploadFile(file: File): Promise<string> {
    const check = await validateListingImageFile(file);
    if (!check.ok) {
      throw new Error(t(listingImageErrorKey(check.error ?? 'type')));
    }
    try {
      return await uploadFileViaPresign(file, 'IMAGE');
    } catch (err) {
      throw new Error(adminMediaErrorMessage(err));
    }
  }

  async function handleImportUrl(url: string): Promise<string> {
    try {
      return await importMediaFromUrl(url, 'IMAGE');
    } catch (err) {
      throw new Error(adminMediaErrorMessage(err));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    try {
      if (
        form.imageUrls.length < LISTING_MEDIA.minImages ||
        form.imageUrls.length > LISTING_MEDIA.maxImages
      ) {
        setError(t('listing.validation.photos'));
        return;
      }
      if (form.availableByOrder && form.customsIncluded == null) {
        setError(t('listing.validation.customs'));
        return;
      }
      const body = toRequest(form);
      if (!body) {
        setError(t('admin.cars.specsRequired'));
        return;
      }

      if (isEdit && car) {
        await updateCar({ id: car.id, body }).unwrap();
        toast.success(t('toast.cars.updated'));
      } else {
        await createCar({
          ...body,
          ...(form.dealerId ? { dealerId: Number(form.dealerId) } : {}),
        }).unwrap();
        toast.success(t('toast.cars.created'));
      }
      onClose();
    } catch (err) {
      const apiBody = extractApiErrorBody(err);
      const apiFieldErrors = mapValidationErrors(apiBody, t);
      if (Object.keys(apiFieldErrors).length > 0) {
        const summary = Object.entries(apiFieldErrors)
          .map(([field, message]) => `${field}: ${message}`)
          .join(' · ');
        setError(summary);
      } else {
        setError(getApiErrorMessage(err, t('common.error'), t));
      }
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={isEdit ? t('admin.cars.edit') : t('admin.cars.create')}
      className="max-w-3xl"
      bodyClassName="!p-0"
    >
      {isEdit && loadingFull && !fullCar ? (
        <div className="px-5 py-10">
          <PageLoader />
        </div>
      ) : (
        <form noValidate onSubmit={handleSubmit} className="flex flex-col">
          <div className="max-h-[min(70dvh,40rem)] space-y-3 overflow-y-auto px-5 py-4">
            {error && <Alert variant="error">{error}</Alert>}

            {!isEdit && (
              <div className="[&_label]:text-xs [&>div]:gap-1">
                <Select
                  label={t('admin.cars.dealerOptional')}
                  value={form.dealerId}
                  onChange={(e) => setForm((p) => ({ ...p, dealerId: e.target.value }))}
                  options={dealerOptions}
                  placeholder={t('admin.cars.noDealer')}
                  className={FIELD_SM}
                />
              </div>
            )}

            <div className={COMPACT_GRID}>
              <Input label={t('car.make')} value={form.make} onChange={(e) => setForm((p) => ({ ...p, make: e.target.value }))} className={FIELD_SM} required />
              <Input label={t('car.model')} value={form.model} onChange={(e) => setForm((p) => ({ ...p, model: e.target.value }))} className={FIELD_SM} required />
              <Input label={t('car.year')} type="number" value={form.year} onChange={(e) => setForm((p) => ({ ...p, year: e.target.value }))} className={FIELD_SM} required />
              <Input label={t('car.color')} value={form.color} onChange={(e) => setForm((p) => ({ ...p, color: e.target.value }))} className={FIELD_SM} required />
              <Input label={t('car.price')} type="number" value={form.price} onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))} className={FIELD_SM} required />
              <Input label={t('car.mileage')} type="number" value={form.mileage} onChange={(e) => setForm((p) => ({ ...p, mileage: e.target.value }))} className={FIELD_SM} required />
              <Select label={t('car.fuel')} value={form.fuelType} onChange={(e) => setForm((p) => ({ ...p, fuelType: e.target.value as FuelType }))} options={fuelOptions} placeholder={t('common.placeholder.dash')} className={FIELD_SM} required />
              <Select label={t('car.transmission')} value={form.transmission} onChange={(e) => setForm((p) => ({ ...p, transmission: e.target.value as Transmission }))} options={transmissionOptions} placeholder={t('common.placeholder.dash')} className={FIELD_SM} required />
              <Select label={t('car.condition')} value={form.condition} onChange={(e) => setForm((p) => ({ ...p, condition: e.target.value as CarCondition }))} options={conditionOptions} placeholder={t('common.placeholder.dash')} className={FIELD_SM} required />
              <Input label={t('car.body')} value={form.bodyType} onChange={(e) => setForm((p) => ({ ...p, bodyType: e.target.value }))} className={FIELD_SM} />
              <Input label={t('car.engineLiters')} type="number" step="0.1" value={form.engineSize} onChange={(e) => setForm((p) => ({ ...p, engineSize: e.target.value }))} className={FIELD_SM} />
              <Input label={t('car.hp')} type="number" value={form.horsepower} onChange={(e) => setForm((p) => ({ ...p, horsepower: e.target.value }))} className={FIELD_SM} />
              <Input label={t('car.doors')} type="number" value={form.doors} onChange={(e) => setForm((p) => ({ ...p, doors: e.target.value }))} className={FIELD_SM} />
              <Input label={t('car.seats')} type="number" value={form.seats} onChange={(e) => setForm((p) => ({ ...p, seats: e.target.value }))} className={FIELD_SM} />
              <Input label={t('car.drivetrain')} value={form.drivetrain} onChange={(e) => setForm((p) => ({ ...p, drivetrain: e.target.value }))} className={FIELD_SM} />
              <Input label={t('car.vin')} value={form.vin} onChange={(e) => setForm((p) => ({ ...p, vin: e.target.value }))} className={FIELD_SM} />
              <CitySelect
                label={t('car.location')}
                value={form.location}
                onChange={(location) => setForm((p) => ({ ...p, location }))}
                loadCities={loadCities}
                placeholder={t('admin.dealers.selectCity')}
                searchPlaceholder={t('action.search')}
                emptyMessage={t('listing.filters.suggestEmpty')}
                loadFailedMessage={t('admin.cars.citiesLoadError')}
                className="sm:col-span-1"
              />
            </div>

            <div>
              <p className="mb-1.5 text-xs font-medium text-gray-700">{t('listing.media.photos')}</p>
              <FileUpload
                value={form.imageUrls}
                onChange={(value) =>
                  setForm((p) => ({
                    ...p,
                    imageUrls: Array.isArray(value) ? value : value ? [value] : [],
                  }))
                }
                onUploadFile={handleUploadFile}
                onImportUrl={handleImportUrl}
                multiple
                maxFiles={LISTING_MEDIA.maxImages}
                labels={uploadLabels}
                onError={(message) => setError(message)}
              />
            </div>

            <AdminListingVideoField
              value={form.videoUrl}
              onChange={(videoUrl) => setForm((p) => ({ ...p, videoUrl }))}
              onError={(message) => setError(message)}
            />

            <RichTextEditor
              label={t('car.description')}
              placeholder={t('car.description.placeholder')}
              value={form.description}
              onChange={(description) => setForm((p) => ({ ...p, description }))}
              labels={getRichTextEditorLabels()}
              minHeight={100}
            />

            <ListingBadgePicker
              compact
              title={t('car.listingBadges')}
              value={{
                isOfficial: form.isOfficial,
                hasShowroom: form.hasShowroom,
                vinVerified: form.vinVerified,
                availableByOrder: form.availableByOrder,
                barterPossible: form.barterPossible,
                creditAvailable: form.creditAvailable,
                creditRate: form.creditRate ? Number(form.creditRate) : null,
              }}
              onChange={(patch) => {
                const { creditRate, ...rest } = patch;
                setForm((p) => ({
                  ...p,
                  ...rest,
                  ...(patch.availableByOrder === false ? { customsIncluded: null } : {}),
                  ...(creditRate !== undefined
                    ? { creditRate: creditRate != null ? String(creditRate) : '' }
                    : {}),
                }));
              }}
              getLabel={badgeLabel}
              creditRateLabel={t('car.creditRate.label')}
              hiddenKeys={PUBLIC_ORDER_LISTINGS_ENABLED ? [] : ['availableByOrder']}
            />
            {form.availableByOrder ? (
              <div className="space-y-2">
                <p className="text-sm font-medium text-gray-700">
                  {t('listing.customs.label')}
                  <span className="ml-1 text-red-500">*</span>
                </p>
                <p className="text-xs text-gray-500">{t('listing.customs.hint')}</p>
                <RadioGroup
                  name="adminCustomsIncluded"
                  value={form.customsIncluded == null ? '' : form.customsIncluded ? 'yes' : 'no'}
                  onValueChange={(next) => setForm((p) => ({ ...p, customsIncluded: next === 'yes' }))}
                >
                  <RadioGroupItem value="yes" label={t('listing.customs.included')} />
                  <RadioGroupItem value="no" label={t('listing.customs.notIncluded')} />
                </RadioGroup>
              </div>
            ) : null}
          </div>

          <div className="sticky bottom-0 z-10 flex justify-end gap-2 border-t border-gray-100 bg-white px-5 py-3">
            <Button type="button" variant="secondary" size="sm" onClick={onClose}>{t('action.cancel')}</Button>
            <Button type="submit" size="sm" isLoading={creating || updating}>{t('common.save')}</Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
