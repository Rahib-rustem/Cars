import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAppDispatch } from '@/store/hooks';
import { setCredentials } from '@/store/slices/authSlice';
import { Link } from 'react-router-dom';
import {
  useLoginMutation,
  useGetAdminSetupStatusQuery,
  useLazyEnsureCsrfQuery,
} from '@/services/endpoints/auth/authApi';
import { Button, Input, Card, CardBody, Alert } from '@cars/ui/components';
import { AsyncStatus } from '@cars/types';
import { t } from '@/shared/utils/t';
import { getFirstAccessibleAdminPath, canAccessAdminPath } from '@/shared/config/adminNav';
import { getApiErrorMessage } from '@/shared/utils/apiError';
import { AvtolineLogo } from '@cars/ui/brand';

interface FormState {
  email: string;
  password: string;
}

type FieldErrors = Partial<Record<keyof FormState | 'general', string>>;

export function LoginView() {
  const navigate   = useNavigate();
  const location   = useLocation();
  const dispatch   = useAppDispatch();
  const [login]    = useLoginMutation();
  const [ensureCsrf] = useLazyEnsureCsrfQuery();
  const { data: setup } = useGetAdminSetupStatusQuery();
  const [form, setForm]     = useState<FormState>({ email: '', password: '' });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);

  function validate(): boolean {
    const next: FieldErrors = {};
    if (!form.email.trim() || !form.email.includes('@')) next.email = t('auth.error.email');
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;

    setStatus(AsyncStatus.LOADING);
    setErrors({});
    try {
      await ensureCsrf().unwrap();
      const data = await login({
        email: form.email.trim(),
        password: form.password,
      }).unwrap();
      if (data.role !== 'ADMIN') {
        setErrors({ general: t('auth.error.invalid.credentials') });
        setStatus(AsyncStatus.ERROR);
        return;
      }
      dispatch(setCredentials(data));
      const from = (location.state as { from?: { pathname: string } })?.from?.pathname;
      const isSuper = (data.permissions ?? []).includes('*');
      const perms = data.permissions ?? [];
      const target =
        from && canAccessAdminPath(perms, from, isSuper)
          ? from
          : getFirstAccessibleAdminPath(perms, isSuper);
      navigate(target, { replace: true });
    } catch (err) {
      setErrors({
        general: getApiErrorMessage(err, t('auth.error.generic'), t),
      });
      setStatus(AsyncStatus.ERROR);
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
          <p className="mt-1 text-sm text-gray-500">{t('admin.login.subtitle')}</p>
        </div>
        <Card>
          <CardBody>
            <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
              <Input
                label={t('auth.email')}
                type="text"
                inputMode="email"
                autoComplete="email"
                value={form.email}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                error={errors.email}
                disabled={isLoading}
              />
              <Input
                label={t('auth.password')}
                type="password"
                autoComplete="current-password"
                value={form.password}
                onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                error={errors.password}
                disabled={isLoading}
              />
              <p className="-mt-1 text-right text-sm">
                <Link
                  to="/forgot-password"
                  className="font-medium text-primary-600 hover:text-primary-700"
                >
                  {t('auth.forgot.password')}
                </Link>
              </p>
              {errors.general && <Alert variant="error">{errors.general}</Alert>}
              <Button type="submit" isLoading={isLoading} className="w-full">
                {t('action.login')}
              </Button>

              {setup?.registrationAllowed && (
                <p className="text-center text-sm text-gray-500">
                  {t('admin.register.noAccount')}{' '}
                  <Link to="/register" className="font-medium text-primary-600 hover:text-primary-700">
                    {t('admin.register.submit')}
                  </Link>
                </p>
              )}
            </form>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
