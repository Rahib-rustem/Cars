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
  /** Official representative for this listing's make — verified seal only then. */
  isOfficial?: boolean | null;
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
  isOfficial,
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

  async function handleRevealPhone(): Promise<string | null> {
    if (revealedPhone) return revealedPhone;
    setRevealingPhone(true);
    setPhoneError('');
    try {
      const res = await apiClient.get<{ phone: string }>(`/cars/${listingId}/contact-phone`);
      const phone = res.data.phone?.trim() || '';
      // sellerPhone is server-masked (•) — never treat it as dialable.
      if (!phone || phone.includes('•')) {
        setPhoneError(t('car.contact.noPhone'));
        return null;
      }
      setRevealedPhone(phone);
      return phone;
    } catch (err: unknown) {
      setPhoneError(getApiErrorMessage(err, t('common.error'), t));
      return null;
    } finally {
      setRevealingPhone(false);
    }
  }

  async function handleCall() {
    const phone = await handleRevealPhone();
    if (!phone) return;
    try {
      window.location.href = `tel:${phone}`;
    } catch {
      // jsdom and some in-app webviews reject tel: assignment; the revealed
      // tel: link still lets the next tap start the call.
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
      <div className={cn(embedded ? 'mt-2 border-t border-gray-100 pt-2 lg:mt-4 lg:pt-4' : 'rounded-2xl border border-gray-100 bg-white p-5 shadow-card')}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2 lg:gap-3">
            <Skeleton className="h-8 w-8 shrink-0 rounded-full lg:h-9 lg:w-9" />
            <Skeleton className="h-4 w-28" />
          </div>
          <Skeleton className="hidden h-5 w-28 lg:block" />
        </div>
        <div className="mt-4 hidden grid-cols-2 gap-2 lg:grid">
          <Skeleton className="h-10 rounded-lg" />
          <Skeleton className="h-10 rounded-lg" />
        </div>
      </div>
    );
  }

  if (isOwnListing) {
    return null;
  }

  // Desktop keeps “show number” then a tel: link; mobile is always “Call”,
  // which reveals then dials. Two copies so each layout can differ.
  const tapTarget = "relative before:absolute before:-inset-0.5 before:content-['']";
  const desktopPhoneButton = displayPhone ? (
    revealedPhone ? (
      <Button size="md" variant="secondary" className={cn(tapTarget, 'whitespace-nowrap')} asChild>
        <a href={`tel:${revealedPhone}`}>{t('car.contact.call')}</a>
      </Button>
    ) : (
      <Button
        size="md"
        variant="secondary"
        className={cn(tapTarget, 'whitespace-nowrap px-3')}
        isLoading={revealingPhone}
        onClick={() => void handleRevealPhone()}
      >
        {t('car.contact.showPhone')}
      </Button>
    )
  ) : null;
  const mobilePhoneButton = displayPhone ? (
    revealedPhone ? (
      <Button size="md" variant="secondary" className={cn(tapTarget, 'whitespace-nowrap')} asChild>
        <a href={`tel:${revealedPhone}`}>
          <PhoneIcon size={16} className="mr-2" />
          {t('car.contact.call')}
        </a>
      </Button>
    ) : (
      <Button
        size="md"
        variant="secondary"
        className={cn(tapTarget, 'whitespace-nowrap px-3')}
        isLoading={revealingPhone}
        onClick={() => void handleCall()}
      >
        <PhoneIcon size={16} className="mr-2" />
        {t('car.contact.call')}
      </Button>
    )
  ) : null;
  const messageButton = (
    <Button
      type="button"
      size="md"
      className={cn(
        tapTarget,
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
  );

  // Stay reachable while the composer is open: listing chat is for typing,
  // call stays on the listing chrome (mobile bar / desktop card).
  const mobileActionBar =
    !composerOpen || displayPhone ? (
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur-sm lg:hidden">
        {phoneError ? <p className="mb-2 text-center text-xs text-red-600">{phoneError}</p> : null}
        <div
          className={cn(
            'mx-auto flex max-w-5xl gap-2',
            !composerOpen && displayPhone && 'grid grid-cols-2',
          )}
        >
          {mobilePhoneButton}
          {composerOpen ? null : messageButton}
        </div>
      </div>
    ) : null;

  if (!composerOpen) {
    return (
      <div
        className={cn(
          embedded
            ? showIdentityRow
              ? 'mt-2 border-t border-gray-100 pt-2 lg:mt-4 lg:pt-4'
              : 'min-w-0'
            : 'rounded-2xl border border-gray-100 bg-white p-5 shadow-card',
        )}
      >
        <div
          className={cn(
            'flex items-center gap-2 lg:gap-3',
            showIdentityRow ? 'justify-between' : 'justify-end',
            embedded && !showIdentityRow &&
              'lg:min-h-9 lg:justify-start lg:pl-[78px]',
          )}
        >
          {showIdentityRow && (
            <div className="flex min-w-0 items-center gap-2 lg:gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-500 lg:h-9 lg:w-9">
                <UserIcon size={16} />
              </span>
              <div className="min-w-0">
                {roleLabel ? <p className="text-xs text-gray-500">{roleLabel}</p> : null}
                <div className="flex min-w-0 items-center gap-1.5">
                  <p className="truncate text-sm font-semibold text-gray-900 lg:text-base">{name}</p>
                  {location ? (
                    <div className="flex min-w-0 items-center gap-1 text-xs text-gray-500">
                      <span className="shrink-0 text-gray-300" aria-hidden>
                        ·
                      </span>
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
            </div>
          )}
          {displayPhone ? (
            <div className="hidden shrink-0 items-center gap-1.5 text-sm text-gray-800 lg:flex">
              <PhoneIcon size={14} className="shrink-0 text-primary-600" />
              <span className="font-medium tabular-nums">{displayPhone}</span>
            </div>
          ) : null}
        </div>
        {phoneError && <p className="mt-2 hidden text-xs text-red-600 lg:block">{phoneError}</p>}
        {/* lg:+ only — below that, the sidebar isn't sticky (see CarDetailView's grid),
            so the actions live in the fixed mobile bar instead. */}
        <div
          className={cn(
            'mt-4 hidden lg:grid',
            displayPhone ? 'grid-cols-2 gap-2' : '',
            embedded && !showIdentityRow &&
              'border-t border-gray-100 pt-4 lg:ml-[78px]',
          )}
        >
          {desktopPhoneButton}
          {messageButton}
        </div>

        {mobileActionBar}
      </div>
    );
  }

  return (
    <>
      <div className="max-lg:fixed max-lg:inset-x-3 max-lg:bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))] max-lg:z-50">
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
          dealerSlug={dealerSlug}
          isOfficial={isOfficial}
          emptyHint={t('inquiry.startHint')}
          variant="card"
          autoFocusComposer
          onClose={() => setComposerOpen(false)}
          className="max-lg:shadow-lg"
        />
      </div>
      {mobileActionBar}
      <InquiryOtpModal
        open={showOtpModal}
        onClose={() => setShowOtpModal(false)}
        onVerified={handleOtpVerified}
        sending={status === AsyncStatus.LOADING}
      />
    </>
  );
}
