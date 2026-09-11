import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_option.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_vehicle_selection.dart';

void main() {
  test('updateEngineSize and updateHorsepower set only their own field', () {
    const selection = ListingVehicleSelection(
      categoryName: 'SUV',
      fuelTypeName: 'Benzin',
    );

    final updated = selection.updateEngineSize('2.5').updateHorsepower('249');

    expect(updated.engineSize, '2.5');
    expect(updated.horsepower, '249');
    expect(updated.categoryName, 'SUV');
    expect(updated.fuelTypeName, 'Benzin');
  });

  test('engineSize and horsepower survive every select* cascade step — free '
      'entry, never reset by an earlier catalog field changing', () {
    final selection = const ListingVehicleSelection(
      engineSize: '2.0',
      horsepower: '150',
    );

    final afterCascade = selection
        .selectCategory(const ListingCatalogOption(id: 'suv', name: 'SUV'))
        .selectGeneration(const ListingCatalogOption(id: 'g1', name: 'Nəsil 1'))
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
  });

  test(
    'picking a modification with real spec data auto-fills engine size '
    'and horsepower — matches web\'s ModificationPicker.onChange, instead '
    'of always requiring the user to type them by hand',
    () {
      const selection = ListingVehicleSelection();

      final withModification = selection.selectModification(
        const ListingCatalogOption(
          id: 'mod1',
          name: '2.0 T AT 249 a.g.',
          engineCapacityLiters: 2.0,
          powerHp: 249,
        ),
      );

      expect(withModification.engineSize, '2');
      expect(withModification.horsepower, '249');
    },
  );

  test(
    'a modification with a fractional engine size formats with one '
    'decimal place, same as web',
    () {
      const selection = ListingVehicleSelection();

      final withModification = selection.selectModification(
        const ListingCatalogOption(
          id: 'mod2',
          name: '2.5 Hybrid',
          engineCapacityLiters: 2.5,
        ),
      );

      expect(withModification.engineSize, '2.5');
    },
  );

  test(
    'a modification\'s auto-filled spec overrides whatever the user had '
    'already typed — matches web, which always trusts the picked trim\'s '
    'own data over an earlier free-entry guess',
    () {
      const selection = ListingVehicleSelection(
        engineSize: '1.6',
        horsepower: '120',
      );

      final withModification = selection.selectModification(
        const ListingCatalogOption(
          id: 'mod3',
          name: '3.0 AT',
          engineCapacityLiters: 3.0,
          powerHp: 300,
        ),
      );

      expect(withModification.engineSize, '3');
      expect(withModification.horsepower, '300');
    },
  );

  test(
    'a modification with no structured spec data at all leaves a '
    'previously-typed engine size/horsepower alone',
    () {
      const selection = ListingVehicleSelection(
        engineSize: '1.6',
        horsepower: '120',
      );

      final withModification = selection.selectModification(
        const ListingCatalogOption(id: 'mod4', name: 'Baza'),
      );

      expect(withModification.engineSize, '1.6');
      expect(withModification.horsepower, '120');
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
