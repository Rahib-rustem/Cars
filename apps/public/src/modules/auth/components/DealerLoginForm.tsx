'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Input, Alert } from '@cars/ui/components';
import { EyeIcon, EyeOffIcon } from '@cars/ui/icons';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useLoginRedirect } from '@/shared/hooks/useLoginRedirect';
import { authApi } from '../services/authApi';
import { AsyncStatus } from '@cars/types';

export function DealerLoginForm() {
  const router    = useRouter();
  const { login } = useAuth();
  const { t }     = useI18n();
  const redirectTo = useLoginRedirect('/dashboard');

  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw]     = useState(false);
  const [status, setStatus]     = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [error, setError]       = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email || !password) { setError(t('auth.error.email')); return; }
    setError('');
    setStatus(AsyncStatus.LOADING);
    try {
      const res = await authApi.login({ email, password });
      login(res.data);
      setStatus(AsyncStatus.SUCCESS);
      router.push(redirectTo);
    } catch (err: unknown) {
      const httpStatus = (err as { response?: { status?: number } })?.response?.status;
      setError(
        httpStatus === 401
          ? t('auth.error.invalid.credentials')
          : t('auth.error.generic')
      );
      setStatus(AsyncStatus.ERROR);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <Input
        label={t('auth.email')}
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="diler@example.com"
        autoComplete="email"
        disabled={status === AsyncStatus.LOADING}
      />

      <Input
        label={t('auth.password')}
        type={showPw ? 'text' : 'password'}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="••••••••"
        autoComplete="current-password"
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

      {error && <Alert variant="error">{error}</Alert>}

      <Button type="submit" isLoading={status === AsyncStatus.LOADING} className="w-full">
        {t('action.login')}
      </Button>

      <div className="flex items-center justify-between text-sm">
        <a href="/forgot-password" className="text-primary-600 hover:underline">
          {t('auth.forgot.password')}
        </a>
        <a href="/register" className="font-medium text-primary-600 hover:underline">
          {t('auth.register')} →
        </a>
      </div>
    </form>
  );
}
