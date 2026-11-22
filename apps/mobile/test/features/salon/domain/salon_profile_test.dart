import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/features/salon/domain/salon_profile.dart';

void main() {
  const publishable = SalonProfile(
    companyName: 'Berlin Avto Test',
    phone: '+994501234567',
    description: 'Etibarlı avtosalon.',
    addresses: ['Bakı, Nərimanov'],
    city: 'Bakı',
    workingHours: '09:00 - 18:00',
  );

  group('isPublishable', () {
    test('is true with just a company name and a phone', () {
      expect(publishable.isPublishable, isTrue);
    });

    test('the salon phone is optional — the sign-in phone stands in for it', () {
      expect(const SalonProfile(companyName: 'Berlin Avto Test').isPublishable, isTrue);
    });

    test('a company name is required', () {
      expect(const SalonProfile(companyName: '  ', phone: '+994501234567').isPublishable, isFalse);
    });

    test(
      'logo and cover are not required — same minimal gate as backend requirePublishable()',
      () {
        expect(publishable.logoUrl, isNull);
        expect(publishable.coverPhotoUrls, isEmpty);
        expect(publishable.isPublishable, isTrue);
      },
    );

    test('taxId is not required', () {
      const withTaxId = SalonProfile(
        companyName: 'Berlin Avto Test',
        phone: '+994501234567',
        taxId: '1234567890',
      );
      expect(withTaxId.isPublishable, isTrue);
    });

    test('address, city, hours and description are not required', () {
      expect(
        const SalonProfile(
          companyName: 'Berlin Avto Test',
          phone: '+994501234567',
        ).isPublishable,
        isTrue,
      );
    });

    test('is false when companyName is missing', () {
      expect(const SalonProfile(phone: '+994501234567').isPublishable, isFalse);
    });

    test('is false with neither companyName nor phone', () {
      expect(const SalonProfile().isPublishable, isFalse);
    });

    test('tagline is optional and does not affect publishability', () {
      expect(
        const SalonProfile(
          companyName: 'x',
          phone: '+994501234567',
          tagline: 'Lizing',
        ).isPublishable,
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
