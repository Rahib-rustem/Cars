'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import { Button, Input, Select } from '@/design-system';
import { FUEL_TYPE_LABELS, CONDITION_LABELS, TRANSMISSION_LABELS } from '@cars/shared';
import { useI18n } from '@/shared/contexts/I18nContext';

const fuelOptions         = Object.entries(FUEL_TYPE_LABELS).map(([v, l]) => ({ value: v, label: l }));
const transmissionOptions = Object.entries(TRANSMISSION_LABELS).map(([v, l]) => ({ value: v, label: l }));
const conditionOptions    = Object.entries(CONDITION_LABELS).map(([v, l]) => ({ value: v, label: l }));

interface CarFiltersProps {
  initialParams: Record<string, string>;
}

export function CarFilters({ initialParams }: CarFiltersProps) {
  const router     = useRouter();
  const { t }      = useI18n();
  const [values, setValues] = useState({ ...initialParams });

  const set = (key: string, val: string) => setValues((prev) => ({ ...prev, [key]: val }));

  const apply = useCallback(() => {
    const params = new URLSearchParams();
    Object.entries(values).forEach(([k, v]) => { if (v) params.set(k, v); });
    params.set('page', '0');
    router.push(`/cars?${params.toString()}`);
  }, [values, router]);

  const reset = () => { setValues({}); router.push('/cars'); };

  return (
    <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-card">
      <h2 className="mb-4 font-semibold text-gray-900">{t('action.filter')}</h2>
      <div className="flex flex-col gap-4">
        <Input label={t('car.make')}  placeholder="BMW, Toyota..." value={values.make ?? ''}     onChange={(e) => set('make', e.target.value)} />
        <Input label={t('car.model')} placeholder="Model adı"     value={values.model ?? ''}    onChange={(e) => set('model', e.target.value)} />
        <div className="grid grid-cols-2 gap-2">
          <Input label={`${t('car.year')} (min)`} type="number" placeholder="2000" value={values.yearMin ?? ''} onChange={(e) => set('yearMin', e.target.value)} />
          <Input label={`${t('car.year')} (maks)`} type="number" placeholder="2025" value={values.yearMax ?? ''} onChange={(e) => set('yearMax', e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Input label={`${t('car.price')} (min)`} type="number" placeholder="0"      value={values.priceMin ?? ''} onChange={(e) => set('priceMin', e.target.value)} />
          <Input label={`${t('car.price')} (maks)`} type="number" placeholder="100000" value={values.priceMax ?? ''} onChange={(e) => set('priceMax', e.target.value)} />
        </div>
        <Input label={`Maks. ${t('car.mileage')} (km)`} type="number" placeholder="200000" value={values.mileageMax ?? ''} onChange={(e) => set('mileageMax', e.target.value)} />
        <Select label={t('car.fuel')}         options={fuelOptions}         value={values.fuelType ?? ''}     onChange={(e) => set('fuelType', e.target.value)}     placeholder={t('common.all')} />
        <Select label={t('car.transmission')} options={transmissionOptions} value={values.transmission ?? ''} onChange={(e) => set('transmission', e.target.value)} placeholder={t('common.all')} />
        <Select label={t('car.condition')}    options={conditionOptions}    value={values.condition ?? ''}    onChange={(e) => set('condition', e.target.value)}    placeholder={t('common.all')} />
        <Input label={t('car.location')} placeholder="Bakı, Gəncə..." value={values.location ?? ''} onChange={(e) => set('location', e.target.value)} />
        <div className="flex gap-2 pt-2">
          <Button onClick={apply} className="flex-1">{t('action.search')}</Button>
          <Button variant="secondary" onClick={reset}>{t('action.reset')}</Button>
        </div>
      </div>
    </div>
  );
}
