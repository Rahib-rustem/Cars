import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('advancedCount mirrors web advanced-only fields', () {
    const filter = CatalogFilter(
      make: 'BMW',
      priceMin: 10000,
      vinVerified: true,
      yearMin: 2018,
      extras: ['Kondisioner'],
    );

    expect(filter.advancedCount, 3);
    expect(filter.activeCount, greaterThan(filter.advancedCount));
  });
}
