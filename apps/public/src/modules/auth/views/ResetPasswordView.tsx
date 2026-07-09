'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, Input, Alert, Card, CardBody } from '@/design-system';
import { EyeIcon, EyeOffIcon } from '@cars/ui/icons';
import { getApiErrorMessage } from '@cars/shared/errors';
import { useI18n } from '@/shared/contexts/I18nContext';
import { AsyncStatus } from '@cars/types';
import { authApi } from '../services/authApi';

interface Props {
  token: string | null;
}

export function ResetPasswordView({ token }: Props) {
  const { t } = useI18n();
  const router = useRouter();

  const [password, setPassword]         = useState('');
  const [confirmPassword, setConfirm]   = useState('');
  const [showPw, setShowPw]             = useState(false);
  const [tokenValid, setTokenValid]     = useState<boolean | null>(null);
  const [emailHint, setEmailHint]       = useState<string | null>(null);
  const [status, setStatus]             = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [error, setError]               = useState('');

  useEffect(() => {
    if (!token) {
      setTokenValid(false);
      return;
    }
    authApi.validateResetToken(token)
      .then((res) => {
        setTokenValid(res.valid);
        setEmailHint(res.emailHint ?? null);
      })
      .catch(() => setTokenValid(false));
  }, [token]);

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
      await authApi.resetPassword({ token, newPassword: password });
      setStatus(AsyncStatus.SUCCESS);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, t('auth.error.reset.generic'), t));
      setStatus(AsyncStatus.ERROR);
    }
  }

  if (tokenValid === null) {
    return (
      <div className="flex min-h-[calc(100vh-64px)] items-center justify-center px-4 py-12">
        <p className="text-sm text-gray-500">{t('common.loading')}</p>
      </div>
    );
  }

  if (!tokenValid) {
    return (
      <div className="flex min-h-[calc(100vh-64px)] items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">
          <Card>
            <CardBody className="space-y-4 text-center">
              <p className="font-semibold text-gray-900">{t('auth.reset.invalid.title')}</p>
              <p className="text-sm text-gray-500">{t('auth.reset.invalid.desc')}</p>
              <Link href="/forgot-password" className="block text-sm font-medium text-primary-600 hover:underline">
                {t('auth.forgot.password')}
              </Link>
            </CardBody>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-[calc(100vh-64px)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <Link href="/" className="inline-flex items-center gap-2 text-2xl font-bold text-gray-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-600 text-white text-sm font-bold">C</span>
            Cars.az
          </Link>
          <p className="mt-2 text-sm text-gray-500">{t('auth.reset.password')}</p>
          {emailHint && (
            <p className="mt-1 text-xs text-gray-400">{emailHint}</p>
          )}
        </div>

        <Card>
          <CardBody>
            {status === AsyncStatus.SUCCESS ? (
              <div className="space-y-4 text-center">
                <div className="text-4xl" aria-hidden="true">✓</div>
                <p className="font-semibold text-gray-900">{t('auth.reset.success.title')}</p>
                <p className="text-sm text-gray-500">{t('auth.reset.success.desc')}</p>
                <Button className="w-full" onClick={() => router.push('/login')}>
                  {t('action.login')}
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <p className="text-sm text-gray-500">{t('auth.reset.desc')}</p>
                <Input
                  label={t('auth.reset.newPassword')}
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                  minLength={8}
                  disabled={status === AsyncStatus.LOADING}
                  rightIcon={
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      tabIndex={-1}
                      onClick={() => setShowPw((v) => !v)}
                      className="h-7 w-7 text-gray-400 hover:text-gray-600"
                    >
                      {showPw ? <EyeOffIcon size={16} /> : <EyeIcon size={16} />}
                    </Button>
                  }
                />
                <Input
                  label={t('auth.reset.confirmPassword')}
                  type={showPw ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirm(e.target.value)}
                  autoComplete="new-password"
                  required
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
