'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Alert } from '@cars/ui/components';
import { PhoneInput } from '@/design-system';
import { useAuth } from '@/shared/contexts/AuthContext';
import { useI18n } from '@/shared/contexts/I18nContext';
import { authApi } from '../services/authApi';
import { OtpInput } from './OtpInput';
import { OtpStep } from '@cars/types';

export function BuyerLoginForm() {
  const router    = useRouter();
  const { login } = useAuth();
  const { t }     = useI18n();

  const [step, setStep]       = useState<OtpStep>(OtpStep.PHONE);
  const [phone, setPhone]     = useState('');
  const [otp, setOtp]         = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState('');
  const [countdown, setCountdown] = useState(0);

  async function handleSendOtp() {
    if (phone.length < 12) { setError(t('auth.error.phone')); return; }
    setError('');
    setLoading(true);
    try {
      await authApi.sendOtp({ phone });
      setStep(OtpStep.OTP);
      startCountdown(60);
    } catch {
      setError(t('auth.error.otp.send'));
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp() {
    if (otp.length < 6) { setError(t('auth.error.otp.length')); return; }
    setError('');
    setLoading(true);
    try {
      const res = await authApi.verifyOtp({ phone, code: otp });
      login(res.data);
      router.push('/');
    } catch {
      setError(t('auth.error.otp.invalid'));
      setOtp('');
    } finally {
      setLoading(false);
    }
  }

  function startCountdown(seconds: number) {
    setCountdown(seconds);
    const id = setInterval(() => {
      setCountdown((c) => { if (c <= 1) { clearInterval(id); return 0; } return c - 1; });
    }, 1000);
  }

  if (step === OtpStep.OTP) {
    return (
      <div className="flex flex-col gap-6">
        <div className="text-center">
          <p className="text-sm text-gray-500">
            {t('auth.otp.code.sent', { phone })}
          </p>
        </div>

        <div className="flex justify-center">
          <OtpInput value={otp} onChange={setOtp} error={!!error} disabled={loading} />
        </div>

        {error && <Alert variant="error">{error}</Alert>}

        <Button
          onClick={handleVerifyOtp}
          isLoading={loading}
          disabled={otp.length < 6 || loading}
          className="w-full"
        >
          {t('auth.otp.confirm')}
        </Button>

        <div className="text-center text-sm text-gray-500">
          {countdown > 0 ? (
            <span>{t('auth.otp.resend.wait', { seconds: String(countdown) })}</span>
          ) : (
            <Button variant="link" size="sm" onClick={() => { setOtp(''); handleSendOtp(); }}>
              {t('auth.otp.resend')}
            </Button>
          )}
        </div>

        <Button
          variant="link"
          size="sm"
          className="mx-auto text-gray-400 hover:text-gray-600"
          onClick={() => { setStep(OtpStep.PHONE); setOtp(''); setError(''); }}
        >
          {t('auth.otp.change.phone')}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <PhoneInput
        label={t('auth.phone')}
        value={phone}
        onChange={setPhone}
        error={error}
        disabled={loading}
        onKeyDown={(e) => e.key === 'Enter' && handleSendOtp()}
      />

      <Button onClick={handleSendOtp} isLoading={loading} disabled={loading} className="w-full">
        {t('auth.otp.send')}
      </Button>

      <p className="text-center text-xs text-gray-400">
        {t('auth.otp.auto.register')}
      </p>
    </div>
  );
}
