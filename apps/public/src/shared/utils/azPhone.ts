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
