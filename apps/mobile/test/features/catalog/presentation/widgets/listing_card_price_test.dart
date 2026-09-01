import 'package:avtoline_mobile/src/features/catalog/presentation/widgets/listing_card_price.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:intl/intl.dart';

void main() {
  test('USD listing puts foreign left and manat right', () {
    final format = NumberFormat.decimalPattern('az');
    final row = buildListingCardPriceRow(
      price: 42700,
      currency: 'USD',
      availableByOrder: false,
      orderListingsEnabled: true,
      approxAzn: (azn) => '≈ $azn',
      format: format,
    );

    expect(row?.foreignLabel, '42.700 USD');
    expect(row?.primaryLabel, '≈ 72.590 ₼');
  });

  test('AZN listing shows single price on the right', () {
    final format = NumberFormat.decimalPattern('az');
    final row = buildListingCardPriceRow(
      price: 125000,
      currency: 'AZN',
      availableByOrder: false,
      orderListingsEnabled: true,
      approxAzn: (azn) => '≈ $azn',
      format: format,
    );

    expect(row?.foreignLabel, isNull);
    expect(row?.primaryLabel, '125.000 ₼');
  });
}
