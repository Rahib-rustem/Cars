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

  test('updateBatteryCapacity sets only its own field', () {
    const selection = ListingVehicleSelection(
      categoryName: 'SUV',
      fuelTypeName: 'Elektro',
      engineSize: '',
      horsepower: '320',
    );

    final updated = selection.updateBatteryCapacity('75.5');

    expect(updated.batteryCapacity, '75.5');
    expect(updated.horsepower, '320');
    expect(updated.categoryName, 'SUV');
    expect(updated.fuelTypeName, 'Elektro');
  });

  test('engineSize, horsepower, batteryCapacity and seats survive '
      'every select* cascade step — free entry/manual pick, never reset by '
      'an earlier catalog field changing; doors come only from the picked '
      'modification, as on the source', () {
    final selection = const ListingVehicleSelection(
      engineSize: '2.0',
      horsepower: '150',
      batteryCapacity: '75.5',
      doors: '4',
      seats: '5',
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
    expect(afterCascade.batteryCapacity, '75.5');
    expect(afterCascade.doors, '');
    expect(afterCascade.seats, '5');
  });

  test('picking a modification with real spec data auto-fills engine size, '
      'horsepower, doors and seats — matches web\'s ModificationPicker.'
      'onChange, instead of always requiring the user to type/pick them '
      'by hand', () {
    const selection = ListingVehicleSelection();

    final withModification = selection.selectModification(
      const ListingCatalogOption(
        id: 'mod1',
        name: '2.0 T AT 249 a.g.',
        engineCapacityLiters: 2.0,
        powerHp: 249,
        doors: 4,
        seats: 5,
      ),
    );

    expect(withModification.engineSize, '2');
    expect(withModification.horsepower, '249');
    expect(withModification.doors, '4');
    expect(withModification.seats, '5');
  });

  // Source form parity (2026-10-24): the source offers some modifications
  // with more than one seat count (Palisade 3.5: 7 or 8) and asks the seller.
  test('a modification the source offers with several seat counts leaves '
      'seats empty for the seller to pick — never guesses the first', () {
    const selection = ListingVehicleSelection(seats: '5');

    final withModification = selection.selectModification(
      const ListingCatalogOption(
        id: '32607',
        name: '3.5 l / 277 a.g.',
        seats: 7,
        seatsOptions: [7, 8],
      ),
    );

    expect(withModification.seats, '');
  });

  test('a modification with exactly one seat option fills it in', () {
    const selection = ListingVehicleSelection();

    final withModification = selection.selectModification(
      const ListingCatalogOption(
        id: '81602',
        name: '2.5 l / 165.0 kWh / 334 a.g.',
        seats: 8,
        seatsOptions: [8],
      ),
    );

    expect(withModification.seats, '8');
  });

  test(
    'seatChoices: the source list, else the single seats value, else none',
    () {
      expect(
        const ListingCatalogOption(
          id: 'a',
          name: 'a',
          seats: 7,
          seatsOptions: [7, 8],
        ).seatChoices,
        [7, 8],
      );
      expect(
        const ListingCatalogOption(id: 'b', name: 'b', seats: 5).seatChoices,
        [5],
      );
      expect(
        const ListingCatalogOption(id: 'c', name: 'c').seatChoices,
        isEmpty,
      );
    },
  );

  test('a modification with a fractional engine size formats with one '
      'decimal place, same as web', () {
    const selection = ListingVehicleSelection();

    final withModification = selection.selectModification(
      const ListingCatalogOption(
        id: 'mod2',
        name: '2.5 Hybrid',
        engineCapacityLiters: 2.5,
      ),
    );

    expect(withModification.engineSize, '2.5');
  });

  test('a modification\'s auto-filled spec overrides whatever the user had '
      'already typed — matches web, which always trusts the picked trim\'s '
      'own data over an earlier free-entry guess', () {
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
  });

  test('a modification with no structured spec data at all leaves a '
      'previously-typed/picked engine size/horsepower/seats alone; doors come '
      'only from the modification, as on the source', () {
    const selection = ListingVehicleSelection(
      engineSize: '1.6',
      horsepower: '120',
      doors: '4',
      seats: '5',
    );

    final withModification = selection.selectModification(
      const ListingCatalogOption(id: 'mod4', name: 'Baza'),
    );

    expect(withModification.engineSize, '1.6');
    expect(withModification.horsepower, '120');
    expect(withModification.doors, '');
    expect(withModification.seats, '5');
  });

  test('explicitly clearing the modification (value == null) also clears the '
      'engine size/horsepower/doors it auto-filled — unlike switching to a '
      'spec-less modification, there is no trim left to justify keeping '
      'them, and leaving them behind made mobile\'s free-entry engine/hp '
      'boxes render as an editable input that already had a value in it', () {
    final withModification = const ListingVehicleSelection().selectModification(
      const ListingCatalogOption(
        id: 'mod1',
        name: '2.0 T AT 249 a.g.',
        engineCapacityLiters: 2.0,
        powerHp: 249,
        doors: 4,
        seats: 5,
      ),
    );
    expect(withModification.engineSize, '2');
    expect(withModification.horsepower, '249');
    expect(withModification.doors, '4');

    final cleared = withModification.selectModification(null);

    expect(cleared.modificationId, isNull);
    expect(cleared.engineSize, isEmpty);
    expect(cleared.horsepower, isEmpty);
    expect(cleared.doors, isEmpty);
    // Seats keeps its own always-available picker (selectSeats) — not
    // tied exclusively to the modification, so it survives the clear.
    expect(cleared.seats, '5');
  });

  test(
    'clearing the modification does not resurrect an engine size/horsepower '
    'the user had typed by hand before ever picking one — the clear always '
    'means "nothing confirmed right now", never "go back to my old guess"',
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

      final cleared = withModification.selectModification(null);

      expect(cleared.engineSize, isEmpty);
      expect(cleared.horsepower, isEmpty);
    },
  );

  test(
    'selectSeats sets only the seats field, from the option\'s name — a '
    'manual pick, independent of any modification, matching web\'s own '
    'seats picker staying available alongside the modification auto-fill',
    () {
      const selection = ListingVehicleSelection(
        categoryName: 'SUV',
        engineSize: '2.0',
      );

      final withSeats = selection.selectSeats(
        const ListingCatalogOption(id: '7', name: '7'),
      );
      expect(withSeats.seats, '7');
      expect(withSeats.categoryName, 'SUV');
      expect(withSeats.engineSize, '2.0');

      final cleared = withSeats.selectSeats(null);
      expect(cleared.seats, '');
    },
  );

  test('toJson/fromJson round-trips engineSize, horsepower, batteryCapacity, '
      'doors and seats', () {
    const selection = ListingVehicleSelection(
      engineSize: '3.0',
      horsepower: '340',
      batteryCapacity: '100',
      doors: '2',
      seats: '4',
    );

    final restored = ListingVehicleSelection.fromJson(selection.toJson());

    expect(restored.engineSize, '3.0');
    expect(restored.horsepower, '340');
    expect(restored.batteryCapacity, '100');
    expect(restored.doors, '2');
    expect(restored.seats, '4');
  });

  test('fromJson defaults to empty strings when absent', () {
    final restored = ListingVehicleSelection.fromJson(const {});

    expect(restored.engineSize, '');
    expect(restored.horsepower, '');
    expect(restored.batteryCapacity, '');
    expect(restored.doors, '');
    expect(restored.seats, '');
  });
}
