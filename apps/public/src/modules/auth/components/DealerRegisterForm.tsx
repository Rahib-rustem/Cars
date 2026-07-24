'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Input, Alert } from '@cars/ui/components';
import { EyeIcon, EyeOffIcon } from '@cars/ui/icons';
import { PhoneInput } from '@/design-system';
import { extractApiErrorBody, getApiErrorMessage, mapValidationErrors } from '@cars/shared/errors';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useI18n } from '@/shared/contexts/I18nContext';
import { authApi } from '../services/authApi';
import { AsyncStatus } from '@cars/types';

interface FormState {
  firstName:       string;
  lastName:        string;
  email:           string;
  password:        string;
  confirmPassword: string;
  phone:           string;
  companyName:     string;
}

const INITIAL: FormState = {
  firstName: '', lastName: '', email: '',
  password: '', confirmPassword: '', phone: '', companyName: '',
};

export function DealerRegisterForm() {
  const router    = useRouter();
  const { login } = useAuth();
  const { t }     = useI18n();

  const [form, setForm]     = useState<FormState>(INITIAL);
  const [showPw, setShowPw] = useState(false);
  const [status, setStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [errors, setErrors] = useState<Partial<FormState & { general: string }>>({});

  function set(field: keyof FormState) {
    return (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  function validate(): boolean {
    const e: typeof errors = {};
    if (!form.firstName.trim())          e.firstName       = t('auth.error.required.first');
    if (!form.lastName.trim())           e.lastName        = t('auth.error.required.last');
    if (!form.email.includes('@'))       e.email           = t('auth.error.email');
    if (form.password.length < 8)        e.password        = t('auth.error.password.min');
    if (form.password !== form.confirmPassword) e.confirmPassword = t('auth.error.password.match');
    if (form.phone.length < 12)          e.phone           = t('auth.error.phone');
    if (!form.companyName.trim())        e.companyName     = t('auth.error.required.company');
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setStatus(AsyncStatus.LOADING);
    try {
      const res = await authApi.register({
        firstName: form.firstName,
        lastName:  form.lastName,
        email:     form.email,
        password:  form.password,
        phone:     form.phone,
        role:      'DEALER',
        companyName: form.companyName,
      });
      login(res.data);
      setStatus(AsyncStatus.SUCCESS);
      router.push('/dashboard');
    } catch (err: unknown) {
      const body = extractApiErrorBody(err);
      const apiFieldErrors = mapValidationErrors(body, t);
      if (Object.keys(apiFieldErrors).length > 0) {
        setErrors(apiFieldErrors as Partial<FormState & { general: string }>);
      } else {
        setErrors({
          general: getApiErrorMessage(err, t('auth.error.register.generic'), t),
        });
      }
      setStatus(AsyncStatus.ERROR);
    }
  }

  const isLoading = status === AsyncStatus.LOADING;

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-4">
        <Input label={t('auth.name.first')} value={form.firstName} onChange={set('firstName')}
          placeholder="Əli" error={errors.firstName} disabled={isLoading} />
        <Input label={t('auth.name.last')} value={form.lastName} onChange={set('lastName')}
          placeholder="Həsənov" error={errors.lastName} disabled={isLoading} />
      </div>

      <Input label={t('auth.email')} type="email" value={form.email} onChange={set('email')}
        placeholder="ali@salon.az" error={errors.email}
        autoComplete="email" disabled={isLoading} />

      <Input label={t('auth.company')} value={form.companyName} onChange={set('companyName')}
        placeholder="Premium Auto Salon" error={errors.companyName} disabled={isLoading} />

      <PhoneInput label={t('auth.phone')} value={form.phone}
        onChange={(v) => setForm((f) => ({ ...f, phone: v }))}
        error={errors.phone} disabled={isLoading} />

      <Input
        label={t('auth.password')}
        type={showPw ? 'text' : 'password'}
        value={form.password}
        onChange={set('password')}
        placeholder={t('auth.error.password.min')}
        error={errors.password}
        autoComplete="new-password"
        disabled={isLoading}
        rightIcon={
          <Button type="button" variant="ghost" size="icon" tabIndex={-1}
            onClick={() => setShowPw((v) => !v)} className="h-7 w-7 text-gray-400 hover:text-gray-600">
            {showPw ? <EyeOffIcon size={16} /> : <EyeIcon size={16} />}
          </Button>
        }
      />

      <Input
        label={t('auth.confirm.password')}
        type="password"
        value={form.confirmPassword}
        onChange={set('confirmPassword')}
        placeholder="••••••••"
        error={errors.confirmPassword}
        autoComplete="new-password"
        disabled={isLoading}
      />

      {errors.general && <Alert variant="error">{errors.general}</Alert>}

      <Button type="submit" isLoading={isLoading} className="mt-1 w-full">
        {t('auth.create.account')}
      </Button>

      <p className="text-center text-sm text-gray-500">
        {t('auth.has.account')}{' '}
        <a href="/login?tab=dealer" className="font-medium text-primary-600 hover:underline">
          {t('action.login')}
        </a>
      </p>
    </form>
  );
}
