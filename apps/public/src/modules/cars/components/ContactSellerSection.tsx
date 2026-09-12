'use client';

import Link from 'next/link';
import { WhatsAppIcon } from '@/shared/components/WhatsAppIcon';
import { useState } from 'react';
import { Button, cn } from '@/design-system';
import { LocationIcon, PhoneIcon, UserIcon } from '@cars/ui/icons';
import { getApiErrorMessage } from '@cars/shared/errors';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { apiClient } from '@/shared/libs/api';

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
  embedded?: boolean;
}


export function ContactSellerSection({ listingId, listingTitle, sellerName, showSellerRole = true, sellerPhone, dealerId, ownerId, location, locationHref, embedded = false }: Props) {
  const { t } = useI18n();
  const { user } = useAuth();
  const [revealedPhone, setRevealedPhone] = useState<string | null>(null);
  const [revealingPhone, setRevealingPhone] = useState(false);
  const [phoneError, setPhoneError] = useState('');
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
    const desktop = window.matchMedia('(min-width: 1024px)').matches;
    const pendingTab = desktop ? window.open('about:blank', '_blank') : null;
    const phone = await revealPhone();
    if (!phone) {
      pendingTab?.close();
      return;
    }
    const digits = phone.replace(/\D/g, '');
    const title = listingTitle?.trim() || document.title;
    const text = `Salam! Avtoline-da yerləşdirilmiş “${title}” avtomobili haqqında ətraflı məlumat almaq istəyirəm.\n\nElan: ${window.location.href}`;
    const url = `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
    if (pendingTab) pendingTab.location.href = url;
    else window.location.href = url;
  }

  if (isOwnListing) return null;
  const name = sellerName?.trim() || t('car.seller.private');
  const roleLabel = showSellerRole ? t('car.seller') : '';
  const showIdentityRow = dealerId == null;
  const tapTarget = "relative before:absolute before:-inset-0.5 before:content-['']";
  const whatsappButton = (
    <Button type="button" size="md" className={cn(tapTarget, 'whitespace-nowrap bg-[#25D366] px-3 text-white hover:bg-[#1FBA59] focus-visible:ring-[#25D366]')} isLoading={revealingPhone} onClick={() => void handleWhatsApp()}>
      <WhatsAppIcon />WhatsApp
    </Button>
  );

  return (
    <div className={cn(embedded ? (showIdentityRow ? 'lg:mt-4 lg:border-t lg:border-gray-100 lg:pt-4' : 'min-w-0') : 'rounded-2xl border border-gray-100 bg-white p-5 shadow-card')}>
      {/* This whole row is gone on mobile now, not just visually thinned out
          — the avatar/name/location moved into the sticky bottom bar below,
          and the phone display was already desktop-only. Nothing in here
          has a mobile presence left to hide piecemeal, so the row itself is
          hidden instead of leaving an empty flex container behind. */}
      <div className={cn('hidden items-center gap-2 lg:flex lg:gap-3', showIdentityRow ? 'justify-between' : 'justify-end', embedded && !showIdentityRow && 'lg:min-h-9 lg:justify-start lg:pl-[78px]')}>
        {showIdentityRow ? (
          <div className="flex min-w-0 items-center gap-2 lg:gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-500 lg:h-9 lg:w-9"><UserIcon size={16} /></span>
            <div className="min-w-0">
              {roleLabel ? <p className="text-xs text-gray-500">{roleLabel}</p> : null}
              <div className="flex min-w-0 items-center gap-1.5">
                <p className="truncate text-sm font-semibold text-gray-900 lg:text-base">{name}</p>
                {location ? <div className="flex min-w-0 items-center gap-1 text-xs text-gray-500"><span className="shrink-0 text-gray-300" aria-hidden>·</span><LocationIcon size={12} className="shrink-0" />{locationHref ? <Link href={locationHref} className="truncate hover:text-primary-600 hover:underline">{location}</Link> : <span className="truncate">{location}</span>}</div> : null}
              </div>
            </div>
          </div>
        ) : null}
        {displayPhone ? <div className="flex shrink-0 items-center gap-1.5 text-sm text-gray-800"><PhoneIcon size={14} className="shrink-0 text-primary-600" /><span className="font-medium tabular-nums">{displayPhone}</span></div> : null}
      </div>
      {phoneError ? <p className="mt-2 text-xs text-red-600">{phoneError}</p> : null}
      <div className={cn('mt-4 hidden lg:grid', displayPhone ? 'grid-cols-2 gap-2' : '', embedded && !showIdentityRow && 'border-t border-gray-100 pt-4 lg:ml-[78px]')}>
        {displayPhone ? (revealedPhone ? <Button size="md" variant="primary" className={cn(tapTarget, 'whitespace-nowrap')} asChild><a href={`tel:${revealedPhone}`}>{t('car.contact.call')}</a></Button> : <Button size="md" variant="secondary" className={cn(tapTarget, 'whitespace-nowrap px-3')} isLoading={revealingPhone} onClick={() => void revealPhone()}>{t('car.contact.showPhone')}</Button>) : null}
        {whatsappButton}
      </div>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur-sm lg:hidden">
        {showIdentityRow ? (
          // Private-seller listings only (dealers get their own identity
          // card elsewhere on the page). The name/avatar are hidden from
          // the identity row above on mobile (see that block's own
          // comment) specifically so they can live here instead, always
          // visible. Buttons are the exact same ones the "no identity"
          // branch below uses (same size, same icon-text markup/spacing) —
          // not a smaller one-off — so there's only one call/WhatsApp
          // button style in this component; the name simply truncates
          // first if 320px runs out of room, rather than the actions
          // losing their label or shrinking out of consistency with them.
          <div className="mx-auto flex max-w-5xl items-center gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-500">
                <UserIcon size={16} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-gray-900">{name}</p>
                {/* The identity row's own location line, moved down here —
                    it was hidden from that row on mobile specifically so it
                    isn't shown twice; this is now its only mobile copy. */}
                {location ? (
                  <div className="flex min-w-0 items-center gap-1 text-xs text-gray-500">
                    <LocationIcon size={11} className="shrink-0" />
                    {locationHref ? (
                      <Link href={locationHref} className="truncate hover:text-primary-600 hover:underline">{location}</Link>
                    ) : (
                      <span className="truncate">{location}</span>
                    )}
                  </div>
                ) : null}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {displayPhone ? (
                <Button type="button" size="md" variant="primary" className={cn(tapTarget, 'whitespace-nowrap px-3')} isLoading={revealingPhone} onClick={() => void handleCall()}>
                  <PhoneIcon size={16} />{t('car.contact.call')}
                </Button>
              ) : null}
              {whatsappButton}
            </div>
          </div>
        ) : (
          <div className={cn('mx-auto grid max-w-5xl gap-2', displayPhone ? 'grid-cols-2' : 'grid-cols-1')}>
            {displayPhone ? <Button size="md" variant="primary" className={cn(tapTarget, 'whitespace-nowrap')} isLoading={revealingPhone} onClick={() => void handleCall()}><PhoneIcon size={16} />{t('car.contact.call')}</Button> : null}
            {whatsappButton}
          </div>
        )}
      </div>
    </div>
  );
}
