'use client';

import { useEffect, useRef, useState } from 'react';
import { Modal } from '@cars/ui/overlays';
import { Alert, Button, Input } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';
import { authApi } from '@/modules/auth/services/authApi';
import { OtpInput } from '@/modules/auth/components/OtpInput';
import { getApiErrorMessage } from '@cars/shared/errors';
import { formatAzPhoneDisplay, normalizeAzPhone, parseAzPhoneInput } from '@/shared/utils/azPhone';
import type { AuthResponse } from '@cars/types';

interface Props {
  open: boolean;
  onClose: () => void;
  /**
   * Runs once OTP is verified: the parent logs the fresh session in and posts the
   * application. Returns `{ ok }` so this modal can show success, or `{ ok: false, error }`
   * so the real cause stays visible in the same modal.
   */
  onVerified: (response: AuthResponse) => Promise<{ ok: boolean; error?: string }>;
}

type Step = 'phone' | 'code' | 'done';

/**
 * One modal, three steps: mobile number → SMS code → done. It never spawns a second
 * modal — the phone input is swapped for the code input in place, then for a success
 * message with a single close button.
 */
export function BusinessApplicationOtpModal({ open, onClose, onVerified }: Props) {
  const { t } = useI18n();

  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [devCode, setDevCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [countdown, setCountdown] = useState(0);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!open) {
      setStep('phone');
      setPhone('');
      setOtp('');
      setDevCode('');
      setError('');
      setLoading(false);
      setCountdown(0);
      if (countdownRef.current) clearInterval(countdownRef.current);
    }
  }, [open]);

  useEffect(() => () => {
    if (countdownRef.current) clearInterval(countdownRef.current);
  }, []);

  function startCountdown(seconds: number) {
    setCountdown(seconds);
    if (countdownRef.current) clearInterval(countdownRef.current);
    countdownRef.current = setInterval(() => {
      setCountdown((c) => {
        if (c <= 1) {
          if (countdownRef.current) clearInterval(countdownRef.current);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
  }

  async function sendCode() {
    const normalized = normalizeAzPhone(phone);
    if (!normalized) {
      setError(t('auth.error.phone'));
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await authApi.sendOtp({ phone: normalized });
      setPhone(normalized);
      setDevCode(res.data.code ?? '');
      if (res.data.code) setOtp(res.data.code);
      setStep('code');
      startCountdown(60);
    } catch (err: unknown) {
      // getApiErrorMessage never surfaces raw exception text — keep the real cause in the log.
      console.error('BusinessApplicationOtpModal: sendOtp failed', err);
      setError(getApiErrorMessage(err, t('auth.error.otp.send'), t));
    } finally {
      setLoading(false);
    }
  }

  async function confirmCode() {
    if (otp.length < 6) {
      setError(t('auth.error.otp.length'));
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await authApi.verifyOtp({ phone, code: otp });
      const result = await onVerified(res.data);
      if (result.ok) {
        setStep('done');
      } else {
        // The application POST itself failed — keep the code step so the real reason shows.
        setError(result.error || t('common.error'));
        setOtp('');
      }
    } catch (err: unknown) {
      console.error('BusinessApplicationOtpModal: verifyOtp failed', err);
      setError(getApiErrorMessage(err, t('auth.error.otp.invalid'), t));
      setOtp('');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={loading ? () => {} : onClose}
      title={t('business.otp.title')}
    >
      {step === 'phone' && (
        <div className="space-y-4">
          <p className="text-sm text-gray-600">{t('business.otp.phoneStep')}</p>
          <Input
            label={t('auth.phone')}
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            autoFocus
            placeholder={t('auth.phone.placeholder')}
            value={formatAzPhoneDisplay(phone)}
            onChange={(e) => { setPhone(parseAzPhoneInput(e.target.value)); setError(''); }}
            onKeyDown={(e) => { if (e.key === 'Enter') void sendCode(); }}
            error={error || undefined}
          />
          <Button onClick={() => void sendCode()} isLoading={loading} className="w-full">
            {t('auth.otp.send')}
          </Button>
        </div>
      )}

      {step === 'code' && (
        <div className="space-y-4">
          <Alert variant="info">{t('business.otp.sent')}</Alert>
          <p className="text-sm text-gray-600">
            {t('business.otp.codeStep', { phone: formatAzPhoneDisplay(phone) })}
          </p>
          {devCode && (
            <Alert variant="info">{t('auth.otp.devCode', { code: devCode })}</Alert>
          )}
          <div className="flex justify-center">
            <OtpInput value={otp} onChange={(v) => { setOtp(v); setError(''); }} disabled={loading} error={!!error} />
          </div>
          {error && <Alert variant="error">{error}</Alert>}
          <Button onClick={() => void confirmCode()} isLoading={loading} disabled={otp.length < 6 || loading} className="w-full">
            {t('auth.otp.confirm')}
          </Button>
          <div className="text-center text-sm text-gray-500">
            {countdown > 0 ? (
              <span>{t('auth.otp.resend.wait', { seconds: String(countdown) })}</span>
            ) : (
              <Button variant="link" size="sm" onClick={() => { setOtp(''); void sendCode(); }}>
                {t('auth.otp.resend')}
              </Button>
            )}
          </div>
        </div>
      )}

      {step === 'done' && (
        <div className="space-y-5">
          <Alert variant="success">{t('business.otp.success')}</Alert>
          <Button onClick={onClose} className="w-full">{t('business.otp.close')}</Button>
        </div>
      )}
    </Modal>
  );
}
