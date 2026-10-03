'use client';

import type { ReactNode } from 'react';
import type { Car } from '@cars/types';
import {
  ListingFeatureBadges,
  ListingCardFeatureIcons,
  listingBadgeLabelResolver,
  listingBadgeHintResolver,
} from '@cars/ui/listing-badges';
import type { ListingBadgeKey } from '@cars/shared/listing-badges';
import { DealerLogo } from '@/modules/dealers/components/DealerLogo';
import { useI18n } from '@/shared/contexts/I18nContext';

interface ListingBadgesProps {
  car: Pick<
    Car,
    | 'isOfficial'
    | 'hasShowroom'
    | 'vinVerified'
    | 'availableByOrder'
    | 'barterPossible'
    | 'creditAvailable'
    | 'creditRate'
    | 'dealerVerified'
    | 'forParts'
    | 'dealerName'
    | 'dealerLogoUrl'
    | 'dealerAddress'
  >;
  display?: 'all' | 'icons' | 'text';
  className?: string;
}

/** Badges on listing card photos — status text and feature icons can be positioned independently. */
export function ListingImageBadges({ car, display, className }: ListingBadgesProps) {
  const { t } = useI18n();
  const baseHint = listingBadgeHintResolver(t);
  // Both Salon and Sifarişlə stickers show the dealer's logo + name + address in their
  // hover panel when the listing has one (by-order listings are dealer-sourced too) —
  // istifadəçi: "salon logo, ünvan və xırda məlumat yaza hover paneldə, həm sifarişlə həm
  // də salon talonuna hover edəndə". Reading dealerLogoUrl/dealerAddress off the same Car
  // costs no extra query — the lazy-loaded Dealer entity is already triggered by
  // dealerName/dealerVerified above it (see CarResponse.java). Falls back to the plain
  // clock+car / building icon with generic hint text when there's no dealer to show.
  function getDetail(key: ListingBadgeKey): { icons: ReactNode; description: ReactNode } | undefined {
    if (key !== 'hasShowroom' && key !== 'availableByOrder') return undefined;
    const name = car.dealerName?.trim();
    if (!name) return undefined;
    return {
      icons: <DealerLogo url={car.dealerLogoUrl} name={name} className="h-8 w-8 shrink-0 overflow-hidden rounded" />,
      description: (
        <>
          <span className="font-semibold text-gray-900">{name}</span>
          {car.dealerAddress?.trim() ? <span className="block text-gray-500">{car.dealerAddress}</span> : null}
        </>
      ),
    };
  }
  function getHint(key: ListingBadgeKey): string | undefined {
    return baseHint(key);
  }
  return (
    <ListingCardFeatureIcons
      car={car}
      getLabel={listingBadgeLabelResolver(t)}
      getHint={getHint}
      getDetail={getDetail}
      requireVerifiedDealerForShowroom
      display={display}
      className={className}
    />
  );
}

interface DetailBadgesProps {
  car: Pick<
    Car,
    | 'isOfficial'
    | 'hasShowroom'
    | 'vinVerified'
    | 'availableByOrder'
    | 'barterPossible'
    | 'creditAvailable'
    | 'creditRate'
    | 'dealerVerified'
    | 'forParts'
  >;
}

/** Inline badges shown on car detail page header — forParts renders separately, in the
 *  sidebar next to price/contact (see CarDetailView), not mixed in with feature badges.
 *  hasShowroom (Salon) also doesn't render here — a verified salon gets its own info card
 *  (logo/name/address, linked to the salon page) in the sidebar instead of a plain badge
 *  word in the header, see SalonInfoCard in CarDetailView. In-stock official listings
 *  keep Rəsmi; by-order listings show Sifarişlə even when the dealer is official. */
export function ListingDetailBadges({ car }: DetailBadgesProps) {
  const { t } = useI18n();
  return (
    <ListingFeatureBadges
      car={{
        ...car,
        // Official identity lives on the dealer card (SalonInfoCard) rather than
        // a duplicate badge under the price block.
        isOfficial: false,
        hasShowroom: false,
        availableByOrder: false,
        dealerVerified: false,
        barterPossible: false,
        creditAvailable: false,
        creditRate: null,
        forParts: false,
      }}
      getLabel={listingBadgeLabelResolver(t)}
      requireVerifiedDealerForShowroom
    />
  );
}
