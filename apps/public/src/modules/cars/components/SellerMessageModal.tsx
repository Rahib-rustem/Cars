'use client';

import { useEffect, useState } from 'react';
import { Modal } from '@cars/ui/overlays';
import { Button, Textarea } from '@/design-system';
import { getApiErrorMessage } from '@cars/shared/errors';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { OtpAuthFlow } from '@/modules/auth/components/OtpAuthFlow';
import { inquiriesApi } from '@/modules/account/services/inquiriesApi';
import type { AuthResponse } from '@cars/types';
import { SellerAvatar } from './SellerAvatar';

interface Props {
  open: boolean;
  onClose: () => void;
  carId: number;
  listingTitle: string;
  sellerName: string;
  /** Formatted, currency-included — just displayed, not parsed. */
  priceLabel?: string;
}

type Step = 'write' | 'auth' | 'sent';

/** The "message seller" compose panel reached from the mobile contact bar's Mesaj button
 * (direct) — visually distinct from the inbox's InquiryChatPanel (this is a single-shot
 * "start a conversation" moment, not a full thread view), but sends through the exact same
 * backend endpoint so the resulting thread shows up in both inboxes normally afterward. */
export function SellerMessageModal({ open, onClose, carId, listingTitle, sellerName, priceLabel }: Props) {
  const { t } = useI18n();
  const { isAuthenticated, login } = useAuth();
  const [step, setStep] = useState<Step>('write');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setStep('write');
    setError('');
    setSending(false);
    setMessage(t('car.contact.messageTemplate', { title: listingTitle }));
    // Only on open/listing change — re-templating on every keystroke would stomp edits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, listingTitle]);

  function handleClose() {
    if (sending) return;
    onClose();
  }

  async function send() {
    if (!message.trim()) return;
    setSending(true);
    setError('');
    try {
      await inquiriesApi.createInquiry(carId, message.trim());
      setStep('sent');
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, t('common.error'), t));
    } finally {
      setSending(false);
    }
  }

  function handleSubmit() {
    if (!message.trim()) return;
    if (isAuthenticated) {
      void send();
    } else {
      setStep('auth');
    }
  }

  async function handleVerified(response: AuthResponse) {
    login(response);
    await send();
  }

  const title = step === 'auth' ? t('auth.quickLogin.title') : sellerName;

  return (
    <Modal
      open={open}
      onClose={handleClose}
      ariaLabel={title}
      // Anchored to the bottom on mobile, matching the app's own
      // showModalBottomSheet — see SellerInfoSheet for the full rationale.
      overlayClassName="items-end p-0 sm:items-center sm:p-4"
      className="max-w-sm rounded-b-none rounded-t-2xl pb-[env(safe-area-inset-bottom)] sm:rounded-xl sm:pb-4"
    >
      {step === 'write' && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2.5">
            <SellerAvatar name={sellerName} size={40} />
            <p className="truncate text-base font-bold text-gray-900">{sellerName}</p>
          </div>

          <div className="rounded-xl bg-gray-50 px-3 py-2.5">
            <p className="text-xs text-gray-500">{t('car.contact.about')}</p>
            <p className="truncate text-sm font-semibold text-gray-900">
              {listingTitle}
              {priceLabel ? <span className="ml-1.5 font-bold text-primary-600">{priceLabel}</span> : null}
            </p>
          </div>

          <Textarea
            aria-label={t('inquiry.message')}
            value={message}
            onChange={(e) => setMessage(e.target.value.slice(0, 2000))}
            rows={4}
            autoFocus
            className="resize-none"
          />

          {error ? <p className="text-xs text-red-600">{error}</p> : null}

          <Button onClick={handleSubmit} isLoading={sending} disabled={!message.trim()} className="w-full">
            {t('car.contact.sendMessage')}
          </Button>
        </div>
      )}

      {step === 'auth' && (
        <>
          <p className="mb-5 text-sm text-gray-600">{t('auth.quickLogin.hint')}</p>
          <OtpAuthFlow onSuccess={handleVerified} disabled={sending} />
        </>
      )}

      {step === 'sent' && (
        <div className="flex flex-col items-center gap-3 py-2 text-center">
          <p className="text-base font-bold text-gray-900">{t('inquiry.success.title')}</p>
          <p className="text-sm text-gray-600">{t('inquiry.success.desc')}</p>
          <Button onClick={handleClose} className="w-full">
            {t('common.close')}
          </Button>
        </div>
      )}
    </Modal>
  );
}
