import 'package:avtoline_mobile/src/features/catalog/domain/catalog_detail.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_listing_link.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  const detail = CatalogDetail(
    id: 42,
    make: 'Mercedes-Benz',
    model: 'GLE 450',
    year: 2025,
    media: [],
  );
  final links = CatalogListingLink(Uri.parse('https://avtoline.az'));

  test('builds the canonical public listing URL', () {
    expect(
      links.forDetail(detail).toString(),
      'https://avtoline.az/elanlar/42-mercedes-benz-gle-450-2025',
    );
  });

  test('parses only trusted canonical listing links', () {
    expect(
      links.listingIdFrom(
        Uri.parse('https://avtoline.az/elanlar/42-mercedes-benz-gle'),
      ),
      42,
    );
    expect(
      links.listingIdFrom(Uri.parse('https://evil.example/elanlar/42-car')),
      isNull,
    );
    expect(
      links.listingIdFrom(Uri.parse('https://avtoline.az/elanlar/marka/bmw')),
      isNull,
    );
  });
}
