'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Button, cn } from '@/design-system';
import { ChatBubbleIcon, ChevronRightIcon, LocationIcon, PhoneIcon, UserIcon } from '@cars/ui/icons';
import { getApiErrorMessage } from '@cars/shared/errors';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { apiClient } from '@/shared/libs/api';
import { SellerInfoSheet } from './SellerInfoSheet';
import { SellerMessageModal } from './SellerMessageModal';

interface Props {
  listingId: number;
  listingTitle?: string;
  sellerName?: string;
  showSellerRole?: boolean;
  sellerPhone?: string | null;
  dealerId?: number | null;
  ownerId?: number | null;
  location?: string | null;
  locationHref?: string | null;
  memberSince?: string | null;
  activeListingCount?: number | null;
  embedded?: boolean;
}


/** Desktop-only now — call/Mesaj buttons embedded inline (in the private-seller card, or
 * inside SalonInfoCard's actions slot for a dealer). The mobile fixed bottom bar moved out
 * to SellerContactBar/DealerContactBar (CarDetailView renders exactly one of those below
 * lg, alongside this component), which replaced the old 2-button bar with the richer
 * identity-row + direct-action design (istifadəçi: "bu, əvvəlkini tam əvəz edəcək").
 *
 * WhatsApp is no longer a direct button here either (istifadəçi: "desktopda da whatsap
 * buttonu bir başa göstərməyək, user-ə klikədikdə eyni mobil kimi görünsün, whatsap bunun
 * yerində mesaj buttonu olsun") — same split as mobile: Mesaj is the direct action (opens
 * SellerMessageModal), WhatsApp only surfaces for a private seller by clicking the identity
 * row, which opens the same SellerInfoSheet mobile uses (it already centers itself at sm+,
 * so no extra desktop styling was needed). Dealers never had WhatsApp on mobile either
 * (DealerContactBar: just Call + Mesaj), so that stays true here too. This also fixes the
 * old bug where the WhatsApp button's spinner lit up just from clicking "Nömrəni göstər" —
 * it was reading the same `revealingPhone` state as the phone button; now that WhatsApp
 * only runs from inside the sheet (which closes itself immediately on click), there's no
 * shared spinner to bleed between the two anymore. */
export function ContactSellerSection({ listingId, listingTitle, sellerName, showSellerRole = true, sellerPhone, dealerId, ownerId, location, locationHref, memberSince, activeListingCount, embedded = false }: Props) {
  const { t } = useI18n();
  const { user } = useAuth();
  const [revealedPhone, setRevealedPhone] = useState<string | null>(null);
  const [revealingPhone, setRevealingPhone] = useState(false);
  const [phoneError, setPhoneError] = useState('');
  const [infoOpen, setInfoOpen] = useState(false);
  const [messageOpen, setMessageOpen] = useState(false);
  const displayPhone = revealedPhone ?? sellerPhone;
  const isOwnListing = Boolean(user) && ((dealerId != null && user?.dealerId === dealerId) || (ownerId != null && user?.id === ownerId));

  async function revealPhone(): Promise<string | null> {
    if (revealedPhone) return revealedPhone;
    setRevealingPhone(true);
    setPhoneError('');
    try {
      const response = await apiClient.get<{ phone: string }>(`/cars/${listingId}/contact-phone`);
      const phone = response.data.phone?.trim() || '';
      if (!phone || phone.includes('•')) {
        setPhoneError(t('car.contact.noPhone'));
        return null;
      }
      setRevealedPhone(phone);
      return phone;
    } catch (error: unknown) {
      setPhoneError(getApiErrorMessage(error, t('common.error'), t));
      return null;
    } finally {
      setRevealingPhone(false);
    }
  }

  async function handleCall() {
    const phone = await revealPhone();
    if (phone) window.location.href = `tel:${phone}`;
  }

  async function handleWhatsApp() {
    const phone = await revealPhone();
    if (!phone) return;
    const digits = phone.replace(/\D/g, '');
    const title = listingTitle?.trim() || document.title;
    const text = `Salam! Avtoline-da yerləşdirilmiş “${title}” avtomobili haqqında ətraflı məlumat almaq istəyirəm.\n\nElan: ${window.location.href}`;
    window.location.href = `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  }

  if (isOwnListing) return null;
  const name = sellerName?.trim() || t('car.seller.private');
  const roleLabel = showSellerRole ? t('car.seller') : '';
  const showIdentityRow = dealerId == null;
  const tapTarget = "relative before:absolute before:-inset-0.5 before:content-['']";

  return (
    <div
      className={cn(
        // The identity row+buttons here are desktop-only now — on mobile,
        // SellerContactBar/DealerContactBar's own fixed bar already shows the
        // same name and actions, so showing both would duplicate the seller
        // identity on screen (istifadəçi: "useri həm fixed alt panelda həm də
        // yuxarıda iki yerdə göstərməyə gərək yoxdur").
        'hidden lg:block',
        embedded ? (showIdentityRow ? 'lg:mt-4 lg:border-t lg:border-gray-100 lg:pt-4' : 'min-w-0') : 'rounded-2xl border border-gray-100 bg-white p-5 shadow-card',
      )}
    >
      <div className={cn('flex items-center gap-2 lg:gap-3', showIdentityRow ? 'justify-between' : 'justify-end', embedded && !showIdentityRow && 'lg:min-h-9 lg:justify-start lg:pl-[78px]')}>
        {showIdentityRow ? (
          <div
            role="button"
            tabIndex={0}
            onClick={() => setInfoOpen(true)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setInfoOpen(true);
              }
            }}
            // Permanent bg-gray-50 fill (not just on hover) — mirrors mobile's identity
            // row exactly, so it reads as a tappable chip at rest, not only once you
            // happen to hover over it (istifadəçi: "mobil kimi desktopda da user klikable
            // olduğu hiss olunmalıdır, təsadüfən kliklədikdə bilinir ki panel açılır").
            className="flex min-w-0 cursor-pointer items-center gap-2 rounded-lg bg-gray-50 transition-colors lg:-m-1.5 lg:gap-3 lg:p-1.5 lg:hover:bg-gray-100 lg:active:bg-gray-200"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-gray-500 lg:h-9 lg:w-9"><UserIcon size={16} /></span>
            <div className="min-w-0">
              {roleLabel ? <p className="text-xs text-gray-500">{roleLabel}</p> : null}
              <div className="flex min-w-0 items-center gap-1.5">
                <p className="truncate text-sm font-semibold text-gray-900 lg:text-base">{name}</p>
                {location ? <div className="flex min-w-0 items-center gap-1 text-xs text-gray-500"><span className="shrink-0 text-gray-300" aria-hidden>·</span><LocationIcon size={12} className="shrink-0" />{locationHref ? <Link href={locationHref} onClick={(e) => e.stopPropagation()} className="truncate hover:text-primary-600 hover:underline">{location}</Link> : <span className="truncate">{location}</span>}</div> : null}
              </div>
            </div>
            <ChevronRightIcon size={14} className="ml-auto shrink-0 text-gray-300 lg:mr-0.5" />
          </div>
        ) : null}
        {displayPhone ? <div className="hidden shrink-0 items-center gap-1.5 text-sm text-gray-800 lg:flex"><PhoneIcon size={14} className="shrink-0 text-primary-600" /><span className="font-medium tabular-nums">{displayPhone}</span></div> : null}
      </div>
      {phoneError ? <p className="mt-2 text-xs text-red-600">{phoneError}</p> : null}
      <div className={cn('mt-4 hidden lg:grid', displayPhone ? 'grid-cols-2 gap-2' : '', embedded && !showIdentityRow && 'border-t border-gray-100 pt-4 lg:ml-[78px]')}>
        {displayPhone ? (revealedPhone ? <Button size="md" variant="primary" className={cn(tapTarget, 'whitespace-nowrap border border-primary-100 bg-primary-50 text-primary-700 hover:bg-primary-100')} asChild><a href={`tel:${revealedPhone}`}>{t('car.contact.call')}</a></Button> : <Button size="md" variant="secondary" className={cn(tapTarget, 'whitespace-nowrap px-3')} isLoading={revealingPhone} onClick={() => void revealPhone()}>{t('car.contact.showPhone')}</Button>) : null}
        <Button type="button" size="md" className={cn(tapTarget, 'whitespace-nowrap border border-blue-100 bg-blue-50 px-3 text-blue-700 hover:bg-blue-100')} onClick={() => setMessageOpen(true)}>
          <ChatBubbleIcon size={16} />{t('car.contact.message')}
        </Button>
      </div>

      {showIdentityRow ? (
        <SellerInfoSheet
          open={infoOpen}
          onClose={() => setInfoOpen(false)}
          sellerName={name}
          location={location}
          memberSince={memberSince}
          activeListingCount={activeListingCount}
          callLoading={revealingPhone}
          onCall={() => void handleCall()}
          onWhatsApp={() => void handleWhatsApp()}
        />
      ) : null}

      <SellerMessageModal
        open={messageOpen}
        onClose={() => setMessageOpen(false)}
        carId={listingId}
        listingTitle={listingTitle ?? ''}
        sellerName={name}
      />
    </div>
  );
}
