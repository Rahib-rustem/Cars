/// Mirrors web's `apps/public/src/shared/utils/azPhone.ts` exactly: a
/// user typing a phone number in any natural local form (with spaces, a
/// leading 0, a leading 994, or already as +994…) must still validate.
/// Before this, the contact phone field only accepted the one exact
/// `+994XXXXXXXXX` string with no punctuation — any natural local input
/// silently failed validation forever, with no visible error, which hid
/// the submit button at the bottom of the form for good.
library;

/// Strips everything down to the trailing 9 significant digits,
/// regardless of how the country/trunk prefix was typed.
String _significantDigits(String raw) {
  var digits = raw.replaceAll(RegExp(r'\D'), '');
  if (digits.startsWith('994')) digits = digits.substring(3);
  if (digits.startsWith('0')) digits = digits.substring(1);
  if (digits.length > 9) digits = digits.substring(0, 9);
  return digits;
}

/// Normalizes a phone number to E.164 (`+994XXXXXXXXX`); returns an empty
/// string for anything incomplete (fewer than 9 significant digits).
String normalizeAzPhone(String raw) {
  final digits = _significantDigits(raw);
  return digits.length == 9 ? '+994$digits' : '';
}

/// Persists a partial/complete number as `+994…` for form/API state,
/// same as web's `parseAzPhoneInput` — used on every keystroke so the
/// stored value survives however the user chooses to type it.
String parseAzPhoneInput(String raw) {
  final digits = _significantDigits(raw);
  return digits.isEmpty ? '' : '+994$digits';
}

/// The two-digit codes a listing's contact number may start with (after
/// +994): mobile 10/50/51 Azercell, 55/99 Bakcell, 70/77 Nar, 60 Naxtel;
/// fixed 12 Baku, 18 Sumqayıt, 20–26 regions, 36 Nakhchivan. Same list as
/// web's `AZ_CONTACT_PHONE_CODES` and the backend's
/// `ValidationPatterns.AZ_CONTACT_PHONE`. Before 2026-11-26 any 9 digits
/// passed (R7).
const azContactPhoneCodes = <String>{
  '10', '50', '51', '55', '60', '70', '77', '99',
  '12', '18', '20', '21', '22', '23', '24', '25', '26', '36',
};

/// Whether [raw] is a real Azerbaijani mobile or city line, in any spelling
/// a seller types (`050 123 45 67`, `012 345 67 89`, `+994…`).
bool isAzContactPhone(String raw) {
  final e164 = normalizeAzPhone(raw);
  return e164.isNotEmpty && azContactPhoneCodes.contains(e164.substring(4, 6));
}
