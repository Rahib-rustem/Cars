import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/core/phone/az_phone.dart';

/// This must match web's normalizeAzPhone (apps/public/src/shared/utils/azPhone.ts)
/// exactly — a divergent normalization here doesn't just format things
/// differently, it makes the two clients send different phone strings to
/// an OTP backend that does zero normalization of its own, silently
/// creating a second, unrelated account for the same real phone number
/// (confirmed against a real dealer account: web login matched the
/// existing DEALER user by "+994XXXXXXXXX", mobile login without the
/// leading "+" created a brand new blank BUYER user instead).
void main() {
  test('a bare 9-digit number gets the +994 prefix added', () {
    expect(normalizeAzPhone('501234567'), '+994501234567');
  });

  test('already-canonical +994XXXXXXXXX is returned unchanged', () {
    expect(normalizeAzPhone('+994501234567'), '+994501234567');
  });

  test(
    'the country code without a leading "+" — the exact input that '
    'created the duplicate account — still normalizes correctly',
    () {
      expect(normalizeAzPhone('994501234567'), '+994501234567');
    },
  );

  test('a local trunk-prefixed number (0XX...) drops the leading 0', () {
    expect(normalizeAzPhone('0501234567'), '+994501234567');
  });

  test('spaces, parens and dashes are stripped regardless of position', () {
    expect(normalizeAzPhone('+994 (50) 123-45-67'), '+994501234567');
    expect(normalizeAzPhone('050 123 45 67'), '+994501234567');
  });

  test('fewer than 9 local digits is unresolvable — returns empty', () {
    expect(normalizeAzPhone('12345'), '');
    expect(normalizeAzPhone(''), '');
  });

  test('extra trailing digits beyond 9 are truncated, not rejected', () {
    // Mirrors web's `.slice(0, 9)` — deliberately lenient about trailing
    // noise the same way web is, so the two stay byte-for-byte identical.
    expect(normalizeAzPhone('+9945012345678899'), '+994501234567');
  });

  test('non-digit-only garbage with no usable digits returns empty', () {
    expect(normalizeAzPhone('abc'), '');
  });
}
