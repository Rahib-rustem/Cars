import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  useLazyValidateResetTokenQuery,
  useResetPasswordMutation,
} from '@/services/endpoints/auth/authApi';
import { Button, Input, Card, CardBody, Alert } from '@cars/ui/components';
import { AsyncStatus } from '@cars/types';
import { t } from '@/shared/utils/t';
import { getApiErrorMessage } from '@/shared/utils/apiError';

export function ResetPasswordView() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');

  const [validateResetToken, { isFetching }] = useLazyValidateResetTokenQuery();
  const [resetPassword] = useResetPasswordMutation();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [tokenValid, setTokenValid] = useState<boolean | null>(null);
  const [emailHint, setEmailHint] = useState<string | null>(null);
  const [status, setStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) {
      setTokenValid(false);
      return;
    }
    validateResetToken(token)
      .unwrap()
      .then((res) => {
        setTokenValid(res.valid);
        setEmailHint(res.emailHint ?? null);
      })
      .catch(() => setTokenValid(false));
  }, [token, validateResetToken]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;

    if (password.length < 8) {
      setError(t('auth.error.password.min'));
      return;
    }
    if (password !== confirmPassword) {
      setError(t('auth.error.password.match'));
      return;
    }

    setStatus(AsyncStatus.LOADING);
    setError('');
    try {
      await resetPassword({ token, newPassword: password }).unwrap();
      setStatus(AsyncStatus.SUCCESS);
    } catch (err) {
      setError(getApiErrorMessage(err, t('auth.error.reset.generic'), t));
      setStatus(AsyncStatus.ERROR);
    }
  }

  if (tokenValid === null || isFetching) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <p className="text-sm text-gray-500">{t('common.loading')}</p>
      </div>
    );
  }

  if (!tokenValid) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <div className="w-full max-w-sm">
          <Card>
            <CardBody className="space-y-4 text-center">
              <p className="font-semibold text-gray-900">{t('auth.reset.invalid.title')}</p>
              <p className="text-sm text-gray-500">{t('auth.reset.invalid.desc')}</p>
              <Link to="/forgot-password" className="block text-sm font-medium text-primary-600 hover:text-primary-700">
                {t('auth.forgot.password')}
              </Link>
            </CardBody>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="flex items-center justify-center gap-1">
            <span className="text-3xl font-bold text-primary-600">Cars</span>
            <span className="text-3xl font-bold text-gray-900">.az</span>
          </div>
          <p className="mt-1 text-sm text-gray-500">{t('auth.reset.password')}</p>
          {emailHint && <p className="mt-1 text-xs text-gray-400">{emailHint}</p>}
        </div>

        <Card>
          <CardBody>
            {status === AsyncStatus.SUCCESS ? (
              <div className="space-y-4 text-center">
                <div className="text-4xl" aria-hidden="true">✓</div>
                <p className="font-semibold text-gray-900">{t('auth.reset.success.title')}</p>
                <p className="text-sm text-gray-500">{t('auth.reset.success.desc')}</p>
                <Button className="w-full" onClick={() => navigate('/login', { replace: true })}>
                  {t('action.login')}
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
                <p className="text-sm text-gray-500">{t('auth.reset.desc')}</p>
                <Input
                  label={t('auth.reset.newPassword')}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  disabled={status === AsyncStatus.LOADING}
                />
                <Input
                  label={t('auth.reset.confirmPassword')}
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  minLength={8}
                  disabled={status === AsyncStatus.LOADING}
                />
                {error && <Alert variant="error">{error}</Alert>}
                <Button type="submit" isLoading={status === AsyncStatus.LOADING} className="w-full">
                  {t('auth.reset.submit')}
                </Button>
              </form>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
