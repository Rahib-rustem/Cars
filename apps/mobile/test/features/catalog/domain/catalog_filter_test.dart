import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('advancedCount mirrors web advanced-only fields', () {
    const filter = CatalogFilter(
      make: 'BMW',
      priceMin: 10000,
      vinVerified: true,
      bodyType: 'Sedan',
      extras: ['Kondisioner'],
    );

    expect(filter.advancedCount, 3);
    expect(filter.activeCount, greaterThan(filter.advancedCount));
  });

  test(
    'advancedCount excludes yearMin/yearMax/fuelType — they moved into the '
    'always-visible primary group, so they no longer count as "hidden '
    'behind Ətraflı axtarış"',
    () {
      const filter = CatalogFilter(
        make: 'BMW',
        yearMin: 2018,
        yearMax: 2022,
        fuelType: 'GASOLINE',
      );

      expect(filter.advancedCount, 0);
    },
  );
}
