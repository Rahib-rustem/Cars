import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/features/catalog/domain/order_price_breakdown.dart';

/// Same cases as web's orderExtraCosts.test.ts — the source's own listings
/// (2026-11-03): customs = total − delivered price, 1 $ = 1.70 ₼.
void main() {
  OrderPriceBreakdown of({
    bool byOrder = true,
    num? price = 28200,
    String? currency = 'AZN',
    bool? included = true,
    num? delivery = 12800,
    String? deliveryCurrency = 'USD',
    num? estimate = 5902,
  }) => OrderPriceBreakdown.of(
    availableByOrder: byOrder,
    price: price,
    currency: currency,
    customsIncluded: included,
    bakuDeliveryPrice: delivery,
    bakuDeliveryCurrency: deliveryCurrency,
    customsDutyEstimate: estimate,
  );

  test('customs included + delivered price: customs = price − delivered', () {
    final b = of() as OrderPriceIncluded;
    expect(b.delivery.amount, 12800);
    expect(b.delivery.currency, 'USD');
    expect(b.delivery.azn, 21760);
    expect(b.customsAzn, 6440);
  });

  test('a USD total converts too (BMW X7: 28 900 ₼)', () {
    final b = of(price: 65000, currency: 'USD', delivery: 48000) as OrderPriceIncluded;
    expect(b.customsAzn, 28900);
  });

  test('equal: customs 0, still shown', () {
    final b = of(price: 36000, currency: 'USD', delivery: 36000) as OrderPriceIncluded;
    expect(b.customsAzn, 0);
  });

  test('customs included without a delivered price: nothing', () {
    expect(of(delivery: null), isA<OrderPriceNone>());
  });

  test('customs NOT included: delivered = the price, estimate + total', () {
    final b = of(included: false, price: 12800, currency: 'USD', delivery: null)
        as OrderPriceNotIncluded;
    expect(b.delivery.azn, 21760);
    expect(b.customsAzn, 5902);
    expect(b.totalAzn, 27662);
  });

  test('customs NOT included, estimate pending: no total', () {
    final b = of(included: false, estimate: null) as OrderPriceNotIncluded;
    expect(b.customsAzn, isNull);
    expect(b.totalAzn, isNull);
  });

  test('in-stock: nothing', () {
    expect(of(byOrder: false), isA<OrderPriceNone>());
  });

  test('headlineTotalAzn: the total only when customs is not included and estimated', () {
    expect(of(included: false, price: 12800, currency: 'USD', delivery: null).headlineTotalAzn, 27662);
    expect(of(included: false, estimate: null).headlineTotalAzn, isNull);
    expect(of().headlineTotalAzn, isNull);
    expect(of(byOrder: false).headlineTotalAzn, isNull);
  });
}
