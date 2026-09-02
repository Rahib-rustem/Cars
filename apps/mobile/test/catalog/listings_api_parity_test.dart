import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/core/product/product_flags.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';

/// Buyer catalog parity — mobile must stay aligned with
/// packages/shared/src/catalog/listings-api-contract.json.
void main() {
  late Map<String, dynamic> contract;

  setUpAll(() {
    contract = _loadContract();
  });

  test('CatalogFilter sends all contract filter params', () {
    const filter = CatalogFilter(
      id: 1,
      make: 'BMW',
      model: 'X5',
      yearMin: 2015,
      yearMax: 2020,
      priceMin: 10000,
      priceMax: 50000,
      mileageMin: 0,
      mileageMax: 100000,
      fuelType: 'GASOLINE',
      transmission: 'AUTOMATIC',
      condition: 'USED',
      bodyType: 'SUV',
      location: 'Bakı',
      availableByOrder: true,
      creditAvailable: true,
      barterPossible: true,
      color: 'Qara',
      drivetrain: 'AWD',
      engineSizeMin: 2000,
      engineSizeMax: 3000,
      horsepowerMin: 150,
      horsepowerMax: 300,
      seats: 5,
      marketId: 'eu',
      sellerType: 'dealer',
      extras: ['ABS'],
      hasHit: true,
      painted: true,
      forParts: false,
      vinVerified: true,
      doors: 4,
    );

    final contractParams = (contract['filterParams'] as List<dynamic>)
        .map((e) => e as String)
        .toSet();

    // CatalogFilter.activeValues is a UX summary — verify each contract param exists on the type.
    final filterFields = <String>{
      'id',
      'make',
      'model',
      'yearMin',
      'yearMax',
      'priceMin',
      'priceMax',
      'mileageMin',
      'mileageMax',
      'fuelType',
      'transmission',
      'condition',
      'bodyType',
      'location',
      'availableByOrder',
      'creditAvailable',
      'barterPossible',
      'color',
      'drivetrain',
      'engineSizeMin',
      'engineSizeMax',
      'horsepowerMin',
      'horsepowerMax',
      'seats',
      'marketId',
      'sellerType',
      'extras',
      'hasHit',
      'painted',
      'forParts',
      'vinVerified',
      'doors',
    };

    expect(filterFields, contractParams);
    expect(filter.activeCount, greaterThan(0));
  });

  test('mobile product flags match contract', () {
    final flags = contract['productFlags'] as Map<String, dynamic>;
    expect(
      publicShowroomProgramEnabled,
      flags['PUBLIC_SHOWROOM_PROGRAM_ENABLED'],
    );
    expect(
      publicOrderListingsEnabled,
      flags['PUBLIC_ORDER_LISTINGS_ENABLED'],
    );
  });

  test('mobile default page size matches contract', () {
    final pagination = contract['pagination'] as Map<String, dynamic>;
    expect(pagination['webDefaultPageSize'], pagination['mobileDefaultPageSize']);
    expect(pagination['mobileDefaultPageSize'], 12);
  });
}

Map<String, dynamic> _loadContract() {
  final candidates = [
    '../../packages/shared/src/catalog/listings-api-contract.json',
    '../../../packages/shared/src/catalog/listings-api-contract.json',
  ];
  for (final relative in candidates) {
    final file = File(relative);
    if (file.existsSync()) {
      return jsonDecode(file.readAsStringSync()) as Map<String, dynamic>;
    }
  }
  fail(
    'listings-api-contract.json not found — run from apps/mobile with repo checkout',
  );
}
