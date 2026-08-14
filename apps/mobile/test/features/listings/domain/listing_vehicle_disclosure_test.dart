import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/features/listings/domain/listing_vehicle_disclosure.dart';

void main() {
  group('isVinValid', () {
    test('an empty VIN is valid — it is optional', () {
      expect(const ListingVehicleDisclosure().isVinValid, isTrue);
    });

    test('a 17-character VIN using only the allowed alphabet is valid', () {
      expect(
        const ListingVehicleDisclosure(vin: 'WBABA91060AL12345').isVinValid,
        isTrue,
      );
    });

    test('anything other than exactly 17 characters is invalid', () {
      expect(
        const ListingVehicleDisclosure(vin: 'TOOSHORT').isVinValid,
        isFalse,
      );
      expect(
        const ListingVehicleDisclosure(vin: 'WBABA91060AL123456789').isVinValid,
        isFalse,
      );
    });

    test('I, O and Q are never valid VIN characters', () {
      expect(
        const ListingVehicleDisclosure(vin: 'IBABA91060AL12345').isVinValid,
        isFalse,
      );
      expect(
        const ListingVehicleDisclosure(vin: 'OBABA91060AL12345').isVinValid,
        isFalse,
      );
      expect(
        const ListingVehicleDisclosure(vin: 'QBABA91060AL12345').isVinValid,
        isFalse,
      );
    });
  });

  group('toggleExtra', () {
    test('adds an id that is not yet selected', () {
      final result = const ListingVehicleDisclosure().toggleExtra('abs');
      expect(result.extraIds, ['abs']);
    });

    test('removes an id that is already selected, leaving the rest', () {
      final result = const ListingVehicleDisclosure(
        extraIds: ['abs', 'kondisioner'],
      ).toggleExtra('abs');
      expect(result.extraIds, ['kondisioner']);
    });
  });

  test('copyWith clearMarket resets both market fields together', () {
    const withMarket = ListingVehicleDisclosure(
      marketId: '2',
      marketName: 'Avropa',
    );
    final cleared = withMarket.copyWith(clearMarket: true);
    expect(cleared.marketId, isNull);
    expect(cleared.marketName, isNull);
  });

  test('toJson/fromJson round-trips every field', () {
    const original = ListingVehicleDisclosure(
      marketId: '4',
      marketName: 'Yaponiya',
      extraIds: ['abs', 'lyuk'],
      hasHit: true,
      painted: true,
      forParts: false,
      vin: 'WBABA91060AL12345',
    );

    final restored = ListingVehicleDisclosure.fromJson(original.toJson());

    expect(restored.marketId, original.marketId);
    expect(restored.marketName, original.marketName);
    expect(restored.extraIds, original.extraIds);
    expect(restored.hasHit, original.hasHit);
    expect(restored.painted, original.painted);
    expect(restored.forParts, original.forParts);
    expect(restored.vin, original.vin);
  });

  test('fromJson defaults gracefully on an empty map', () {
    final restored = ListingVehicleDisclosure.fromJson(const {});
    expect(restored.marketId, isNull);
    expect(restored.extraIds, isEmpty);
    expect(restored.hasHit, isFalse);
    expect(restored.vin, '');
  });
}
