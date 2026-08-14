import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/features/listings/data/body_category_icons.dart';

void main() {
  test('prefers the API-provided icon when present, matching web', () {
    expect(
      resolveBodyCategoryIcon('1', 'https://cdn.example.com/icon.png'),
      'https://cdn.example.com/icon.png',
    );
  });

  test('falls back to the bundled local asset for a known category id', () {
    expect(resolveBodyCategoryIcon('1', null), 'assets/body_categories/1.png');
    expect(resolveBodyCategoryIcon('75', ''), 'assets/body_categories/75.png');
  });

  test('returns null for an unbundled category with no API icon', () {
    expect(resolveBodyCategoryIcon('999', null), isNull);
    expect(resolveBodyCategoryIcon('999', '  '), isNull);
  });
}
