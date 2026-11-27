/**
 * The two-digit codes a listing's contact number may start with (after +994): mobile 10/50/51
 * Azercell, 55/99 Bakcell, 70/77 Nar, 60 Naxtel; fixed 12 Baku, 18 Sumqayıt, 20–26 regions,
 * 36 Nakhchivan. Same list as the backend's ValidationPatterns.AZ_CONTACT_PHONE and the app's
 * az_phone.dart. Before 2026-11-26 any 9 digits passed (R7).
 */
export const AZ_CONTACT_PHONE_CODES = [
  '10', '50', '51', '55', '60', '70', '77', '99',
  '12', '18', '20', '21', '22', '23', '24', '25', '26', '36',
] as const;

/**
 * Whether a number is a real Azerbaijani mobile or city line, in any spelling a seller types.
 *
 * @param raw the field value (+994…, 0…, spaces allowed)
 * @returns true for a complete number with a known code
 * @example isAzContactPhone('050 123 45 67') // true
 * @example isAzContactPhone('012 345 67 89') // true (Baku)
 * @example isAzContactPhone('011 123 45 67') // false
 */
export function isAzContactPhone(raw: string): boolean {
  const e164 = normalizeAzPhone(raw);
  return Boolean(e164) && (AZ_CONTACT_PHONE_CODES as readonly string[]).includes(e164.slice(4, 6));
}

/** Normalize AZ mobile to E.164 (+994XXXXXXXXX); incomplete → ''. */
export function normalizeAzPhone(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('994')) digits = digits.slice(3);
  if (digits.startsWith('0')) digits = digits.slice(1);
  digits = digits.slice(0, 9);
  return digits.length === 9 ? `+994${digits}` : '';
}

/** Display as 050 123 45 67 while typing (no country chrome). */
export function formatAzPhoneDisplay(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('994')) digits = digits.slice(3);
  if (digits.startsWith('0')) digits = digits.slice(1);
  digits = digits.slice(0, 9);
  if (!digits) return '';
  const local = `0${digits}`;
  const parts = [local.slice(0, 3), local.slice(3, 6), local.slice(6, 8), local.slice(8, 10)];
  return parts.filter(Boolean).join(' ');
}

/** Persist partial/complete number as +994… for form/API state. */
export function parseAzPhoneInput(raw: string): string {
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('994')) digits = digits.slice(3);
  if (digits.startsWith('0')) digits = digits.slice(1);
  digits = digits.slice(0, 9);
  return digits ? `+994${digits}` : '';
}
