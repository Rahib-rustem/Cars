/// Normalizes an Azerbaijani mobile number to E.164 (+994XXXXXXXXX), the
/// exact same algorithm as web's `normalizeAzPhone` (apps/public/src/shared/utils/azPhone.ts)
/// — matching it precisely matters here, not just producing "a" valid
/// format: the backend does zero phone normalization of its own
/// (`OtpService.verifyOtp` does an exact-string `findByPhone`), so the two
/// clients disagreeing on format (e.g. dropping the leading "+") silently
/// creates a second, unrelated account instead of matching the caller's
/// real one — this happened for a real dealer account during testing.
///
/// Returns '' when the input can't be resolved to exactly 9 local digits.
String normalizeAzPhone(String raw) {
  var digits = raw.replaceAll(RegExp(r'\D'), '');
  if (digits.startsWith('994')) digits = digits.substring(3);
  if (digits.startsWith('0')) digits = digits.substring(1);
  if (digits.length > 9) digits = digits.substring(0, 9);
  return digits.length == 9 ? '+994$digits' : '';
}
