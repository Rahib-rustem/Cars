import type { ListingBadgeValues } from '@cars/shared/listing-badges';
import type { ListingFormState } from './listingFormSchema';

/**
 * The listing-badge picker's values for this form. `vinVerified` is always off — the server never
 * takes it from a client (CarService keeps the admin/system flag). `creditRate` is shown only where
 * the app allows it (the admin panel).
 *
 * @param form - Current form state.
 * @returns The picker's `value`.
 *
 * @example
 * <ListingBadgePicker value={badgeValuesFromForm(form)} … />
 */
export function badgeValuesFromForm(form: ListingFormState): ListingBadgeValues {
  return {
    isOfficial: form.isOfficial,
    hasShowroom: form.hasShowroom,
    vinVerified: false,
    availableByOrder: form.availableByOrder,
    barterPossible: form.barterPossible,
    creditAvailable: form.creditAvailable,
    creditRate: form.creditRate.trim() ? Number(form.creditRate) : null,
  };
}

/**
 * Turns a picker change into a form patch. Before 2026-11-25 both pickers dropped `creditRate`
 * and forced `vinVerified: false` inline; that stays, except the admin panel now keeps the rate.
 *
 * @param patch - What the picker changed.
 * @param allowCreditRate - `env.allowCreditRate`.
 * @returns The form patch.
 *
 * @example
 * badgePatchToForm({ creditRate: 12 }, true);  // { vinVerified: false, creditRate: '12' }
 * badgePatchToForm({ creditRate: 12 }, false); // { vinVerified: false }
 */
export function badgePatchToForm(
  patch: Partial<ListingBadgeValues>,
  allowCreditRate: boolean,
): Partial<ListingFormState> {
  const { creditRate, vinVerified: _ignored, ...rest } = patch;
  return {
    ...(rest as Partial<ListingFormState>),
    vinVerified: false,
    ...(allowCreditRate && creditRate !== undefined
      ? { creditRate: creditRate == null ? '' : String(creditRate) }
      : {}),
  };
}
