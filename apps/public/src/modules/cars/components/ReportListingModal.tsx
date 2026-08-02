'use client';

import { useState } from 'react';
import { Button, Alert, Textarea } from '@/design-system';
import { Modal } from '@cars/ui/overlays';
import { getApiErrorMessage } from '@cars/shared/errors';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { apiClient } from '@/shared/libs/api';
import { AsyncStatus, type AuthResponse } from '@cars/types';
import { OtpAuthFlow } from '@/modules/auth/components/OtpAuthFlow';

const MESSAGE_MAX_LENGTH = 500;

interface Props {
  open: boolean;
  onClose: () => void;
  carId: number;
}

type Step = 'write' | 'auth' | 'done';

export function ReportListingModal({ open, onClose, carId }: Props) {
  const { t } = useI18n();
  const { isAuthenticated, login } = useAuth();
  const [step, setStep] = useState<Step>('write');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [error, setError] = useState('');

  function reset() {
    setStep('write');
    setMessage('');
    setStatus(AsyncStatus.IDLE);
    setError('');
  }

  function handleClose() {
    if (status === AsyncStatus.LOADING) return;
    onClose();
    reset();
  }

  async function submit() {
    setStatus(AsyncStatus.LOADING);
    setError('');
    try {
      await apiClient.post(`/cars/${carId}/reports`, { message: message.trim() });
      setStatus(AsyncStatus.SUCCESS);
      setStep('done');
    } catch (err: unknown) {
      setStatus(AsyncStatus.ERROR);
      setError(getApiErrorMessage(err, t('common.error'), t));
      setStep('write');
    }
  }

  function handleSubmit() {
    if (!message.trim()) {
      setError(t('listing.report.messageRequired'));
      return;
    }
    setError('');
    if (isAuthenticated) {
      void submit();
    } else {
      setStep('auth');
    }
  }

  async function handleVerified(response: AuthResponse) {
    login(response);
    await submit();
  }

  const title =
    step === 'auth'
      ? t('auth.quickLogin.title')
      : step === 'done'
        ? t('listing.report.successTitle')
        : t('listing.report.action');

  return (
    <Modal open={open} onClose={handleClose} title={title}>
      {step === 'write' && (
        <div className="flex flex-col gap-3">
          <Textarea
            aria-label={t('listing.report.action')}
            placeholder={t('listing.report.placeholder')}
            value={message}
            onChange={(e) => setMessage(e.target.value.slice(0, MESSAGE_MAX_LENGTH))}
            rows={4}
            autoFocus
            className="resize-none"
          />
          <p className="text-right text-xs text-gray-400">
            {message.length}/{MESSAGE_MAX_LENGTH}
          </p>
          {error && <Alert variant="error">{error}</Alert>}
          <Button
            onClick={handleSubmit}
            isLoading={status === AsyncStatus.LOADING}
            disabled={!message.trim()}
            className="w-full"
          >
            {t('listing.report.submit')}
          </Button>
        </div>
      )}

      {step === 'auth' && (
        <>
          <p className="mb-5 text-sm text-gray-600">{t('auth.quickLogin.hint')}</p>
          <OtpAuthFlow onSuccess={handleVerified} disabled={status === AsyncStatus.LOADING} />
        </>
      )}

      {step === 'done' && (
        <div className="flex flex-col items-center gap-3 py-2 text-center">
          <p className="text-sm text-gray-600">{t('listing.report.successHint')}</p>
          <Button onClick={handleClose} className="w-full">
            {t('common.close')}
          </Button>
        </div>
      )}
    </Modal>
  );
}
