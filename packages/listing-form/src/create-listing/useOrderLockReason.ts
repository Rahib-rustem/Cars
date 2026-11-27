'use client';

import type { TranslationKey } from '@cars/shared/i18n';
import { useListingFormI18n } from '../env/ListingFormEnv';
import { orderListingMissingFields, type ListingFormState, type OrderListingField } from './listingFormSchema';

const FIELD_KEYS: Record<OrderListingField, TranslationKey> = {
  year: 'listing.orderCosts.field.year',
  fuelType: 'listing.orderCosts.field.fuelType',
  engineSize: 'listing.orderCosts.field.engineSize',
  price: 'listing.orderCosts.field.price',
};

/** "year, engine size" — the customs-calculator fields still missing, in the user's language. */
export function useMissingOrderFieldsText(
  form: Pick<ListingFormState, 'year' | 'fuelType' | 'engineSize' | 'price'>,
): string | null {
  const { t } = useListingFormI18n();
  const missing = orderListingMissingFields(form);
  return missing.length > 0 ? missing.map((f) => t(FIELD_KEYS[f])).join(', ') : null;
}

/**
 * Why Sifarişlə can't be ticked yet: every by-order listing shows a customs estimate, so the
 * fields the government calculator needs must be filled first. Null when it can be ticked.
 */
export function useOrderLockReason(
  form: Pick<ListingFormState, 'year' | 'fuelType' | 'engineSize' | 'price'>,
): string | null {
  const { t } = useListingFormI18n();
  const fields = useMissingOrderFieldsText(form);
  if (!fields) return null;
  // The usual case (vehicle step already done): only the price is left — say it plainly.
  const missing = orderListingMissingFields(form);
  if (missing.length === 1 && missing[0] === 'price') return t('listing.orderCosts.disabledHint.price');
  return t('listing.orderCosts.disabledHint', { fields });
}
