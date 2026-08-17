import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_option.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_vehicle_selection.dart';

void main() {
  test('updateEngineSize and updateHorsepower set only their own field', () {
    const selection = ListingVehicleSelection(
      categoryName: 'SUV',
      fuelTypeName: 'Benzin',
    );

    final updated = selection
        .updateEngineSize('2.5')
        .updateHorsepower('249');

    expect(updated.engineSize, '2.5');
    expect(updated.horsepower, '249');
    expect(updated.categoryName, 'SUV');
    expect(updated.fuelTypeName, 'Benzin');
  });

  test(
    'engineSize and horsepower survive every select* cascade step — free '
    'entry, never reset by an earlier catalog field changing',
    () {
      final selection = const ListingVehicleSelection(
        engineSize: '2.0',
        horsepower: '150',
      );

      final afterCascade = selection
          .selectCategory(const ListingCatalogOption(id: 'suv', name: 'SUV'))
          .selectGeneration(
            const ListingCatalogOption(id: 'g1', name: 'Nəsil 1'),
          )
          .selectFuelType(
            const ListingCatalogOption(id: 'petrol', name: 'Benzin'),
          )
          .selectGear(const ListingCatalogOption(id: 'awd', name: 'Tam'))
          .selectTransmission(
            const ListingCatalogOption(id: 'at', name: 'Avtomat'),
          )
          .selectModification(
            const ListingCatalogOption(id: 'mod1', name: '2.0 AT'),
          );

      expect(afterCascade.engineSize, '2.0');
      expect(afterCascade.horsepower, '150');
    },
  );

  test('toJson/fromJson round-trips engineSize and horsepower', () {
    const selection = ListingVehicleSelection(
      engineSize: '3.0',
      horsepower: '340',
    );

    final restored = ListingVehicleSelection.fromJson(selection.toJson());

    expect(restored.engineSize, '3.0');
    expect(restored.horsepower, '340');
  });

  test('fromJson defaults to empty strings when absent', () {
    final restored = ListingVehicleSelection.fromJson(const {});

    expect(restored.engineSize, '');
    expect(restored.horsepower, '');
  });
}
