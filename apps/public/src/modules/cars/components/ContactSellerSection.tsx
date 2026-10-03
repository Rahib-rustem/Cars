'use client';

import { useState } from 'react';
import { Button, cn } from '@/design-system';
import { ChatBubbleIcon, ChevronRightIcon, EyeIcon, LocationIcon, PhoneIcon, UserIcon } from '@cars/ui/icons';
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
  /** Currently unused — the location link was pulled out of the identity row (it was
   * intercepting clicks meant for opening SellerInfoSheet); kept on the prop/call-site
   * list for when it gets its own spot elsewhere in this card. */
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
export function ContactSellerSection({ listingId, listingTitle, sellerName, showSellerRole = true, sellerPhone, dealerId, ownerId, location, memberSince, activeListingCount, embedded = false }: Props) {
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
            // flex-1 — widens it to fill the row instead of sizing to content (istifadəçi:
            // "user section bir azca enini artıq"). No more -m-1.5: that negative margin
            // pulled the chip's left edge 6px further left than the price row above it,
            // so the two didn't share the same left edge (istifadəçi: "price üst hisəsi ilə
            // sol tərəfində olan məsafə eyni olsun, hazırda üst hissə daha çox məsafə var").
            className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg bg-gray-50 p-1.5 transition-colors lg:gap-3 lg:hover:bg-gray-100 lg:active:bg-gray-50"
          >
            {/* Location moved under the avatar itself (not beside the name) and shrunk —
                istifadəçi: "location klikale olmasın avatarın alt hisəssinə gətir və
                ölçünü kiçilt, çox böyükdür". Plain text, not a Link — nested inside the
                row's own onClick, it was intercepting taps meant for opening the seller
                sheet and navigating to the city page instead. */}
            <div className="flex shrink-0 flex-col items-center gap-0.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-gray-500 lg:h-9 lg:w-9"><UserIcon size={16} /></span>
              {location ? <span className="flex max-w-[3rem] items-center gap-0.5 text-[9px] leading-none text-gray-400"><LocationIcon size={8} className="shrink-0" /><span className="truncate">{location}</span></span> : null}
            </div>
            <div className="min-w-0">
              {roleLabel ? <p className="text-xs text-gray-500">{roleLabel}</p> : null}
              <p className="truncate text-sm font-semibold text-gray-900 lg:text-base">{name}</p>
            </div>
            <ChevronRightIcon size={14} className="ml-auto shrink-0 text-gray-300 lg:mr-0.5" />
          </div>
        ) : null}
      </div>
      {phoneError ? <p className="mt-2 text-xs text-red-600">{phoneError}</p> : null}
      <div className={cn('mt-4 hidden lg:grid', displayPhone ? 'grid-cols-2 gap-2' : '', embedded && !showIdentityRow && 'border-t border-gray-100 pt-4 lg:ml-[78px]')}>
        {/* One button, not a button plus a separate number display next to the identity
            row — desktop doesn't need both (istifadəçi: "zəng et button ayrı və nömrə ayrı
            göstərilməsin, nömrəni göstər buttonu olmalıdır, ona kliklədikdə həmin buttonda
            nömrə görünməlidir, bu yalnız desktopa aiddir"). Masked digits (eye icon) before
            reveal, full digits (phone icon, solid primary fill — matches SellerInfoSheet's
            own Zəng et) after; no separate "Zəng et" label state at all on desktop, unlike
            mobile where a direct call actually works. active:bg-primary-600 repeats the
            resting color — istifadəçi asked for no visible press/active effect on any
            button here ("ümumiyyətlə heç bir button da aktiv effekti olmasın"). */}
        {displayPhone ? (revealedPhone ? (
          <Button size="md" variant="primary" className={cn(tapTarget, 'whitespace-nowrap tabular-nums active:bg-primary-600')} asChild>
            <a href={`tel:${revealedPhone}`}><PhoneIcon size={14} />{revealedPhone}</a>
          </Button>
        ) : (
          <Button size="md" variant="secondary" leftIcon={<EyeIcon size={14} />} className={cn(tapTarget, 'whitespace-nowrap px-3 tabular-nums active:bg-white')} isLoading={revealingPhone} onClick={() => void revealPhone()}>
            {displayPhone}
          </Button>
        )) : null}
        {/* Different tack after many hue swaps didn't land (istifadəçi: "dəfələrlə
            dəyişməyimizə baxmayaraq hələ də ideal rəng tapmamışam"): the mismatch probably
            isn't the hue, it's that Zəng et is a solid, confident fill and Mesaj kept being
            a pale outline next to it — two different weights read as an uncoordinated pair
            no matter which color the outline used. Matching Zəng et's own solid/no-border
            treatment exactly (just swapping the hue to a neutral dark) makes them read as
            one consistent pair — active:bg-gray-900 repeats the resting color, same
            no-press-effect rule as the other buttons here. */}
        <Button type="button" size="md" className={cn(tapTarget, 'whitespace-nowrap bg-gray-600 text-white hover:bg-gray-700 active:bg-gray-600 focus-visible:ring-0 focus-visible:ring-offset-0')} onClick={() => setMessageOpen(true)}>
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
