'use client';

import { useState } from 'react';
import { Button, Alert, Input } from '@/design-system';
import { getApiErrorMessage, isNetworkOrTimeoutError } from '@cars/shared/errors';
import { useI18n } from '@/shared/contexts/I18nContext';
import {
  formatAzPhoneDisplay,
  normalizeAzPhone,
  parseAzPhoneInput,
} from '@/shared/utils/azPhone';
import { authApi } from '../services/authApi';
import { OtpInput } from './OtpInput';
import { OtpStep, type AuthResponse } from '@cars/types';
import { PUBLIC_TELEGRAM_ENABLED } from '@cars/shared/product';

// Same value as the backend's TELEGRAM_BOT_USERNAME — see .env.local. The bot accepts any
// /start + self contact-share with no token needed (TelegramWebhookController), so this can be
// a plain static link: no backend call required to build it. Hidden while Telegram is off.
const TELEGRAM_BOT_USERNAME = PUBLIC_TELEGRAM_ENABLED
  ? process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME
  : undefined;

interface Props {
  onSuccess: (response: AuthResponse) => void | Promise<void>;
  disabled?: boolean;
}

export function OtpAuthFlow({ onSuccess, disabled }: Props) {
  const { t } = useI18n();

  const [step, setStep] = useState<OtpStep>(OtpStep.PHONE);
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [devCode, setDevCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [countdown, setCountdown] = useState(0);

  async function handleSendOtp() {
    const normalized = normalizeAzPhone(phone);
    if (!normalized) {
      setError(t('auth.error.phone'));
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await authApi.sendOtp({ phone: normalized });
      if (res.data.code) {
        setDevCode(res.data.code);
        setOtp(res.data.code);
      } else {
        setDevCode('');
      }
      setPhone(normalized);
      setStep(OtpStep.OTP);
      startCountdown(60);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, t('auth.error.otp.send'), t));
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp() {
    if (otp.length < 6) {
      setError(t('auth.error.otp.length'));
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await authApi.verifyOtp({ phone, code: otp });
      await onSuccess(res.data);
    } catch (err: unknown) {
      if (isNetworkOrTimeoutError(err)) {
        // the code may well be right — say it's the connection and keep it for a retry (AUTH-WEB-040)
        setError(t('common.error.network'));
      } else {
        setError(getApiErrorMessage(err, t('auth.error.otp.invalid'), t));
        setOtp('');
      }
    } finally {
      setLoading(false);
    }
  }

  function startCountdown(seconds: number) {
    setCountdown(seconds);
    const id = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          clearInterval(id);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
  }

  if (step === OtpStep.OTP) {
    return (
      <div className="flex flex-col gap-5">
        <p className="text-center text-sm text-gray-500">
          {t('auth.otp.code.sent', { phone: formatAzPhoneDisplay(phone) })}
        </p>

        {devCode && (
          <Alert variant="info">
            {t('auth.otp.devCode', { code: devCode })}
          </Alert>
        )}

        <div className="flex justify-center">
          <OtpInput value={otp} onChange={setOtp} error={!!error} disabled={loading || disabled} />
        </div>

        {error && <Alert variant="error">{error}</Alert>}

        <Button
          onClick={handleVerifyOtp}
          isLoading={loading}
          disabled={otp.length < 6 || loading || disabled}
          className="w-full"
        >
          {t('auth.otp.confirm')}
        </Button>

        <div className="text-center text-sm text-gray-500">
          {countdown > 0 ? (
            <span>{t('auth.otp.resend.wait', { seconds: String(countdown) })}</span>
          ) : (
            <Button variant="link" size="sm" onClick={() => { setOtp(''); void handleSendOtp(); }}>
              {t('auth.otp.resend')}
            </Button>
          )}
        </div>

        {/* devCode means this is a dev/local backend (code already shown above) — the
         * Telegram fallback only matters where real delivery is uncertain. */}
        {!devCode && TELEGRAM_BOT_USERNAME && (
          <p className="text-center text-xs text-gray-400">
            {t('auth.otp.telegramFallback')}{' '}
            <a
              href={`https://t.me/${TELEGRAM_BOT_USERNAME}?start=otp`}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-primary-600 hover:underline"
            >
              {t('auth.otp.telegramFallback.link')}
            </a>
          </p>
        )}

        <Button
          variant="link"
          size="sm"
          className="mx-auto text-gray-400 hover:text-gray-600"
          onClick={() => { setStep(OtpStep.PHONE); setOtp(''); setDevCode(''); setError(''); }}
        >
          {t('auth.otp.change.phone')}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <Input
        label={t('auth.phone')}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        placeholder={t('auth.phone.placeholder')}
        hint={error || !t('auth.phone.hint') ? undefined : t('auth.phone.hint')}
        value={formatAzPhoneDisplay(phone)}
        onChange={(e) => {
          setPhone(parseAzPhoneInput(e.target.value));
          setError('');
        }}
        error={error || undefined}
        disabled={loading || disabled}
        onKeyDown={(e) => e.key === 'Enter' && void handleSendOtp()}
      />

      <Button onClick={handleSendOtp} isLoading={loading} disabled={loading || disabled} className="w-full">
        {t('auth.otp.send')}
      </Button>

      <p className="text-center text-xs text-gray-400">{t('auth.otp.auto.register')}</p>
    </div>
  );
}
