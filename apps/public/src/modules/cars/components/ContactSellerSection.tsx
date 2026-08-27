'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button, Skeleton, cn } from '@/design-system';
import { LocationIcon, MailIcon, PhoneIcon, UserIcon } from '@cars/ui/icons';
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
  location?: string | null;
  locationHref?: string | null;
  /** Renders without its own card wrapper — for composing inside a parent card (e.g. merged
   * with the price section). Only applies to the default collapsed view; once a chat opens it
   * always gets its own full card, since that view needs the extra room regardless. */
  embedded?: boolean;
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
  location,
  locationHref,
  embedded = false,
}: Props) {
  const { t } = useI18n();
  const { user, isAuthenticated, authHint, login } = useAuth();
  // True only for the brief window where a session is expected (cookie hint, from SSR or a
  // prior login) but the cached profile hasn't been restored into `user` yet — that restore
  // is synchronous (useLayoutEffect, before paint), so this resolves immediately once it
  // runs. Gating on the full network-validated isLoading instead would wait for the /auth/me
  // round-trip, which is slower — that's what caused the visible empty-then-filled gap here.
  const authPending = authHint && !user;
  const [draft, setDraft] = useState('');
  const [status, setStatus] = useState<AsyncStatus>(AsyncStatus.IDLE);
  const [error, setError] = useState('');
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [pendingMessage, setPendingMessage] = useState('');
  const [thread, setThread] = useState<Inquiry | null>(null);
  const [loadingThread, setLoadingThread] = useState(false);
  const [composerOpen, setComposerOpen] = useState(false);
  // The real number is never sent to the browser up front — `sellerPhone` is a masked string
  // (server-side, see CarResponse#maskContactPhones). Clicking "Göstər" fetches the real one
  // on demand from the rate-limited reveal endpoint; nothing is un-masked client-side anymore.
  const [revealedPhone, setRevealedPhone] = useState<string | null>(null);
  const [revealingPhone, setRevealingPhone] = useState(false);
  const [phoneError, setPhoneError] = useState('');
  const displayPhone = revealedPhone ?? sellerPhone;

  async function handleRevealPhone() {
    setRevealingPhone(true);
    setPhoneError('');
    try {
      const res = await apiClient.get<{ phone: string }>(`/cars/${listingId}/contact-phone`);
      setRevealedPhone(res.data.phone || sellerPhone || '');
    } catch (err: unknown) {
      setPhoneError(getApiErrorMessage(err, t('common.error'), t));
    } finally {
      setRevealingPhone(false);
    }
  }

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
  // Dealer listings already show the company's identity via SalonInfoCard right above this
  // section — repeating it here (person icon + the same company name again, since contactName
  // for a dealer is usually just the company/shop name, not a distinct human) read as two
  // different things both claiming to be "the seller". Skip the identity row for dealer
  // listings; phone/message actions still need it, so it's collapsed rather than removed.
  const showIdentityRow = dealerId == null;
  const hasUnreadReply = Boolean(thread && !thread.read);

  function openComposer() {
    setComposerOpen(true);
    if (thread?.id != null && !thread.read) {
      setThread((prev) => (prev ? { ...prev, read: true } : prev));
      apiClient.patch(`/inquiries/${thread.id}/read`).catch(() => null);
    }
  }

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

  // See authPending comment above — we don't yet know whether this viewer is the owner
  // (who should see nothing here), so a same-shaped skeleton avoids two competing flashes:
  // an empty gap that suddenly fills in for guests, or a fully-drawn card that then
  // vanishes for the owner. Either way it resolves within one hydration pass.
  if (authPending) {
    return (
      <div className={cn(embedded ? 'mt-4 border-t border-gray-100 pt-4' : 'rounded-2xl border border-gray-100 bg-white p-5 shadow-card')}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Skeleton className="h-9 w-9 shrink-0 rounded-full" />
            <div>
              <Skeleton className="h-4 w-24" />
              <Skeleton className="mt-1.5 h-3 w-16" />
            </div>
          </div>
          <Skeleton className="h-5 w-28" />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Skeleton className="h-10 rounded-lg" />
          <Skeleton className="h-10 rounded-lg" />
        </div>
      </div>
    );
  }

  if (isOwnListing) {
    return null;
  }

  if (!composerOpen) {
    // Shared by both the inline row (desktop/tablet, where the sticky sidebar keeps it in
    // view) and the fixed mobile bar below (narrow screens have no sticky sidebar, so the
    // call/message actions would otherwise scroll out of reach) — same handlers, same markup,
    // rendered twice so it never drifts between the two.
    const actionButtons = (
      <>
        {displayPhone ? (
          revealedPhone ? (
            <Button size="md" variant="secondary" className="relative whitespace-nowrap before:absolute before:-inset-0.5 before:content-['']" asChild>
              <a href={`tel:${revealedPhone}`}>{t('car.contact.call')}</a>
            </Button>
          ) : (
            <Button
              size="md"
              variant="secondary"
              className="relative whitespace-nowrap px-3 before:absolute before:-inset-0.5 before:content-['']"
              isLoading={revealingPhone}
              onClick={handleRevealPhone}
            >
              {t('car.contact.showPhone')}
            </Button>
          )
        ) : null}
        <Button
          type="button"
          size="md"
          className={cn(
            'relative before:absolute before:-inset-0.5 before:content-[\'\']',
            sellerPhone ? 'whitespace-nowrap px-3' : 'w-full whitespace-nowrap',
          )}
          onClick={openComposer}
        >
          <MailIcon size={16} className="mr-2" />
          {t('inquiry.message')}
          {hasUnreadReply && (
            <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-red-500" />
          )}
        </Button>
      </>
    );

    return (
      <div
        className={cn(
          embedded
            ? 'mt-4 border-t border-gray-100 pt-4'
            : 'rounded-2xl border border-gray-100 bg-white p-5 shadow-card',
        )}
      >
        <div className={cn('flex items-center gap-3', showIdentityRow ? 'justify-between' : 'justify-end')}>
          {showIdentityRow && (
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-500">
                <UserIcon size={18} />
              </span>
              <div className="min-w-0">
                {roleLabel ? <p className="text-xs text-gray-500">{roleLabel}</p> : null}
                <p className="truncate text-base font-semibold text-gray-900">{name}</p>
                {location ? (
                  <div className="mt-0.5 flex items-center gap-1 text-xs text-gray-500">
                    <LocationIcon size={12} className="shrink-0" />
                    {locationHref ? (
                      <Link href={locationHref} className="truncate hover:text-primary-600 hover:underline">
                        {location}
                      </Link>
                    ) : (
                      <span className="truncate">{location}</span>
                    )}
                  </div>
                ) : null}
              </div>
            </div>
          )}
          {displayPhone ? (
            <div className="flex shrink-0 items-center gap-1.5 text-sm text-gray-800">
              <PhoneIcon size={14} className="shrink-0 text-primary-600" />
              <span className="font-medium tabular-nums">{displayPhone}</span>
            </div>
          ) : null}
        </div>
        {phoneError && <p className="mt-2 text-xs text-red-600">{phoneError}</p>}
        {/* lg:+ only — below that, the sidebar isn't sticky (see CarDetailView's grid),
            so the actions live in the fixed mobile bar instead. */}
        <div className={cn('mt-4 hidden lg:grid', displayPhone ? 'grid-cols-2 gap-2' : '')}>
          {actionButtons}
        </div>

        {/* Fixed mobile action bar: the sticky sidebar (lg:sticky) keeps these actions in view
            on desktop/tablet, but a single-column mobile layout has nothing to stick — without
            this, call/message would scroll out of reach past the gallery and specs. */}
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur-sm lg:hidden">
          <div className={cn('mx-auto flex max-w-5xl gap-2', displayPhone ? 'grid grid-cols-2' : '')}>
            {actionButtons}
          </div>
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
        loading={loadingThread}
        phone={displayPhone}
        onRevealPhone={handleRevealPhone}
        revealingPhone={revealingPhone}
        phoneRevealed={Boolean(revealedPhone)}
        dealerSlug={dealerSlug}
        dealerVerified={dealerVerified}
        emptyHint={t('inquiry.startHint')}
        variant="card"
        autoFocusComposer
        onClose={() => setComposerOpen(false)}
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
