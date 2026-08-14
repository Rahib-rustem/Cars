import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/features/listings/domain/listing_contact_details.dart';

void main() {
  test('matches backend contact validation boundaries', () {
    expect(
      const ListingContactDetails(
        colorId: 'black',
        colorName: 'Qara',
        contactName: 'Rahib',
        contactPhone: '+994501112233',
        contactEmail: 'business@avtoline.az',
      ).isValid,
      isTrue,
    );
    expect(
      const ListingContactDetails(
        colorId: 'black',
        colorName: 'Qara',
        contactName: 'Rahib',
        contactPhone: '070 834 66 69',
      ).isValid,
      isTrue,
      reason:
          'a natural local-format phone number (spaces, leading 0, no '
          '+994) must validate — this used to fail silently and hide '
          'the submit button for good',
    );
    expect(
      const ListingContactDetails(
        colorId: 'black',
        colorName: 'Qara',
        contactName: 'Rahib',
        contactPhone: '12345',
      ).isValid,
      isFalse,
      reason: 'a genuinely incomplete number is still rejected',
    );
    expect(
      ListingContactDetails(
        colorId: 'black',
        colorName: 'Qara',
        contactName: 'Rahib',
        contactPhone: '+994501112233',
        description: 'x' * 4001,
      ).isValid,
      isFalse,
    );
  });

  test('color is not part of this check — it is required separately, by '
      'ListingFormController.canContinueAppearanceStep and the request '
      'mapper, since it now lives in its own "Görünüş" card earlier in '
      'the flow', () {
    expect(
      const ListingContactDetails(
        contactName: 'Rahib',
        contactPhone: '+994501112233',
      ).isValid,
      isTrue,
    );
  });
}
