'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button, Input, Alert, Card, CardBody } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { AsyncStatus } from '@cars/types';
import { authApi } from '../services/authApi';

export function ForgotPasswordView() {
  const { t } = useI18n();
  const [email, setEmail]   = useState('');
  const [status, setStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [error, setError]   = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.includes('@')) { setError(t('auth.error.email')); return; }
    setStatus(AsyncStatus.LOADING);
    setError('');
    try {
      await authApi.forgotPassword({ email: email.trim() });
      setStatus(AsyncStatus.SUCCESS);
    } catch {
      setError(t('auth.error.generic'));
      setStatus(AsyncStatus.ERROR);
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-64px)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <Link href="/" className="inline-flex items-center gap-2 text-2xl font-bold text-gray-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-600 text-white text-sm font-bold">C</span>
            Cars.az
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
                <Link href="/login" className="block text-sm font-medium text-primary-600 hover:underline">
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
                <Link href="/login" className="text-center text-sm text-gray-500 hover:text-gray-700">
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
