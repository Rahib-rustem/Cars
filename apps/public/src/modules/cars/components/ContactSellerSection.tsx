'use client';

import Link from 'next/link';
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
  dealerSlug?: string | null;
  isOfficial?: boolean | null;
  dealerId?: number | null;
  ownerId?: number | null;
  location?: string | null;
  locationHref?: string | null;
  embedded?: boolean;
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="mr-2 h-5 w-5" fill="none">
      <path d="M20 11.7a8 8 0 0 1-11.8 7L4 20l1.3-4.1A8 8 0 1 1 20 11.7Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M8.1 7.7c.3-.4.7-.3.9 0l1 1.8c.2.3.1.6-.1.8l-.6.6c.8 1.6 2 2.7 3.7 3.4l.6-.8c.2-.3.5-.3.8-.2l1.9.9c.3.2.4.5.3.8-.3 1.2-1.2 1.8-2.4 1.8-3.6-.2-7.1-3.2-7.6-6.8-.1-.9.4-1.8 1.5-2.3Z" fill="currentColor" />
    </svg>
  );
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
    <div className={cn(embedded ? (showIdentityRow ? 'mt-2 border-t border-gray-100 pt-2 lg:mt-4 lg:pt-4' : 'min-w-0') : 'rounded-2xl border border-gray-100 bg-white p-5 shadow-card')}>
      <div className={cn('flex items-center gap-2 lg:gap-3', showIdentityRow ? 'justify-between' : 'justify-end', embedded && !showIdentityRow && 'lg:min-h-9 lg:justify-start lg:pl-[78px]')}>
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
        {displayPhone ? <div className="hidden shrink-0 items-center gap-1.5 text-sm text-gray-800 lg:flex"><PhoneIcon size={14} className="shrink-0 text-primary-600" /><span className="font-medium tabular-nums">{displayPhone}</span></div> : null}
      </div>
      {phoneError ? <p className="mt-2 text-xs text-red-600">{phoneError}</p> : null}
      <div className={cn('mt-4 hidden lg:grid', displayPhone ? 'grid-cols-2 gap-2' : '', embedded && !showIdentityRow && 'border-t border-gray-100 pt-4 lg:ml-[78px]')}>
        {displayPhone ? (revealedPhone ? <Button size="md" variant="secondary" className={cn(tapTarget, 'whitespace-nowrap')} asChild><a href={`tel:${revealedPhone}`}>{t('car.contact.call')}</a></Button> : <Button size="md" variant="secondary" className={cn(tapTarget, 'whitespace-nowrap px-3')} isLoading={revealingPhone} onClick={() => void revealPhone()}>{t('car.contact.showPhone')}</Button>) : null}
        {whatsappButton}
      </div>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur-sm lg:hidden">
        <div className={cn('mx-auto grid max-w-5xl gap-2', displayPhone ? 'grid-cols-2' : 'grid-cols-1')}>
          {displayPhone ? <Button size="md" variant="secondary" className={cn(tapTarget, 'whitespace-nowrap')} isLoading={revealingPhone} onClick={() => void handleCall()}><PhoneIcon size={16} className="mr-2" />{t('car.contact.call')}</Button> : null}
          {whatsappButton}
        </div>
      </div>
    </div>
  );
}
