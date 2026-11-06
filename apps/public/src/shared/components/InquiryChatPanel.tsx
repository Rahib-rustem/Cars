'use client';

import type { ReactNode } from 'react';
import { useState } from 'react';
import Link from 'next/link';
import { PUBLIC_SHOWROOM_PROGRAM_ENABLED } from '@cars/shared/product';
import { Button, Skeleton } from '@/design-system';
import { ArrowLeftIcon, PhoneIcon, VerifiedBadgeIcon, XIcon } from '@cars/ui/icons';
import { useI18n } from '@/shared/contexts/I18nContext';
import { InquiryChatThread } from './InquiryChatThread';
import { InquiryChatComposer } from './InquiryChatComposer';
import type { InquiryMessage, InquirySender } from '@cars/types';
import { cn } from '@/design-system/utils/cn';

function obfuscatePhone(phone: string): string {
  if (phone.length <= 6) return '••••••';
  return `${phone.slice(0, 4)}${'•'.repeat(Math.max(phone.length - 7, 3))}${phone.slice(-3)}`;
}

export interface InquiryChatPanelProps {
  viewer: InquirySender;
  counterpartName: string;
  counterpartRole: string;
  listingHref?: string;
  listingLabel?: string;
  messages: InquiryMessage[];
  draft: string;
  onDraftChange: (value: string) => void;
  onSend: () => void;
  sending?: boolean;
  error?: string;
  loading?: boolean;
  phone?: string | null;
  email?: string | null;
  dealerSlug?: string | null;
  isOfficial?: boolean | null;
  unread?: boolean;
  onBack?: () => void;
  /** Always-visible close (listing detail composer). Distinct from `onBack`, which is
   * mobile-only and returns to the inquiry list on inbox pages. */
  onClose?: () => void;
  emptyHint?: string;
  className?: string;
  variant?: 'page' | 'card';
  /** Seller-side tools shown right under the counterpart header (salon stage + private note). */
  belowHeader?: ReactNode;
  /** A small toolbar right above the composer (e.g. quick-reply templates). */
  aboveComposer?: ReactNode;
  /** Focus the message textarea when the panel mounts. */
  autoFocusComposer?: boolean;
  /** When provided, `phone` is treated as already server-masked (or, once `phoneRevealed` is
   * true, already the real number swapped in by the caller) and this panel defers revealing
   * to the caller instead of un-masking client-side, which would be a no-op — the real number
   * was never sent to the browser in the first place. Omit for contexts where `phone` is
   * already the real number (e.g. an established authenticated inquiry thread), which keeps
   * the original self-contained reveal-on-click behavior. */
  onRevealPhone?: () => void | Promise<string | null>;
  revealingPhone?: boolean;
  /** Only meaningful alongside onRevealPhone — has the caller already fetched the real number? */
  phoneRevealed?: boolean;
}

export function InquiryChatPanel({
  viewer,
  counterpartName,
  counterpartRole,
  listingHref,
  listingLabel,
  messages,
  draft,
  onDraftChange,
  onSend,
  sending,
  error,
  loading,
  phone,
  dealerSlug,
  isOfficial,
  onBack,
  onClose,
  emptyHint,
  className = '',
  variant = 'card',
  autoFocusComposer = false,
  onRevealPhone,
  revealingPhone = false,
  phoneRevealed: phoneRevealedProp,
  belowHeader,
  aboveComposer,
}: InquiryChatPanelProps) {
  const { t } = useI18n();
  const [localPhoneRevealed, setLocalPhoneRevealed] = useState(false);
  const externallyManaged = Boolean(onRevealPhone);
  const phoneRevealed = externallyManaged ? Boolean(phoneRevealedProp) : localPhoneRevealed;
  // Externally managed: the caller already decides what string `phone` holds (masked or real)
  // — this panel never re-masks it. Self-contained mode keeps the original client-side toggle.
  const displayedPhone = externallyManaged || !phone ? phone : (phoneRevealed ? phone : obfuscatePhone(phone));
  // When the counterpart has no name on file, counterpartName already falls back to their
  // (unobfuscated) phone number — repeating it in the phone row would just show the same
  // number twice. The reveal/call button still needs to work either way, so only the
  // duplicate number text is suppressed, not the whole row.
  const showPhoneNumber = Boolean(phone) && phone !== counterpartName;
  const isCard = variant === 'card';
  const hasThread = loading || messages.length > 0;

  async function handleMobileCall() {
    const dial = (number: string) => {
      if (!number || number.includes('•')) return;
      try {
        window.location.href = `tel:${number}`;
      } catch {
        // jsdom / in-app webviews may reject tel: assignment.
      }
    };
    if (phoneRevealed && phone) {
      dial(phone);
      return;
    }
    if (externallyManaged) {
      const number = await onRevealPhone?.();
      if (typeof number === 'string') dial(number);
      return;
    }
    setLocalPhoneRevealed(true);
    if (phone) dial(phone);
  }

  return (
    <div
      className={cn(
        'flex flex-col overflow-hidden border border-gray-100 bg-white shadow-card',
        isCard && 'rounded-2xl',
        isCard && hasThread && 'h-[28rem] max-h-[70vh]',
        variant === 'page' && 'h-full max-h-full min-h-0 rounded-none border-0 shadow-none',
        className,
      )}
    >
      <header
        className={cn(
          'shrink-0 border-b border-gray-100 px-3',
          phone ? 'space-y-2 py-2.5' : 'py-2',
        )}
      >
        <div className={cn('flex gap-2', phone ? 'items-start' : 'items-center')}>
          {onBack && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onBack}
              aria-label={t('inquiry.backToList')}
              className="shrink-0 lg:hidden"
            >
              <ArrowLeftIcon size={18} />
            </Button>
          )}
          <div className="min-w-0 flex-1">
            {counterpartRole ? <p className="text-xs text-gray-500">{counterpartRole}</p> : null}
            <div className="flex min-w-0 items-center gap-1.5">
              {PUBLIC_SHOWROOM_PROGRAM_ENABLED && dealerSlug ? (
                <Link
                  href={`/dealers/${dealerSlug}`}
                  className="truncate text-base font-semibold text-primary-600 hover:underline"
                >
                  {counterpartName}
                </Link>
              ) : (
                <h2 className="truncate text-base font-semibold text-gray-900">{counterpartName}</h2>
              )}
              {PUBLIC_SHOWROOM_PROGRAM_ENABLED && isOfficial ? (
                <span
                  className="inline-flex shrink-0 text-primary-600"
                  title={t('car.dealer.officialDistributor')}
                  aria-label={t('car.dealer.officialDistributor')}
                >
                  <VerifiedBadgeIcon size={16} />
                </span>
              ) : null}
            </div>
            {listingHref && listingLabel && (
              <Link
                href={listingHref}
                className="mt-0.5 inline-block truncate text-xs text-gray-500 hover:text-primary-600 hover:underline"
              >
                {listingLabel}
              </Link>
            )}
          </div>
          {onClose && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onClose}
              aria-label={t('action.close')}
              className="-mr-1 shrink-0"
            >
              <XIcon size={18} />
            </Button>
          )}
        </div>

        {phone && (
          <div className="flex flex-wrap items-center gap-2">
            {showPhoneNumber && (
              <div className="hidden min-w-0 flex-1 items-center gap-2 text-sm text-gray-800 lg:flex">
                <PhoneIcon size={16} className="shrink-0 text-primary-600" />
                <span className="font-medium tabular-nums">{displayedPhone}</span>
              </div>
            )}
            {phoneRevealed ? (
              <Button size="sm" asChild>
                <a href={`tel:${phone}`}>{t('car.contact.call')}</a>
              </Button>
            ) : (
              <>
                <Button
                  size="sm"
                  variant="secondary"
                  className="hidden lg:inline-flex"
                  isLoading={revealingPhone}
                  onClick={() => (externallyManaged ? void onRevealPhone?.() : setLocalPhoneRevealed(true))}
                >
                  {t('car.contact.showPhone')}
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  className="lg:hidden"
                  isLoading={revealingPhone}
                  onClick={() => void handleMobileCall()}
                >
                  {t('car.contact.call')}
                </Button>
              </>
            )}
          </div>
        )}
      </header>

      {belowHeader}

      {hasThread || !isCard ? (
        <div className="relative min-h-0 flex-1 overflow-hidden bg-gray-50/60">
          <div data-chat-scroll className="absolute inset-0 overflow-y-auto overscroll-contain">
            {loading ? (
              <div className="flex h-full flex-col gap-3 p-4" aria-busy="true">
                <Skeleton className="h-10 w-[72%] self-start rounded-2xl" />
                <Skeleton className="h-10 w-[58%] self-end rounded-2xl" />
                <Skeleton className="h-14 w-[66%] self-start rounded-2xl" />
                <Skeleton className="h-10 w-[50%] self-end rounded-2xl" />
              </div>
            ) : messages.length === 0 && emptyHint ? (
              <div className="flex flex-col items-center gap-0.5 px-4 py-5 text-center">
                <p className="text-sm font-medium text-gray-800">{t('inquiry.startTitle')}</p>
                <p className="max-w-xs text-xs leading-snug text-gray-500">{emptyHint}</p>
              </div>
            ) : (
              <InquiryChatThread messages={messages} viewer={viewer} />
            )}
          </div>
        </div>
      ) : emptyHint ? (
        <p className="px-3 py-2 text-xs leading-snug text-gray-500">{emptyHint}</p>
      ) : null}

      {aboveComposer}

      <InquiryChatComposer
        value={draft}
        onChange={onDraftChange}
        onSend={onSend}
        sending={sending}
        error={error}
        autoFocus={autoFocusComposer}
        compact={isCard}
      />
    </div>
  );
}
