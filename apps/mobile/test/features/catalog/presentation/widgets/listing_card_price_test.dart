import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/listing_card_price.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('formatListingCardDigits uses dot grouping', () {
    expect(formatListingCardDigits(72590), '72.590');
    expect(formatListingCardDigits(125000), '125.000');
  });

  test('listingCardCurrencySymbol maps ISO codes to glyphs', () {
    expect(listingCardCurrencySymbol('USD'), r'$');
    expect(listingCardCurrencySymbol('EUR'), '€');
    expect(listingCardCurrencySymbol('AZN'), '₼');
  });

  test('USD listing stacks manat on top without ≈ when not by-order', () {
    final row = buildListingCardPriceRow(
      price: 42700,
      currency: 'USD',
      availableByOrder: false,
      orderListingsEnabled: true,
      approxAzn: (azn) => '≈ $azn',
    );

    expect(row?.foreignAmount, '42.700');
    expect(row?.foreignCurrency, 'USD');
    expect(row?.primaryLabel, '72.590 ₼');
    expect(row?.isApprox, isFalse);
    expect(row?.foreignIsApprox, isFalse);
  });

  test(
    '300.000 EUR listing stacks dual currency without ≈ when not by-order',
    () {
      final row = buildListingCardPriceRow(
        price: 300000,
        currency: 'EUR',
        availableByOrder: false,
        orderListingsEnabled: true,
        approxAzn: (azn) => '≈ $azn',
      );

      expect(row?.foreignAmount, '300.000');
      expect(row?.foreignCurrency, 'EUR');
      expect(row?.primaryLabel, '555.000 ₼');
      expect(row?.isApprox, isFalse);
      expect(row?.foreignIsApprox, isFalse);
    },
  );

  test('by-order foreign marks both lines approximate', () {
    final row = buildListingCardPriceRow(
      price: 95000,
      currency: 'USD',
      availableByOrder: true,
      orderListingsEnabled: true,
      approxAzn: (azn) => '≈ $azn',
    );

    expect(row?.primaryLabel, '≈ 161.500 ₼');
    expect(row?.foreignAmount, '95.000');
    expect(row?.isApprox, isTrue);
    expect(row?.foreignIsApprox, isTrue);
  });

  test('AZN listing shows single price when not by-order', () {
    final row = buildListingCardPriceRow(
      price: 125000,
      currency: 'AZN',
      availableByOrder: false,
      orderListingsEnabled: true,
      approxAzn: (azn) => '≈ $azn',
    );

    expect(row?.foreignAmount, isNull);
    expect(row?.foreignCurrency, isNull);
    expect(row?.primaryLabel, '125.000 ₼');
  });

  test('by-order AZN omits approx when order listings are disabled', () {
    final row = buildListingCardPriceRow(
      price: 80800,
      currency: 'AZN',
      availableByOrder: true,
      orderListingsEnabled: false,
      approxAzn: (azn) => '≈ $azn',
    );

    expect(row?.isApprox, isFalse);
    expect(row?.primaryLabel, '80.800 ₼');
  });

  test('by-order without customs: the headline is the ≈ estimated total, like the source', () {
    final row = buildListingCardPriceRow(
      price: 12800,
      currency: 'USD',
      availableByOrder: true,
      orderListingsEnabled: true,
      approxAzn: (azn) => '≈ $azn',
      orderTotalAzn: 29092,
    );

    expect(row?.primaryLabel, '≈ 29.092 ₼');
    expect(row?.foreignAmount, isNull);
    expect(row?.isApprox, isTrue);
  });

  test('an order total is ignored on in-stock listings and when by-order is off', () {
    String? label({required bool byOrder, required bool enabled}) => buildListingCardPriceRow(
      price: 25000,
      currency: 'AZN',
      availableByOrder: byOrder,
      orderListingsEnabled: enabled,
      approxAzn: (azn) => '≈ $azn',
      orderTotalAzn: 30000,
    )?.primaryLabel;

    expect(label(byOrder: false, enabled: true), '25.000 ₼');
    expect(label(byOrder: true, enabled: false), '25.000 ₼');
  });
}
