'use client';

import { useState } from 'react';
import Link from 'next/link';
import { cn } from '@/design-system';
import { Spinner } from '@cars/ui';
import { ChatBubbleIcon, ChevronRightIcon, PhoneIcon } from '@cars/ui/icons';
import { getApiErrorMessage } from '@cars/shared/errors';
import { useI18n } from '@/shared/contexts/I18nContext';
import { useAuth } from '@/shared/contexts/AuthContext';
import { apiClient } from '@/shared/libs/api';
import { DealerLogo } from '@/modules/dealers/components/DealerLogo';
import { ContactBarActionButton } from './ContactBarActionButton';
import { SellerMessageModal } from './SellerMessageModal';

interface Props {
  listingId: number;
  listingTitle: string;
  priceLabel?: string;
  dealerId?: number | null;
  dealerSlug: string;
  dealerName: string;
  dealerLogoUrl?: string | null;
}

/** Mobile-only fixed bottom bar for a DEALER/Avtosalon listing — same Zəng et/Mesaj
 * mechanics as SellerContactBar (direct actions, no intermediate sheet), but the identity
 * slot shows the dealer's logo+name (not a person) and taps straight through to the
 * dealer's own full public page instead of opening a mini profile sheet — a dealer already
 * has a real storefront, unlike a private seller (istifadəçi: "Avtosalonun loqosu + şirkət
 * adı olsun, klikləyəndə dilerin öz profilinə keçid olsun"). The separate "Avtosalon kartı"
 * higher up the page is untouched — this only replaces the old fixed contact bar. */
export function DealerContactBar({
  listingId,
  listingTitle,
  priceLabel,
  dealerId,
  dealerSlug,
  dealerName,
  dealerLogoUrl,
}: Props) {
  const { t } = useI18n();
  const { user } = useAuth();
  const isOwnListing = Boolean(user) && dealerId != null && user?.dealerId === dealerId;
  const [revealedPhone, setRevealedPhone] = useState<string | null>(null);
  const [revealing, setRevealing] = useState(false);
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

  if (isOwnListing) return null;
  const tapTarget = "relative before:absolute before:-inset-0.5 before:content-['']";

  return (
    <>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur-sm lg:hidden">
        <div className="mx-auto flex max-w-5xl items-center gap-2">
          <Link
            href={`/avtosalonlar/${dealerSlug}`}
            // A resting background (not just a hover/active state) is what makes this row
            // read as tappable, not plain text — istifadəçi: "user klikable olduğu hiss
            // olunmur".
            className={cn(
              tapTarget,
              'flex min-w-0 flex-1 items-center gap-2 rounded-xl bg-gray-50 px-2 py-1.5 transition-colors hover:bg-gray-100 active:bg-gray-200',
            )}
          >
            <DealerLogo url={dealerLogoUrl} name={dealerName} className="h-9 w-9 shrink-0 rounded-lg text-sm" />
            <span className="min-w-0 flex-1 truncate text-sm font-bold text-gray-900">{dealerName}</span>
            <ChevronRightIcon size={14} className="shrink-0 text-gray-400" />
          </Link>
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

      <SellerMessageModal
        open={messageOpen}
        onClose={() => setMessageOpen(false)}
        carId={listingId}
        listingTitle={listingTitle}
        priceLabel={priceLabel}
        sellerName={dealerName}
      />
    </>
  );
}
