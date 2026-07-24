import { useEffect, useState } from 'react';
import {
  useCreateUserMutation,
  useUpdateUserMutation,
  type AdminCreateUserPayload,
  type AdminUpdateUserPayload,
} from '@/services/endpoints/users/usersApi';
import type { AdminUser } from '@cars/types';
import { Alert, Button, Input, Select } from '@cars/ui/components';
import { Modal, useToast } from '@cars/ui/overlays';
import { t } from '@/shared/utils/t';
import { extractApiErrorBody, getApiErrorMessage, mapValidationErrors } from '@/shared/utils/apiError';
import { isOtpPlaceholderEmail } from '@/shared/utils/otpEmail';

interface FormState {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  role: 'BUYER' | 'DEALER';
  companyName: string;
  enabled: boolean;
}

const EMPTY: FormState = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  password: '',
  role: 'BUYER',
  companyName: '',
  enabled: true,
};

function userToForm(u: AdminUser): FormState {
  return {
    firstName: u.firstName,
    lastName: u.lastName,
    // OTP signups carry a synthetic placeholder email — show empty instead
    email: isOtpPlaceholderEmail(u.email) ? '' : u.email,
    phone: u.phone,
    password: '',
    role: u.role === 'DEALER' ? 'DEALER' : 'BUYER',
    companyName: '',
    enabled: u.enabled,
  };
}

interface Props {
  user?: AdminUser | null;
  onClose: () => void;
}

export function UserFormModal({ user, onClose }: Props) {
  const isEdit = !!user;
  const toast = useToast();
  const [form, setForm] = useState<FormState>(user ? userToForm(user) : EMPTY);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [error, setError] = useState<string | null>(null);
  const [createUser, { isLoading: creating }] = useCreateUserMutation();
  const [updateUser, { isLoading: updating }] = useUpdateUserMutation();

  useEffect(() => {
    setForm(user ? userToForm(user) : EMPTY);
    setFieldErrors({});
    setError(null);
  }, [user]);

  const roleOptions = [
    { value: 'BUYER', label: 'BUYER' },
    { value: 'DEALER', label: 'DEALER' },
  ];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    if (!isEdit && form.role === 'DEALER' && !form.companyName.trim()) {
      setError(t('admin.users.companyRequired'));
      return;
    }

    try {
      if (isEdit && user) {
        const body: AdminUpdateUserPayload = {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          // Empty email on an OTP account keeps the placeholder untouched
          email: form.email.trim() || user.email,
          phone: form.phone.trim(),
          enabled: form.enabled,
          role: form.role,
          ...(form.password ? { password: form.password } : {}),
        };
        await updateUser({ id: user.id, body }).unwrap();
        toast.success(t('toast.users.updated'));
      } else {
        const body: AdminCreateUserPayload = {
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          password: form.password,
          role: form.role,
          ...(form.role === 'DEALER' ? { companyName: form.companyName.trim() } : {}),
        };
        await createUser(body).unwrap();
        toast.success(t('toast.users.created'));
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
      title={isEdit ? t('admin.users.edit') : t('admin.users.create')}
      className="max-w-lg"
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-4">
        {error && <Alert variant="error">{error}</Alert>}

        <div className="grid grid-cols-2 gap-3">
          <Input label={t('auth.name.first')} value={form.firstName} error={fieldErrors.firstName} onChange={(e) => setForm((p) => ({ ...p, firstName: e.target.value }))} required />
          <Input label={t('auth.name.last')} value={form.lastName} error={fieldErrors.lastName} onChange={(e) => setForm((p) => ({ ...p, lastName: e.target.value }))} required />
        </div>

        <Input
          label={t('auth.email')}
          value={form.email}
          error={fieldErrors.email}
          placeholder={isEdit && isOtpPlaceholderEmail(user?.email) ? t('admin.users.otpSignup') : undefined}
          onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
          required={!(isEdit && isOtpPlaceholderEmail(user?.email))}
        />
        <Input label={t('auth.phone')} value={form.phone} error={fieldErrors.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} required />

        <Input
          label={isEdit ? t('admin.staff.passwordOptional') : t('auth.password')}
          type="password"
          value={form.password}
          error={fieldErrors.password}
          onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
          required={!isEdit}
        />

        <Select
          label={t('admin.users.role')}
          value={form.role}
          onChange={(e) => setForm((p) => ({ ...p, role: e.target.value as 'BUYER' | 'DEALER' }))}
          options={roleOptions}
          disabled={isEdit && user?.role === 'DEALER' && !!user.dealerId}
        />

        {!isEdit && form.role === 'DEALER' && (
          <Input label={t('dealer.title')} value={form.companyName} error={fieldErrors.companyName} onChange={(e) => setForm((p) => ({ ...p, companyName: e.target.value }))} required />
        )}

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
