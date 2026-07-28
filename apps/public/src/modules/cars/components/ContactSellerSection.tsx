'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Button, ChatPanelSkeleton } from '@/design-system';
import { MailIcon, PhoneIcon } from '@cars/ui/icons';
import { getApiErrorMessage } from '@cars/shared/errors';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { apiClient } from '@/shared/libs/api';
import { AsyncStatus, type AuthResponse, type Inquiry } from '@cars/types';
import { InquiryChatPanel } from '@/shared/components/InquiryChatPanel';
import { InquiryOtpModal } from './InquiryOtpModal';

interface Props {
  listingId: number;
  sellerName?: string;
  /** When false, counterpart role label is omitted (avoids “Satıcı / Fərdi satıcı”). */
  showSellerRole?: boolean;
  sellerPhone?: string | null;
  dealerSlug?: string | null;
  dealerVerified?: boolean | null;
  dealerId?: number | null;
  ownerId?: number | null;
}

function obfuscatePhone(phone: string): string {
  if (phone.length <= 6) return '••••••';
  return `${phone.slice(0, 4)}${'•'.repeat(Math.max(phone.length - 7, 3))}${phone.slice(-3)}`;
}

export function ContactSellerSection({
  listingId,
  sellerName,
  showSellerRole = true,
  sellerPhone,
  dealerSlug,
  dealerVerified,
  dealerId,
  ownerId,
}: Props) {
  const { t } = useI18n();
  const { user, isAuthenticated, login } = useAuth();
  const [draft, setDraft] = useState('');
  const [status, setStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [error, setError] = useState('');
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [pendingMessage, setPendingMessage] = useState('');
  const [thread, setThread] = useState<Inquiry | null>(null);
  const [loadingThread, setLoadingThread] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  const [phoneRevealed, setPhoneRevealed] = useState(false);
  const openedRef = useRef(false);

  const isOwnListing =
    Boolean(user) &&
    ((dealerId != null && user?.dealerId != null && user.dealerId === dealerId) ||
      (ownerId != null && user?.id === ownerId));

  const loadThread = useCallback(async (silent = false) => {
    if (!isAuthenticated || isOwnListing) {
      setThread(null);
      return;
    }
    if (!silent) setLoadingThread(true);
    try {
      const res = await apiClient.get<Inquiry>(`/cars/${listingId}/inquiries/mine`, {
        validateStatus: (s) => s === 200 || s === 204,
      });
      setThread(res.status === 204 || !res.data ? null : res.data);
    } catch {
      if (!silent) setThread(null);
    } finally {
      if (!silent) setLoadingThread(false);
    }
  }, [isAuthenticated, isOwnListing, listingId]);

  useEffect(() => {
    void loadThread(false);
    if (!isAuthenticated || isOwnListing) return;
    const poll = window.setInterval(() => {
      void loadThread(true);
    }, 12_000);
    const onFocus = () => {
      void loadThread(true);
    };
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(poll);
      window.removeEventListener('focus', onFocus);
    };
  }, [loadThread, isAuthenticated, isOwnListing]);

  const messages = thread?.messages ?? [];
  const name = sellerName?.trim() || t('car.seller.private');
  const roleLabel = showSellerRole ? t('car.seller') : '';

  useEffect(() => {
    if (messages.length > 0 && !openedRef.current) {
      openedRef.current = true;
      setComposerOpen(true);
    }
  }, [messages.length]);

  async function sendMessage(text: string) {
    setStatus(AsyncStatus.LOADING);
    setError('');
    try {
      let res;
      if (thread?.id) {
        res = await apiClient.post<Inquiry>(`/inquiries/${thread.id}/messages`, {
          message: text.trim(),
        });
      } else {
        res = await apiClient.post<Inquiry>(`/cars/${listingId}/inquiries`, {
          message: text.trim(),
        });
      }
      setDraft('');
      setPendingMessage('');
      setThread(res.data);
      setStatus(AsyncStatus.SUCCESS);
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, t('common.error'), t));
      setStatus(AsyncStatus.ERROR);
      void loadThread();
    }
  }

  function handleSend() {
    const text = draft.trim();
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
    await sendMessage(pendingMessage || draft);
  }

  if (isOwnListing) {
    return null;
  }

  if (loadingThread && isAuthenticated) {
    return <ChatPanelSkeleton className="rounded-2xl" />;
  }

  if (!composerOpen) {
    return (
      <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-card">
        {roleLabel ? <p className="text-xs text-gray-500">{roleLabel}</p> : null}
        <p className={roleLabel ? 'mt-0.5 text-base font-semibold text-gray-900' : 'text-base font-semibold text-gray-900'}>
          {name}
        </p>
        {sellerPhone ? (
          <div className="mt-4 rounded-xl border border-gray-100 bg-gray-50 px-3 py-3">
            <div className="flex min-w-0 items-center gap-2 text-sm text-gray-800">
              <PhoneIcon size={16} className="shrink-0 text-primary-600" />
              <span className="font-medium tabular-nums">
                {phoneRevealed ? sellerPhone : obfuscatePhone(sellerPhone)}
              </span>
            </div>
          </div>
        ) : null}
        <div className={sellerPhone ? 'mt-4 grid grid-cols-2 gap-2' : 'mt-4'}>
          {sellerPhone ? (
            phoneRevealed ? (
              <Button size="md" variant="secondary" className="whitespace-nowrap" asChild>
                <a href={`tel:${sellerPhone}`}>{t('car.contact.call')}</a>
              </Button>
            ) : (
              <Button
                size="md"
                variant="secondary"
                className="whitespace-nowrap px-3"
                onClick={() => setPhoneRevealed(true)}
              >
                {t('car.contact.showPhone')}
              </Button>
            )
          ) : (
            null
          )}
          <Button
            type="button"
            size="md"
            className={sellerPhone ? 'whitespace-nowrap px-3' : 'w-full whitespace-nowrap'}
            onClick={() => setComposerOpen(true)}
          >
            <MailIcon size={16} className="mr-2" />
            {t('inquiry.message')}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <>
      <InquiryChatPanel
        viewer="BUYER"
        counterpartName={name}
        counterpartRole={roleLabel}
        messages={messages}
        draft={draft}
        onDraftChange={setDraft}
        onSend={handleSend}
        sending={status === AsyncStatus.LOADING}
        error={error || undefined}
        phone={sellerPhone}
        dealerSlug={dealerSlug}
        dealerVerified={dealerVerified}
        emptyHint={t('inquiry.startHint')}
        variant="card"
        autoFocusComposer
      />

      <InquiryOtpModal
        open={showOtpModal}
        onClose={() => setShowOtpModal(false)}
        onVerified={handleOtpVerified}
        sending={status === AsyncStatus.LOADING}
      />
    </>
  );
}
