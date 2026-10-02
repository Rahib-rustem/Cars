'use client';

import { useState } from 'react';
import { cn } from '@/design-system';
import { Spinner } from '@cars/ui';
import { ChatBubbleIcon, ChevronRightIcon, PhoneIcon } from '@cars/ui/icons';
import { getApiErrorMessage } from '@cars/shared/errors';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { apiClient } from '@/shared/libs/api';
import { ContactBarActionButton } from './ContactBarActionButton';
import { SellerAvatar } from './SellerAvatar';
import { SellerInfoSheet } from './SellerInfoSheet';
import { SellerMessageModal } from './SellerMessageModal';

interface Props {
  listingId: number;
  listingTitle: string;
  priceLabel?: string;
  sellerName: string;
  ownerId?: number | null;
  location?: string | null;
  memberSince?: string | null;
  activeListingCount?: number | null;
}

/** Mobile-only fixed bottom bar for a PRIVATE seller's listing — replaces the old plain
 * Zəng et/WhatsApp pair with: tap the identity row → SellerInfoSheet (full contact-method
 * choice, incl. WhatsApp); tap Zəng et/Mesaj → direct action, no intermediate sheet
 * (istifadəçi: "alt fixed paneldə butonlara basdıqda birbaşa zəng və ya mesaj açılır").
 * Desktop is untouched — this renders nothing at lg+ (ContactSellerSection still owns the
 * desktop-embedded call/WhatsApp buttons). */
export function SellerContactBar({
  listingId,
  listingTitle,
  priceLabel,
  sellerName,
  ownerId,
  location,
  memberSince,
  activeListingCount,
}: Props) {
  const { t } = useI18n();
  const { user } = useAuth();
  const isOwnListing = Boolean(user) && ownerId != null && user?.id === ownerId;
  const [revealedPhone, setRevealedPhone] = useState<string | null>(null);
  const [revealing, setRevealing] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [messageOpen, setMessageOpen] = useState(false);

  async function revealPhone(): Promise<string | null> {
    if (revealedPhone) return revealedPhone;
    setRevealing(true);
    try {
      const response = await apiClient.get<{ phone: string }>(`/cars/${listingId}/contact-phone`);
      const phone = response.data.phone?.trim() || '';
      if (!phone || phone.includes('•')) return null;
      setRevealedPhone(phone);
      return phone;
    } catch (err: unknown) {
      getApiErrorMessage(err, t('common.error'), t);
      return null;
    } finally {
      setRevealing(false);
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
    const text = `Salam! Avtoline-da yerləşdirilmiş “${listingTitle}” avtomobili haqqında ətraflı məlumat almaq istəyirəm.\n\nElan: ${window.location.href}`;
    window.location.href = `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  }

  if (isOwnListing) return null;
  const tapTarget = "relative before:absolute before:-inset-0.5 before:content-['']";

  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur-sm lg:hidden">
        <div className="mx-auto flex max-w-5xl items-center gap-2">
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            // A resting background (not just a hover/active state) is what makes this row
            // read as tappable, not plain text — istifadəçi: "user klikable olduğu hiss
            // olunmur".
            className={cn(
              tapTarget,
              'flex min-w-0 flex-1 items-center gap-2 rounded-xl bg-gray-50 px-2 py-1.5 text-left transition-colors hover:bg-gray-100 active:bg-gray-200',
            )}
          >
            <SellerAvatar name={sellerName} size={36} />
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold text-gray-900">{sellerName}</span>
              <span className="flex items-center gap-0.5 text-xs text-gray-500">
                {t('car.seller.details')}
                <ChevronRightIcon size={12} />
              </span>
            </span>
          </button>
          <ContactBarActionButton
            icon={revealing ? <Spinner size={18} /> : <PhoneIcon size={22} />}
            label={t('car.contact.call')}
            onClick={() => void handleCall()}
            disabled={revealing}
          />
          <ContactBarActionButton
            icon={<ChatBubbleIcon size={22} />}
            label={t('car.contact.message')}
            onClick={() => setMessageOpen(true)}
            colorClassName="border border-blue-100 bg-blue-50 text-blue-700 hover:bg-blue-100 active:bg-blue-200"
          />
        </div>
      </div>

      <SellerInfoSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        sellerName={sellerName}
        location={location}
        memberSince={memberSince}
        activeListingCount={activeListingCount}
        callLoading={revealing}
        onCall={() => void handleCall()}
        onWhatsApp={() => void handleWhatsApp()}
      />

      <SellerMessageModal
        open={messageOpen}
        onClose={() => setMessageOpen(false)}
        carId={listingId}
        listingTitle={listingTitle}
        priceLabel={priceLabel}
        sellerName={sellerName}
      />
    </>
  );
}
