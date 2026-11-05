import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/features/catalog/domain/order_price_breakdown.dart';

/// Same cases as web's orderExtraCosts.test.ts (2026-11-04): the price is the
/// delivered-to-Baku price, customs is the system's estimate, 1 \$ = 1.70 ₼.
void main() {
  OrderPriceBreakdown of({
    bool byOrder = true,
    num? price = 27000,
    String? currency = 'USD',
    num? estimate = 11000,
  }) => OrderPriceBreakdown.of(
    availableByOrder: byOrder,
    price: price,
    currency: currency,
    customsDutyEstimate: estimate,
  );

  test('price is Bakı təhvili, customs the estimate, total both (45 900 + 11 000)', () {
    final b = of() as OrderPriceForOrder;
    expect(b.delivery.amount, 27000);
    expect(b.delivery.currency, 'USD');
    expect(b.delivery.azn, 45900);
    expect(b.customsAzn, 11000);
    expect(b.totalAzn, 56900);
    expect(b.headlineTotalAzn, 56900);
  });

  test('an AZN price needs no conversion', () {
    expect(of(price: 20700, currency: 'AZN', estimate: 10553).headlineTotalAzn, 31253);
  });

  test('customs still being calculated: no total, the headline stays the price', () {
    final b = of(estimate: null) as OrderPriceForOrder;
    expect(b.customsAzn, isNull);
    expect(b.headlineTotalAzn, isNull);
  });

  test('in-stock: nothing', () {
    expect(of(byOrder: false), isA<OrderPriceNone>());
    expect(of(byOrder: false).headlineTotalAzn, isNull);
  });
}
