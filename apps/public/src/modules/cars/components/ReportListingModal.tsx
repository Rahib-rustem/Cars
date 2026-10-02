'use client';

import { useState } from 'react';
import { Button, Alert, Textarea, FloatingLabelSelect } from '@/design-system';
import { Modal } from '@cars/ui/overlays';
import { getApiErrorMessage } from '@cars/shared/errors';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { apiClient } from '@/shared/libs/api';
import { AsyncStatus, type AuthResponse } from '@cars/types';
import { OtpAuthFlow } from '@/modules/auth/components/OtpAuthFlow';

const MESSAGE_MAX_LENGTH = 500;

/** Mirrors backend ListingReportReason — keep in sync. */
const REASONS = [
  'SPAM',
  'MISLEADING_PRICE',
  'ALREADY_SOLD',
  'FRAUD',
  'INAPPROPRIATE_CONTENT',
  'DUPLICATE_LISTING',
  'WRONG_CATEGORY',
  'OTHER',
] as const;
type ReportReason = (typeof REASONS)[number];

interface Props {
  open: boolean;
  onClose: () => void;
  carId: number;
  /** Already-reported state resolved by the caller (ReportListingButton) — keeps this
   * modal from needing its own fetch just to re-derive what the trigger already knows. */
  onReported?: () => void;
}

type Step = 'write' | 'auth' | 'done';

export function ReportListingModal({ open, onClose, carId, onReported }: Props) {
  const { t } = useI18n();
  const { isAuthenticated, login } = useAuth();
  const [step, setStep] = useState<Step>('write');
  const [reason, setReason] = useState<ReportReason | ''>('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [error, setError] = useState('');

  const messageRequired = reason === 'OTHER';

  function reset() {
    setStep('write');
    setReason('');
    setMessage('');
    setStatus(AsyncStatus.IDLE);
    setError('');
  }

  function handleClose() {
    if (status === AsyncStatus.LOADING) return;
    onClose();
    reset();
  }

  async function submit(pickedReason: ReportReason) {
    setStatus(AsyncStatus.LOADING);
    setError('');
    try {
      await apiClient.post(`/cars/${carId}/reports`, {
        reason: pickedReason,
        ...(message.trim() ? { message: message.trim() } : {}),
      });
      setStatus(AsyncStatus.SUCCESS);
      setStep('done');
      onReported?.();
    } catch (err: unknown) {
      setStatus(AsyncStatus.ERROR);
      setError(getApiErrorMessage(err, t('common.error'), t));
      setStep('write');
    }
  }

  function handleSubmit() {
    if (!reason) {
      setError(t('listing.report.reasonRequired'));
      return;
    }
    if (messageRequired && !message.trim()) {
      setError(t('listing.report.messageRequired'));
      return;
    }
    setError('');
    if (isAuthenticated) {
      void submit(reason);
    } else {
      setStep('auth');
    }
  }

  async function handleVerified(response: AuthResponse) {
    login(response);
    if (reason) await submit(reason);
  }

  const title =
    step === 'auth'
      ? t('auth.quickLogin.title')
      : step === 'done'
        ? t('listing.report.successTitle')
        : t('listing.report.action');

  const canSubmit = !!reason && (!messageRequired || !!message.trim());

  return (
    <Modal open={open} onClose={handleClose} title={title}>
      {step === 'write' && (
        <div className="flex flex-col gap-3">
          <FloatingLabelSelect
            label={t('listing.report.reasonLabel')}
            required
            value={reason}
            onChange={(e) => setReason(e.target.value as ReportReason)}
            options={REASONS.map((r) => ({ value: r, label: t(`listing.report.reason.${r}`) }))}
          />
          <Textarea
            aria-label={t('listing.report.action')}
            placeholder={t(messageRequired ? 'listing.report.placeholder' : 'listing.report.placeholderOptional')}
            value={message}
            onChange={(e) => setMessage(e.target.value.slice(0, MESSAGE_MAX_LENGTH))}
            rows={4}
            className="resize-none"
          />
          <p className="text-right text-xs text-gray-400">
            {message.length}/{MESSAGE_MAX_LENGTH}
          </p>
          {error && <Alert variant="error">{error}</Alert>}
          <Button
            onClick={handleSubmit}
            isLoading={status === AsyncStatus.LOADING}
            disabled={!canSubmit}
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
