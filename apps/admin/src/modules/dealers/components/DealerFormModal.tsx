import { useEffect, useState } from 'react';
import {
  useCreateDealerMutation,
  useUpdateDealerMutation,
  type AdminCreateDealerPayload,
  type AdminUpdateDealerPayload,
} from '@/services/endpoints/dealers/dealersApi';
import type { AdminDealer } from '@cars/types';
import { Alert, Button, Input } from '@cars/ui/components';
import { Modal, useToast } from '@cars/ui/overlays';
import { CitySelect } from '@cars/ui/searchable-select';
import { t } from '@/shared/utils/t';
import { extractApiErrorBody, getApiErrorMessage, mapValidationErrors } from '@/shared/utils/apiError';
import { useLoadCities } from '@/shared/hooks/useLoadCities';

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
};

function dealerToForm(d: AdminDealer): FormState {
  return {
    firstName: d.firstName,
    lastName: d.lastName,
    email: d.email,
    phone: d.phone ?? '',
    password: '',
    companyName: d.companyName,
    city: d.city ?? '',
    website: d.website ?? '',
    address: d.address ?? '',
    enabled: d.enabled,
  };
}

interface Props {
  dealer?: AdminDealer | null;
  onClose: () => void;
}

export function DealerFormModal({ dealer, onClose }: Props) {
  const isEdit = !!dealer;
  const toast = useToast();
  const [form, setForm] = useState<FormState>(dealer ? dealerToForm(dealer) : EMPTY);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [createDealer, { isLoading: creating }] = useCreateDealerMutation();
  const [updateDealer, { isLoading: updating }] = useUpdateDealerMutation();
  const loadCities = useLoadCities();

  useEffect(() => {
    setForm(dealer ? dealerToForm(dealer) : EMPTY);
    setFieldErrors({});
    setError(null);
  }, [dealer]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    try {
      if (isEdit && dealer) {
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

  return (
    <Modal
      open
      onClose={onClose}
      title={isEdit ? t('admin.dealers.edit') : t('admin.dealers.create')}
      className="max-w-lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <Alert variant="error">{error}</Alert>}

        <div className="grid grid-cols-2 gap-3">
          <Input label={t('auth.name.first')} value={form.firstName} error={fieldErrors.firstName} onChange={(e) => setForm((p) => ({ ...p, firstName: e.target.value }))} required />
          <Input label={t('auth.name.last')} value={form.lastName} error={fieldErrors.lastName} onChange={(e) => setForm((p) => ({ ...p, lastName: e.target.value }))} required />
        </div>

        <Input label={t('dealer.title')} value={form.companyName} error={fieldErrors.companyName} onChange={(e) => setForm((p) => ({ ...p, companyName: e.target.value }))} required />
        <Input label={t('auth.email')} value={form.email} error={fieldErrors.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} required />
        <Input label={t('auth.phone')} value={form.phone} error={fieldErrors.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} required />

        <Input
          label={isEdit ? t('admin.staff.passwordOptional') : t('auth.password')}
          type="password"
          value={form.password}
          error={fieldErrors.password}
          onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
          required={!isEdit}
        />

        <div className="grid grid-cols-2 gap-3">
          <CitySelect
            label={t('admin.dealers.city')}
            value={form.city}
            onChange={(city) => setForm((p) => ({ ...p, city }))}
            loadCities={loadCities}
            placeholder={t('admin.dealers.selectCity')}
            searchPlaceholder={t('action.search')}
            emptyMessage={t('admin.cars.citiesLoadError')}
          />
          <Input label={t('dealer.website')} value={form.website} onChange={(e) => setForm((p) => ({ ...p, website: e.target.value }))} />
        </div>

        <Input label={t('admin.verification.address')} value={form.address} onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))} />

        {isEdit && (
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={form.enabled} onChange={(e) => setForm((p) => ({ ...p, enabled: e.target.checked }))} />
            {t('status.active')}
          </label>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>{t('action.cancel')}</Button>
          <Button type="submit" isLoading={creating || updating}>{t('common.save')}</Button>
        </div>
      </form>
    </Modal>
  );
}
