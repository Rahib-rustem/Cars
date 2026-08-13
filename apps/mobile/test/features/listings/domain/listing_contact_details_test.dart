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
        contactPhone: '0501112233',
      ).isValid,
      isFalse,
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
}
