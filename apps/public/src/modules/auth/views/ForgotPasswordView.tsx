'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button, Input, Alert, Card, CardBody } from '@/design-system';
import { getApiErrorMessage, isBackendUnavailableError } from '@cars/shared/errors';
import { useI18n } from '@/shared/contexts/I18nContext';
import { AsyncStatus } from '@cars/types';
import { unwrap } from '@cars/api-client';
import { authApi } from '../services/authApi';

function DevResetLink({ url }: { url: string }) {
  const { t } = useI18n();
  return (
    <div className="rounded-lg bg-amber-50 px-3 py-3 text-left text-xs text-amber-900">
      <p className="mb-2 font-medium">{t('auth.dev.resetHint')}</p>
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
  const { t } = useI18n();
  const [email, setEmail]   = useState('');
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);
  const [status, setStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [error, setError]   = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.includes('@')) { setError(t('auth.error.email')); return; }
    setStatus(AsyncStatus.LOADING);
    setError('');
    setDevResetUrl(null);
    try {
      const data = await unwrap(authApi.forgotPassword({ email: email.trim() }));
      setDevResetUrl(data.devResetUrl ?? null);
      setStatus(AsyncStatus.SUCCESS);
    } catch (err: unknown) {
      setError(
        isBackendUnavailableError(err)
          ? t('error.service.backend_unavailable')
          : getApiErrorMessage(err, t('auth.error.generic'), t),
      );
      setStatus(AsyncStatus.ERROR);
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-64px)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <Link href="/" className="inline-flex items-center gap-2 text-2xl font-bold text-gray-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-600 text-white text-sm font-bold">C</span>
            Avtoline
          </Link>
          <p className="mt-2 text-sm text-gray-500">{t('auth.forgot.password')}</p>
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
                  typeof window !== 'undefined' && window.location.hostname === 'localhost' && (
                    <p className="rounded-lg bg-amber-50 px-3 py-2 text-left text-xs text-amber-900">
                      Dev mode: no email sent. If this email is not registered or rate-limited, no link
                      is shown. Also check the backend log for{' '}
                      <code className="font-mono">[DEV] Password reset link</code>.
                    </p>
                  )
                )}
                <Link href="/login?tab=dealer" className="block text-sm font-medium text-primary-600 hover:underline">
                  {t('auth.forgot.backToLogin', { action: t('action.login') })}
                </Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <p className="text-sm text-gray-500">{t('auth.forgot.desc')}</p>
                <Input
                  label={t('auth.email')}
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="diler@example.com"
                  autoComplete="email"
                  required
                  disabled={status === AsyncStatus.LOADING}
                />
                {error && <Alert variant="error">{error}</Alert>}
                <Button type="submit" isLoading={status === AsyncStatus.LOADING} className="w-full">
                  {t('auth.forgot.submit')}
                </Button>
                <Link href="/login?tab=dealer" className="text-center text-sm text-gray-500 hover:text-gray-700">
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
