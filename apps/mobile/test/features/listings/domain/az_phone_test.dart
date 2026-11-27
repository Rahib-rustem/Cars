import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/features/listings/domain/az_phone.dart';

void main() {
  group('normalizeAzPhone', () {
    test('accepts every natural way a user might type a local number', () {
      const expected = '+994708346669';
      expect(normalizeAzPhone('070 834 66 69'), expected);
      expect(normalizeAzPhone('0708346669'), expected);
      expect(normalizeAzPhone('708346669'), expected);
      expect(normalizeAzPhone('+994708346669'), expected);
      expect(normalizeAzPhone('994708346669'), expected);
      expect(normalizeAzPhone('+994 70 834 66 69'), expected);
    });

    test('returns empty for anything with fewer than 9 significant digits', () {
      expect(normalizeAzPhone('12345'), '');
      expect(normalizeAzPhone(''), '');
      expect(normalizeAzPhone('+994'), '');
    });

    test(
      'an over-long input is truncated to the first 9 significant digits',
      () {
        expect(normalizeAzPhone('0708346669999'), '+994708346669');
      },
    );
  });

  group('parseAzPhoneInput', () {
    test('keeps a partial number partial, still prefixed with +994', () {
      expect(parseAzPhoneInput('070'), '+99470');
      expect(parseAzPhoneInput('07'), '+9947');
    });

    test('returns empty only for genuinely empty input', () {
      expect(parseAzPhoneInput(''), '');
      expect(parseAzPhoneInput('abc'), '');
    });
  });

  // R7 (2026-11-26): any 9 digits used to pass — 011…, 000… included.
  group('isAzContactPhone', () {
    test('accepts every mobile code', () {
      for (final code in ['10', '50', '51', '55', '60', '70', '77', '99']) {
        expect(isAzContactPhone('0$code 123 45 67'), isTrue, reason: code);
      }
    });

    test('accepts city lines (Baku, Sumqayıt, regions, Nakhchivan)', () {
      for (final raw in ['012 345 67 89', '018 345 67 89', '022 256 12 34', '026 123 45 67', '036 545 12 34']) {
        expect(isAzContactPhone(raw), isTrue, reason: raw);
      }
    });

    test('refuses codes that are not issued', () {
      for (final raw in ['011 123 45 67', '000 000 00 00', '088 123 45 67', '040 123 45 67', '027 123 45 67']) {
        expect(isAzContactPhone(raw), isFalse, reason: raw);
      }
    });

    test('reads every spelling, refuses an incomplete number', () {
      expect(isAzContactPhone('+994501234567'), isTrue);
      expect(isAzContactPhone('994 50 123 45 67'), isTrue);
      expect(isAzContactPhone('050 123 45'), isFalse);
    });

    test('keeps the same 18 codes as web and the backend', () {
      expect(azContactPhoneCodes.length, 18);
    });
  });
}
