'use client';

import { Modal } from '@cars/ui/overlays';
import { Button } from '@/design-system';
import { LocationIcon, PhoneIcon } from '@cars/ui/icons';
import { WhatsAppIcon } from '@/shared/components/WhatsAppIcon';
import { useI18n } from '@/shared/contexts/I18nContext';
import { SellerAvatar } from './SellerAvatar';

interface Props {
  open: boolean;
  onClose: () => void;
  sellerName: string;
  location?: string | null;
  /** ISO date string — year is all that's shown ("Saytda 2019-cu ildən"). */
  memberSince?: string | null;
  activeListingCount?: number | null;
  onCall: () => void;
  onWhatsApp: () => void;
  callLoading?: boolean;
}

/** Private seller's lightweight public profile — opened by tapping the identity row on
 * SellerContactBar. Dealers don't need this: they already have a full page at
 * /avtosalonlar/{slug} (see DealerContactBar, which links there directly instead). No
 * "send a message from the app" option here — Mesaj is already a direct button on the
 * contact bar itself, so it would just duplicate that (istifadəçi: "User details də
 * tətbiqdən mesaj göndər buttona ehtiyac yoxdur"). */
export function SellerInfoSheet({
  open,
  onClose,
  sellerName,
  location,
  memberSince,
  activeListingCount,
  onCall,
  onWhatsApp,
  callLoading,
}: Props) {
  const { t } = useI18n();
  const memberSinceYear = memberSince ? new Date(memberSince).getFullYear() : null;

  function act(fn: () => void) {
    onClose();
    fn();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      ariaLabel={t('car.seller.info')}
      // Anchored to the bottom on mobile (where this is always opened from —
      // SellerContactBar/DealerContactBar are mobile-only triggers), matching
      // the app's own showModalBottomSheet instead of a centered dialog —
      // istifadəçi: "açılan panellərin positionu eyni olsun ... mobil appda
      // daha yaxşıdır, alt hissədə dayanır".
      overlayClassName="items-end p-0 sm:items-center sm:p-4"
      className="max-w-sm rounded-b-none rounded-t-2xl pb-[env(safe-area-inset-bottom)] sm:rounded-xl sm:pb-4"
    >
      <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-400">
        {t('car.seller.info')}
      </p>

      <div className="rounded-xl bg-gray-50 p-3">
        <div className="flex items-center gap-3">
          <SellerAvatar name={sellerName} size={56} className="text-xl" />
          <div className="min-w-0">
            <p className="truncate text-lg font-bold text-gray-900">{sellerName}</p>
            {location ? (
              <p className="flex items-center gap-1 text-xs text-gray-500">
                <LocationIcon size={12} className="shrink-0" />
                <span className="truncate">{location}</span>
              </p>
            ) : null}
          </div>
        </div>
      </div>

      {(memberSinceYear || activeListingCount) ? (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {memberSinceYear ? (
            <div className="rounded-xl bg-gray-50 px-3 py-2.5 text-center">
              <p className="text-[11px] uppercase tracking-wide text-gray-400">
                {t('car.seller.memberSinceLabel')}
              </p>
              <p className="mt-0.5 text-sm font-bold text-gray-900">
                {t('car.seller.memberSinceValue', { year: String(memberSinceYear) })}
              </p>
            </div>
          ) : null}
          {activeListingCount ? (
            <div className="rounded-xl bg-gray-50 px-3 py-2.5 text-center">
              <p className="text-[11px] uppercase tracking-wide text-gray-400">
                {t('car.seller.activeListingsLabel')}
              </p>
              <p className="mt-0.5 text-sm font-bold text-gray-900">
                {t('car.seller.activeListingsValue', { count: String(activeListingCount) })}
              </p>
            </div>
          ) : null}
        </div>
      ) : null}

      <p className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wide text-gray-400">
        {t('car.contact.chooseMethod')}
      </p>
      <div className="flex flex-col gap-2">
        <Button onClick={() => act(onCall)} isLoading={callLoading} className="w-full justify-center">
          <PhoneIcon size={16} />
          {t('car.contact.call')}
        </Button>
        <Button
          onClick={() => act(onWhatsApp)}
          className="w-full justify-center bg-[#25D366] text-white hover:bg-[#1FBA59] focus-visible:ring-[#25D366]"
        >
          <WhatsAppIcon />
          {t('car.contact.whatsappWrite')}
        </Button>
      </div>
    </Modal>
  );
}
