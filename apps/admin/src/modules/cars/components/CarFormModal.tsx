import { useEffect, useMemo, useState } from 'react';
import {
  useCreateCarMutation,
  useUpdateCarMutation,
} from '@/services/endpoints/cars/carsApi';
import { useGetDealersQuery } from '@/services/endpoints/dealers/dealersApi';
import type { AdminCar, CarCondition, CreateCarRequest, FuelType, Transmission } from '@cars/types';
import { LISTING_BADGE_LABEL_KEYS, type ListingBadgeKey } from '@cars/shared/listing-badges';
import { Alert, Button, Input, Select, Textarea } from '@cars/ui/components';
import { ListingBadgePicker } from '@cars/ui/listing-badges';
import { Modal, useToast } from '@cars/ui/overlays';
import { CitySelect } from '@cars/ui/searchable-select';
import { CONDITION_LABELS, FUEL_TYPE_LABELS, TRANSMISSION_LABELS } from '@cars/shared';
import { t } from '@/shared/utils/t';
import { extractApiErrorBody, getApiErrorMessage, mapValidationErrors } from '@/shared/utils/apiError';
import { useLoadCities } from '@/shared/hooks/useLoadCities';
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
  location: string;
  description: string;
  isOfficial: boolean;
  hasShowroom: boolean;
  vinVerified: boolean;
  availableByOrder: boolean;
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
  location: '',
  description: '',
  isOfficial: false,
  hasShowroom: false,
  vinVerified: false,
  availableByOrder: false,
  barterPossible: false,
  creditAvailable: false,
  creditRate: '',
};

const COMPACT_GRID =
  'grid grid-cols-2 gap-2 sm:grid-cols-3 [&_label]:text-xs [&_input]:h-8 [&_input]:py-1 [&_select]:h-8 [&_button]:min-h-8 [&_button]:py-1 [&_button]:text-sm [&>div]:gap-1';

const FIELD_SM = 'h-8 py-1';

function carToForm(car: AdminCar): CarFormState {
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
    location: car.location ?? '',
    description: car.description ?? '',
    isOfficial: car.isOfficial,
    hasShowroom: car.hasShowroom,
    vinVerified: car.vinVerified,
    availableByOrder: car.availableByOrder,
    barterPossible: car.barterPossible,
    creditAvailable: car.creditAvailable,
    creditRate: car.creditRate != null ? String(car.creditRate) : '',
  };
}

function toRequest(form: CarFormState): CreateCarRequest | null {
  if (!form.fuelType || !form.transmission || !form.condition) {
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
    location: form.location.trim() || undefined,
    description: form.description.trim() || undefined,
    isOfficial: form.isOfficial,
    hasShowroom: form.hasShowroom,
    vinVerified: form.vinVerified,
    availableByOrder: form.availableByOrder,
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
  const [form, setForm] = useState<CarFormState>(car ? carToForm(car) : EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [createCar, { isLoading: creating }] = useCreateCarMutation();
  const [updateCar, { isLoading: updating }] = useUpdateCarMutation();
  const { data: dealersPage } = useGetDealersQuery({ size: 200 });
  const loadCities = useLoadCities();

  useEffect(() => {
    setForm(car ? carToForm(car) : EMPTY);
    setError(null);
  }, [car]);

  const dealerOptions = useMemo(
    () =>
      (dealersPage?.content ?? []).map((d) => ({
        value: String(d.id),
        label: d.companyName,
      })),
    [dealersPage],
  );

  const fuelOptions = Object.entries(FUEL_TYPE_LABELS).map(([v, l]) => ({ value: v, label: l }));
  const transmissionOptions = Object.entries(TRANSMISSION_LABELS).map(([v, l]) => ({ value: v, label: l }));
  const conditionOptions = Object.entries(CONDITION_LABELS).map(([v, l]) => ({ value: v, label: l }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    try {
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
      const body = extractApiErrorBody(err);
      const apiFieldErrors = mapValidationErrors(body, t);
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
      <form onSubmit={handleSubmit} className="flex flex-col">
        <div className="space-y-3 px-5 py-4">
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
            <Select label={t('car.fuel')} value={form.fuelType} onChange={(e) => setForm((p) => ({ ...p, fuelType: e.target.value as FuelType }))} options={fuelOptions} placeholder="—" className={FIELD_SM} required />
            <Select label={t('car.transmission')} value={form.transmission} onChange={(e) => setForm((p) => ({ ...p, transmission: e.target.value as Transmission }))} options={transmissionOptions} placeholder="—" className={FIELD_SM} required />
            <Select label={t('car.condition')} value={form.condition} onChange={(e) => setForm((p) => ({ ...p, condition: e.target.value as CarCondition }))} options={conditionOptions} placeholder="—" className={FIELD_SM} required />
            <CitySelect
              label={t('car.location')}
              value={form.location}
              onChange={(location) => setForm((p) => ({ ...p, location }))}
              loadCities={loadCities}
              placeholder={t('admin.dealers.selectCity')}
              searchPlaceholder={t('action.search')}
              emptyMessage={t('admin.cars.citiesLoadError')}
              className="sm:col-span-1"
            />
          </div>

          <div className="[&_label]:text-xs [&>div]:gap-1">
            <Textarea
              label={t('car.description')}
              placeholder={t('car.description.placeholder')}
              rows={3}
              value={form.description}
              onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              className="min-h-[4.5rem] py-2 text-sm"
            />
          </div>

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
                ...(creditRate !== undefined
                  ? { creditRate: creditRate != null ? String(creditRate) : '' }
                  : {}),
              }));
            }}
            getLabel={badgeLabel}
            creditRateLabel={t('car.creditRate.label')}
          />
        </div>

        <div className="sticky bottom-0 z-10 flex justify-end gap-2 border-t border-gray-100 bg-white px-5 py-3">
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>{t('action.cancel')}</Button>
          <Button type="submit" size="sm" isLoading={creating || updating}>{t('common.save')}</Button>
        </div>
      </form>
    </Modal>
  );
}
