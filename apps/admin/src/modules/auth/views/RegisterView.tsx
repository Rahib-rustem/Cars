import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppDispatch } from '@/store/hooks';
import { setCredentials } from '@/store/slices/authSlice';
import {
  useAdminRegisterMutation,
  useGetAdminSetupStatusQuery,
  useLazyEnsureCsrfQuery,
} from '@/services/endpoints/auth/authApi';
import { Button, Input, Card, CardBody, Alert, PageLoader } from '@cars/ui/components';
import { AsyncStatus } from '@cars/types';
import { t } from '@/shared/utils/t';
import { useAuth } from '@/shared/hooks/usePermissions';
import { getFirstAccessibleAdminPath } from '@/shared/config/adminNav';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { AvtolineLogo } from '@cars/ui/brand';

interface FormState {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  bootstrapSecret: string;
}

type FieldErrors = Partial<Record<keyof FormState | 'general', string>>;

const INITIAL: FormState = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: '',
  bootstrapSecret: '',
};

export function RegisterView() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { data: setup, isLoading: setupLoading } = useGetAdminSetupStatusQuery();
  const [register] = useAdminRegisterMutation();
  const [ensureCsrf] = useLazyEnsureCsrfQuery();

  const [form, setForm] = useState<FormState>(INITIAL);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      navigate(getFirstAccessibleAdminPath([], true), { replace: true });
    }
  }, [authLoading, isAuthenticated, navigate]);

  useEffect(() => {
    if (!setupLoading && setup && !setup.registrationAllowed) {
      navigate('/login', { replace: true });
    }
  }, [setup, setupLoading, navigate]);

  if (authLoading || setupLoading) {
    return <PageLoader text={t('admin.loading')} className="h-screen" variant="auth" />;
  }

  function setField(field: keyof FormState) {
    return (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((p) => ({ ...p, [field]: e.target.value }));
  }

  function validate(): boolean {
    const next: FieldErrors = {};

    if (!form.firstName.trim()) next.firstName = t('auth.error.required.first');
    if (!form.lastName.trim()) next.lastName = t('auth.error.required.last');
    if (!form.email.trim() || !form.email.includes('@')) next.email = t('auth.error.email');
    if (!form.phone.trim() || form.phone.replace(/\D/g, '').length < 9) {
      next.phone = t('auth.error.phone');
    }
    if (form.password.length < 8) next.password = t('auth.error.password.min');
    if (form.password !== form.confirmPassword) {
      next.confirmPassword = t('auth.error.password.match');
    }
    if (setup?.requiresBootstrapSecret && !form.bootstrapSecret.trim()) {
      next.bootstrapSecret = t('error.validation.required');
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;

    setErrors({});
    setStatus(AsyncStatus.LOADING);
    try {
      await ensureCsrf().unwrap();
      const data = await register({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        ...(setup?.requiresBootstrapSecret
          ? { bootstrapSecret: form.bootstrapSecret.trim() }
          : {}),
      }).unwrap();

      dispatch(setCredentials(data));
      navigate(getFirstAccessibleAdminPath(data.permissions ?? ['*'], true), { replace: true });
    } catch (err) {
      setErrors({
        general: getApiErrorMessage(err, t('auth.error.register.generic'), t),
      });
    } finally {
      setStatus(AsyncStatus.IDLE);
    }
  }

  const isLoading = status === AsyncStatus.LOADING;

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="flex items-center justify-center">
            <AvtolineLogo size="lg" />
          </div>
          <h1 className="mt-3 text-xl font-bold text-gray-900">{t('admin.register.title')}</h1>
          <p className="mt-1 text-sm text-gray-500">{t('admin.register.description')}</p>
        </div>

        <Card>
          <CardBody>
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
              <Input
                label={t('auth.name.first')}
                value={form.firstName}
                onChange={setField('firstName')}
                error={errors.firstName}
                disabled={isLoading}
              />
              <Input
                label={t('auth.name.last')}
                value={form.lastName}
                onChange={setField('lastName')}
                error={errors.lastName}
                disabled={isLoading}
              />
              <Input
                label={t('auth.email')}
                type="text"
                inputMode="email"
                autoComplete="email"
                value={form.email}
                onChange={setField('email')}
                error={errors.email}
                disabled={isLoading}
              />
              <Input
                label={t('auth.phone')}
                type="tel"
                value={form.phone}
                onChange={setField('phone')}
                error={errors.phone}
                disabled={isLoading}
              />
              <Input
                label={t('auth.password')}
                type="password"
                autoComplete="new-password"
                value={form.password}
                onChange={setField('password')}
                error={errors.password}
                disabled={isLoading}
              />
              <Input
                label={t('auth.confirm.password')}
                type="password"
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={setField('confirmPassword')}
                error={errors.confirmPassword}
                disabled={isLoading}
              />
              {setup?.requiresBootstrapSecret ? (
                <Input
                  label={t('admin.register.bootstrapSecret')}
                  type="password"
                  autoComplete="off"
                  value={form.bootstrapSecret}
                  onChange={setField('bootstrapSecret')}
                  error={errors.bootstrapSecret}
                  hint={t('admin.register.bootstrapSecretHint')}
                  disabled={isLoading}
                />
              ) : null}

              {errors.general && <Alert variant="error">{errors.general}</Alert>}

              <Button type="submit" isLoading={isLoading} className="w-full">
                {t('admin.register.submit')}
              </Button>

              <p className="text-center text-sm text-gray-500">
                {t('admin.register.hasAccount')}{' '}
                <Link to="/login" className="font-medium text-primary-600 hover:text-primary-700">
                  {t('action.login')}
                </Link>
              </p>
            </form>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
