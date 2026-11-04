import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/features/listings/domain/listing_commercial_details.dart';

void main() {
  test('matches backend price mileage and condition boundaries', () {
    expect(
      const ListingCommercialDetails(
        price: '0.01',
        mileage: '0',
        condition: ListingCondition.newVehicle,
      ).isValid,
      isTrue,
    );
    expect(
      const ListingCommercialDetails(
        price: '0',
        mileage: '0',
        condition: ListingCondition.used,
      ).isValid,
      isFalse,
    );
    expect(
      const ListingCommercialDetails(
        price: '100',
        mileage: '-1',
        condition: ListingCondition.used,
      ).isValid,
      isFalse,
    );
  });

  test(
    'barterPossible and creditAvailable round-trip through copyWith and json',
    () {
      const original = ListingCommercialDetails(
        barterPossible: true,
        creditAvailable: true,
      );
      final copy = original.copyWith(barterPossible: false);
      expect(copy.barterPossible, isFalse);
      expect(copy.creditAvailable, isTrue);

      final restored = ListingCommercialDetails.fromJson(original.toJson());
      expect(restored.barterPossible, isTrue);
      expect(restored.creditAvailable, isTrue);
    },
  );

  test(
    'by-order needs nothing beyond the price — customs is computed (2026-11-04)',
    () {
      const byOrder = ListingCommercialDetails(
        price: '27000',
        currency: ListingCurrency.usd,
        mileage: '0',
        condition: ListingCondition.newVehicle,
        availableByOrder: true,
      );
      expect(byOrder.isValid, isTrue);
      expect(byOrder.customsOrigin, ListingCustomsOrigin.other);
      final back = ListingCommercialDetails.fromJson(
        byOrder
            .copyWith(customsOrigin: ListingCustomsOrigin.freeTrade)
            .toJson(),
      );
      expect(back.availableByOrder, isTrue);
      expect(back.customsOrigin, ListingCustomsOrigin.freeTrade);
      expect(byOrder.toJson().containsKey('customsIncluded'), isFalse);
    },
  );
}
