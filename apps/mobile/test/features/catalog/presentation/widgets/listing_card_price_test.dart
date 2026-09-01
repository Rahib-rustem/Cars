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

  test('USD listing puts foreign left and manat right', () {
    final row = buildListingCardPriceRow(
      price: 42700,
      currency: 'USD',
      availableByOrder: false,
      orderListingsEnabled: true,
      approxAzn: (azn) => '≈ $azn',
    );

    expect(row?.foreignAmount, '42.700');
    expect(row?.foreignCurrency, 'USD');
    expect(row?.primaryLabel, '≈ 72.590 ₼');
  });

  test('300.000 EUR listing formats dual currency without text codes', () {
    final row = buildListingCardPriceRow(
      price: 300000,
      currency: 'EUR',
      availableByOrder: false,
      orderListingsEnabled: true,
      approxAzn: (azn) => '≈ $azn',
    );

    expect(row?.foreignAmount, '300.000');
    expect(row?.foreignCurrency, 'EUR');
    expect(row?.primaryLabel, '≈ 555.000 ₼');
  });

  test('AZN listing shows single price on the right', () {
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
}
