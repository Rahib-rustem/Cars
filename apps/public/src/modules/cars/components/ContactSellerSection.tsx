'use client';

import { useState } from 'react';
import { Button, Textarea, Alert } from '@/design-system';
import { getApiErrorMessage } from '@cars/shared/errors';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { apiClient } from '@/shared/libs/api';
import { AsyncStatus, type AuthResponse } from '@cars/types';
import { InquiryOtpModal } from './InquiryOtpModal';

interface Props {
  listingId: number;
}

export function ContactSellerSection({ listingId }: Props) {
  const { t } = useI18n();
  const { isAuthenticated, login } = useAuth();
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [error, setError] = useState('');
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [pendingMessage, setPendingMessage] = useState('');

  async function sendMessage(text: string) {
    setStatus(AsyncStatus.LOADING);
    setError('');
    try {
      await apiClient.post(`/cars/${listingId}/inquiries`, { message: text.trim() });
      setMessage('');
      setPendingMessage('');
      setStatus(AsyncStatus.SUCCESS);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, t('common.error'), t));
      setStatus(AsyncStatus.ERROR);
    }
  }

  function handleSendClick() {
    const text = message.trim();
    if (!text) {
      setError(t('inquiry.messageRequired'));
      return;
    }
    setError('');
    if (isAuthenticated) {
      void sendMessage(text);
      return;
    }
    setPendingMessage(text);
    setShowOtpModal(true);
  }

  async function handleOtpVerified(response: AuthResponse) {
    login(response);
    setShowOtpModal(false);
    await sendMessage(pendingMessage || message);
  }

  if (status === AsyncStatus.SUCCESS) {
    return (
      <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-card">
        <Alert variant="success">
          <p className="font-medium">{t('inquiry.success.title')}</p>
        </Alert>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-card">
        <h2 className="mb-1 font-semibold text-gray-900">{t('inquiry.messageSeller')}</h2>
        <p className="mb-4 text-sm text-gray-500">{t('inquiry.messageHint')}</p>

        <div className="flex flex-col gap-4">
          <Textarea
            label={t('inquiry.message')}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            disabled={status === AsyncStatus.LOADING}
          />

          {error && <Alert variant="error">{error}</Alert>}

          <Button
            onClick={handleSendClick}
            isLoading={status === AsyncStatus.LOADING}
            disabled={status === AsyncStatus.LOADING}
          >
            {t('inquiry.send')}
          </Button>
        </div>
      </div>

      <InquiryOtpModal
        open={showOtpModal}
        onClose={() => setShowOtpModal(false)}
        onVerified={handleOtpVerified}
        sending={status === AsyncStatus.LOADING}
      />
    </>
  );
}
