'use client';

import { useCallback, useEffect, useState } from 'react';
import { ChatPanelSkeleton } from '@/design-system';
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
  sellerPhone?: string | null;
  dealerSlug?: string | null;
  dealerVerified?: boolean | null;
  dealerId?: number | null;
  ownerId?: number | null;
}

export function ContactSellerSection({
  listingId,
  sellerName,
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
  const name = sellerName?.trim() || t('inquiry.role.seller');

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

  return (
    <>
      <InquiryChatPanel
        viewer="BUYER"
        counterpartName={name}
        counterpartRole={dealerSlug ? t('inquiry.role.salon') : t('car.seller')}
        messages={messages}
        draft={draft}
        onDraftChange={setDraft}
        onSend={handleSend}
        sending={status === AsyncStatus.LOADING}
        error={error || undefined}
        phone={sellerPhone}
        dealerSlug={dealerSlug}
        dealerVerified={dealerVerified}
        emptyHint={dealerSlug || dealerId != null ? t('inquiry.startHint.salon') : t('inquiry.startHint')}
        variant="card"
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
