import { useEffect, useMemo, useState } from 'react';
import {
  useCreateCarMutation,
  useUpdateCarMutation,
} from '@/services/endpoints/cars/carsApi';
import { useGetDealersQuery } from '@/services/endpoints/dealers/dealersApi';
import type { AdminCar, CarCondition, CreateCarRequest, FuelType, Transmission } from '@cars/types';
import { Alert, Button, Input, Select } from '@cars/ui/components';
import { Modal, useToast } from '@cars/ui/overlays';
import { CitySelect } from '@cars/ui/searchable-select';
import { CONDITION_LABELS, FUEL_TYPE_LABELS, TRANSMISSION_LABELS } from '@cars/shared';
import { t } from '@/shared/utils/t';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { useLoadCities } from '@/shared/hooks/useLoadCities';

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
};

function carToForm(car: AdminCar): CarFormState {
  return {
    dealerId: String(car.dealerId),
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
  };
}

function toRequest(form: CarFormState): CreateCarRequest {
  return {
    make: form.make.trim(),
    model: form.model.trim(),
    year: Number(form.year),
    price: Number(form.price),
    mileage: Number(form.mileage),
    color: form.color.trim(),
    fuelType: form.fuelType as FuelType,
    transmission: form.transmission as Transmission,
    condition: form.condition as CarCondition,
    location: form.location.trim() || undefined,
    description: form.description.trim() || undefined,
  };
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

    if (!isEdit && !form.dealerId) {
      setError(t('admin.cars.dealerRequired'));
      return;
    }

    try {
      const body = toRequest(form);
      if (isEdit && car) {
        await updateCar({ id: car.id, body }).unwrap();
        toast.success(t('toast.cars.updated'));
      } else {
        await createCar({ ...body, dealerId: Number(form.dealerId) }).unwrap();
        toast.success(t('toast.cars.created'));
      }
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, t('common.error'), t));
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={isEdit ? t('admin.cars.edit') : t('admin.cars.create')}
      className="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <Alert variant="error">{error}</Alert>}

        {!isEdit && (
          <Select
            label={t('dealer.title')}
            value={form.dealerId}
            onChange={(e) => setForm((p) => ({ ...p, dealerId: e.target.value }))}
            options={dealerOptions}
            placeholder={t('admin.cars.selectDealer')}
          />
        )}

        <div className="grid grid-cols-2 gap-3">
          <Input label={t('car.make')} value={form.make} onChange={(e) => setForm((p) => ({ ...p, make: e.target.value }))} required />
          <Input label={t('car.model')} value={form.model} onChange={(e) => setForm((p) => ({ ...p, model: e.target.value }))} required />
          <Input label={t('car.year')} type="number" value={form.year} onChange={(e) => setForm((p) => ({ ...p, year: e.target.value }))} required />
          <Input label={t('car.color')} value={form.color} onChange={(e) => setForm((p) => ({ ...p, color: e.target.value }))} required />
          <Input label={t('car.price')} type="number" value={form.price} onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))} required />
          <Input label={t('car.mileage')} type="number" value={form.mileage} onChange={(e) => setForm((p) => ({ ...p, mileage: e.target.value }))} required />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Select label={t('car.fuel')} value={form.fuelType} onChange={(e) => setForm((p) => ({ ...p, fuelType: e.target.value as FuelType }))} options={fuelOptions} placeholder="—" />
          <Select label={t('car.transmission')} value={form.transmission} onChange={(e) => setForm((p) => ({ ...p, transmission: e.target.value as Transmission }))} options={transmissionOptions} placeholder="—" />
          <Select label={t('car.condition')} value={form.condition} onChange={(e) => setForm((p) => ({ ...p, condition: e.target.value as CarCondition }))} options={conditionOptions} placeholder="—" />
        </div>

        <CitySelect
          label={t('car.location')}
          value={form.location}
          onChange={(location) => setForm((p) => ({ ...p, location }))}
          loadCities={loadCities}
          placeholder={t('admin.dealers.selectCity')}
          searchPlaceholder={t('action.search')}
          emptyMessage={t('admin.cars.citiesLoadError')}
        />
        <Input label={t('car.description')} value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>{t('action.cancel')}</Button>
          <Button type="submit" isLoading={creating || updating}>{t('common.save')}</Button>
        </div>
      </form>
    </Modal>
  );
}
