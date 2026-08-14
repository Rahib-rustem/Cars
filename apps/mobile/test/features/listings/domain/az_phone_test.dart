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
}
