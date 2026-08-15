import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_option.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_draft.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_vehicle_selection.dart';

void main() {
  const bmw = ListingCatalogOption(id: 'bmw', name: 'BMW');
  const x5 = ListingCatalogOption(id: 'x5', name: 'X5');

  ListingDraft filledDraft() => const ListingDraft()
      .selectMake(bmw)
      .selectModel(x5)
      .copyWith(
        year: 2021,
        vehicle: const ListingVehicleSelection(
          categoryId: 'suv',
          categoryName: 'SUV',
          generationId: 'g05',
          fuelTypeId: 'petrol',
        ),
      );

  test('clearing the make also clears year and the whole vehicle cascade', () {
    final cleared = filledDraft().selectMake(null);

    expect(cleared.makeId, isNull);
    expect(cleared.modelId, isNull);
    expect(cleared.year, isNull);
    expect(cleared.vehicle.categoryId, isNull);
    expect(cleared.vehicle.generationId, isNull);
    expect(cleared.vehicle.fuelTypeId, isNull);
  });

  test(
    're-picking a make after clearing it starts the year/cascade fresh '
    'instead of resurrecting the previous pick',
    () {
      // Exactly the reported bug: make → model → year → cascade, clear
      // the make, then pick the *same* make again — nothing from the
      // earlier pass should still be sitting in the draft, since none of
      // it necessarily still applies (a re-fetched profile could easily
      // have a different year list, different generations, etc.).
      final reselected = filledDraft().selectMake(null).selectMake(bmw);

      expect(reselected.makeId, 'bmw');
      expect(reselected.modelId, isNull);
      expect(reselected.year, isNull);
      expect(reselected.vehicle.categoryId, isNull);
      expect(reselected.vehicle.generationId, isNull);
      expect(reselected.vehicle.fuelTypeId, isNull);
    },
  );

  test(
    'picking a different model clears the year and cascade, not just the '
    'model itself',
    () {
      final reselected = filledDraft().selectModel(x5);

      expect(reselected.modelId, 'x5');
      expect(reselected.year, isNull);
      expect(reselected.vehicle.categoryId, isNull);
    },
  );
}
