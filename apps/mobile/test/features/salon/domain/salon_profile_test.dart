import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/features/salon/domain/salon_profile.dart';

void main() {
  const complete = SalonProfile(
    companyName: 'Berlin Avto Test',
    description: 'Etibarlı avtosalon.',
    logoUrl: 'https://cdn/logo.png',
    coverPhotoUrls: ['https://cdn/cover.jpg'],
    addresses: ['Bakı, Nərimanov'],
    city: 'Bakı',
    workingHours: '09:00 - 18:00',
  );

  group('isComplete', () {
    test('is true once every required field is present', () {
      expect(complete.isComplete, isTrue);
    });

    test('taxId is not required for completeness', () {
      const withoutTaxId = complete;
      const withTaxId = SalonProfile(
        companyName: 'Berlin Avto Test',
        description: 'Etibarlı avtosalon.',
        logoUrl: 'https://cdn/logo.png',
        coverPhotoUrls: ['https://cdn/cover.jpg'],
        addresses: ['Bakı, Nərimanov'],
        city: 'Bakı',
        workingHours: '09:00 - 18:00',
        taxId: '1234567890',
      );
      expect(withoutTaxId.isComplete, isTrue);
      expect(withTaxId.isComplete, isTrue);
    });

    test('phone and whatsapp are not required, matching the backend', () {
      expect(complete.phone, isNull);
      expect(complete.whatsapp, isNull);
      expect(complete.isComplete, isTrue);
    });

    test('is false when companyName is missing', () {
      expect(
        const SalonProfile(
          description: 'x',
          logoUrl: 'x',
          coverPhotoUrls: ['x'],
          addresses: ['x'],
          city: 'x',
          workingHours: 'x',
        ).isComplete,
        isFalse,
      );
    });

    test('is false with only a company name', () {
      expect(const SalonProfile(companyName: 'x').isComplete, isFalse);
    });

    test('is false when logo or cover is missing', () {
      expect(
        const SalonProfile(
          companyName: 'x',
          logoUrl: 'https://cdn/logo.png',
        ).isComplete,
        isFalse,
      );
      expect(
        const SalonProfile(
          companyName: 'x',
          coverPhotoUrls: ['https://cdn/cover.jpg'],
        ).isComplete,
        isFalse,
      );
    });

    test('tagline is optional and does not affect completeness', () {
      expect(
        const SalonProfile(
          companyName: 'x',
          logoUrl: 'https://cdn/logo.png',
          coverPhotoUrls: ['https://cdn/cover.jpg'],
          tagline: 'Lizing',
        ).isComplete,
        isTrue,
      );
    });
  });

  group('hasValidEmail', () {
    test('an empty email is valid — it is optional', () {
      expect(const SalonProfile().hasValidEmail, isTrue);
    });

    test('a well-formed email is valid', () {
      expect(
        const SalonProfile(email: 'salon@example.com').hasValidEmail,
        isTrue,
      );
    });

    test('a malformed email is invalid', () {
      expect(const SalonProfile(email: 'not-an-email').hasValidEmail, isFalse);
    });
  });
}
