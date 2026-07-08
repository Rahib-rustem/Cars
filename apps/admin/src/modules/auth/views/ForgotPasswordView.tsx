import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForgotPasswordMutation } from '@/services/endpoints/auth/authApi';
import { Button, Input, Card, CardBody, Alert } from '@cars/ui/components';
import { AsyncStatus } from '@cars/types';
import { t } from '@/shared/utils/t';
import { getApiErrorMessage, isBackendUnavailableError } from '@/shared/utils/apiError';

function DevResetLink({ url }: { url: string }) {
  return (
    <div className="rounded-lg bg-amber-50 px-3 py-3 text-left text-xs text-amber-900">
      <p className="mb-2 font-medium">Dev rejimi — e-poçt göndərilmir. Linki birbaşa istifadə edin:</p>
      <a
        href={url}
        className="break-all font-mono text-primary-700 underline hover:text-primary-800"
      >
        {url}
      </a>
    </div>
  );
}

export function ForgotPasswordView() {
  const [forgotPassword] = useForgotPasswordMutation();
  const [email, setEmail] = useState('');
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.includes('@')) {
      setError(t('auth.error.email'));
      return;
    }
    setStatus(AsyncStatus.LOADING);
    setError('');
    setDevResetUrl(null);
    try {
      const data = await forgotPassword({ email: email.trim() }).unwrap();
      setDevResetUrl(data.devResetUrl ?? null);
      setStatus(AsyncStatus.SUCCESS);
    } catch (err) {
      setError(
        isBackendUnavailableError(err)
          ? 'Backend hazır deyil. Terminalda backend-in işlədiyini yoxlayın və bir neçə saniyə sonra yenidən cəhd edin.'
          : getApiErrorMessage(err, t('auth.error.generic'), t),
      );
      setStatus(AsyncStatus.ERROR);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="flex items-center justify-center gap-1">
            <span className="text-3xl font-bold text-primary-600">Cars</span>
            <span className="text-3xl font-bold text-gray-900">.az</span>
          </div>
          <p className="mt-1 text-sm text-gray-500">{t('auth.forgot.password')}</p>
        </div>

        <Card>
          <CardBody>
            {status === AsyncStatus.SUCCESS ? (
              <div className="space-y-4 text-center">
                <div className="text-4xl" aria-hidden="true">📧</div>
                <p className="font-semibold text-gray-900">{t('auth.forgot.success.title')}</p>
                <p className="text-sm text-gray-500">
                  {t('auth.forgot.success.desc', { email })}
                </p>
                {devResetUrl ? (
                  <DevResetLink url={devResetUrl} />
                ) : (
                  import.meta.env.DEV && (
                    <p className="rounded-lg bg-amber-50 px-3 py-2 text-left text-xs text-amber-900">
                      Dev rejimi: e-poçt göndərilmir. Bu e-poçt qeydiyyatda yoxdursa və ya sorğu limiti
                      dolubsa, link göstərilmir. Backend terminalında da{' '}
                      <code className="font-mono">[DEV] Password reset link</code> sətirinə baxın.
                    </p>
                  )
                )}
                <Link to="/login" className="block text-sm font-medium text-primary-600 hover:text-primary-700">
                  {t('auth.forgot.backToLogin', { action: t('action.login') })}
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
                <p className="text-sm text-gray-500">{t('auth.forgot.desc')}</p>
                <Input
                  label={t('auth.email')}
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  disabled={status === AsyncStatus.LOADING}
                />
                {error && <Alert variant="error">{error}</Alert>}
                <Button type="submit" isLoading={status === AsyncStatus.LOADING} className="w-full">
                  {t('auth.forgot.submit')}
                </Button>
                <Link to="/login" className="text-center text-sm text-gray-500 hover:text-gray-700">
                  {t('auth.forgot.backToLogin', { action: t('action.login') })}
                </Link>
              </form>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
