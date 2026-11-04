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

  group('by-order delivered price ("Bakı təhvili", 2026-11-03)', () {
    const base = ListingCommercialDetails(
      price: '28200',
      mileage: '0',
      condition: ListingCondition.newVehicle,
      availableByOrder: true,
      customsIncluded: true,
      bakuDeliveryPrice: '12800',
    );

    test('customs = price − delivered price (the source\'s Changan: 6 440 ₼)', () {
      expect(base.bakuDelivery, 12800);
      expect(base.customsFromDelivery, 6440);
      expect(base.bakuDeliveryAbovePrice, isFalse);
      expect(base.isValid, isTrue);
    });

    test('a delivered price above the price makes the form invalid', () {
      final above = base.copyWith(price: '20000');
      expect(above.bakuDeliveryAbovePrice, isTrue);
      expect(above.customsFromDelivery, isNull);
      expect(above.isValid, isFalse);
    });

    test('equal is fine — customs 0', () {
      expect(base.copyWith(price: '21760').customsFromDelivery, 0);
    });

    test('ignored when customs is not in the price, or not by-order, or empty', () {
      expect(base.copyWith(customsIncluded: false).bakuDelivery, isNull);
      expect(base.copyWith(availableByOrder: false).bakuDelivery, isNull);
      expect(base.copyWith(bakuDeliveryPrice: '').bakuDelivery, isNull);
      expect(base.copyWith(customsIncluded: false, price: '1').isValid, isTrue);
    });

    test('survives a draft round trip', () {
      final back = ListingCommercialDetails.fromJson(
        base.copyWith(bakuDeliveryCurrency: ListingCurrency.eur).toJson(),
      );
      expect(back.bakuDeliveryPrice, '12800');
      expect(back.bakuDeliveryCurrency, ListingCurrency.eur);
    });
  });
}
