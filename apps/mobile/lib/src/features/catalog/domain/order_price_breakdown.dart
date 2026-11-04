import 'dart:math' as math;

import 'package:avtoline_mobile/src/core/money/usd_azn.dart';

/// "Qiymət nədən ibarətdir" for a by-order listing (2026-11-03), as the source
/// shows it — same rules as web's `orderPriceBreakdown` (orderExtraCosts.ts).
/// A by-order price is always a delivered-to-Baku price; the dealer's one
/// choice is whether customs is in it too:
/// - included: the price is the total. With a delivered price ("Bakı
///   təhvili") customs = price − delivered price; without one, no breakdown.
/// - not included: the price IS the delivered price; the server's customs
///   estimate and the estimated total are added (or "being calculated").
sealed class OrderPriceBreakdown {
  const OrderPriceBreakdown();

  static OrderPriceBreakdown of({
    required bool availableByOrder,
    required num? price,
    required String? currency,
    required bool? customsIncluded,
    required num? bakuDeliveryPrice,
    required String? bakuDeliveryCurrency,
    required num? customsDutyEstimate,
  }) {
    if (!availableByOrder || price == null || price <= 0) {
      return const OrderPriceNone();
    }
    final priceAzn = _azn(price, currency);
    if (customsIncluded == true) {
      final deliveryCurrency = bakuDeliveryCurrency ?? 'USD';
      if (bakuDeliveryPrice == null || bakuDeliveryPrice <= 0) {
        return const OrderPriceNone();
      }
      final deliveryAzn = _azn(bakuDeliveryPrice, deliveryCurrency);
      return OrderPriceIncluded(
        delivery: OrderPriceAmount(
          bakuDeliveryPrice,
          deliveryCurrency.toUpperCase(),
          deliveryAzn,
        ),
        // Never negative — the server refuses a delivered price above the price.
        customsAzn: math.max(0, priceAzn - deliveryAzn),
      );
    }
    return OrderPriceNotIncluded(
      delivery: OrderPriceAmount(
        price,
        (currency ?? 'AZN').toUpperCase(),
        priceAzn,
      ),
      customsAzn: customsDutyEstimate,
      totalAzn: customsDutyEstimate == null
          ? null
          : priceAzn + customsDutyEstimate,
    );
  }

  /// The by-order headline when customs is NOT in the price (≈ price + estimate);
  /// null otherwise, and while the estimate is pending.
  num? get headlineTotalAzn => switch (this) {
    OrderPriceNotIncluded(:final totalAzn) => totalAzn,
    _ => null,
  };

  static num _azn(num amount, String? currency) =>
      foreignToAzn(amount, currency) ?? amount;
}

final class OrderPriceNone extends OrderPriceBreakdown {
  const OrderPriceNone();
}

final class OrderPriceIncluded extends OrderPriceBreakdown {
  const OrderPriceIncluded({required this.delivery, required this.customsAzn});

  final OrderPriceAmount delivery;
  final num customsAzn;
}

final class OrderPriceNotIncluded extends OrderPriceBreakdown {
  const OrderPriceNotIncluded({
    required this.delivery,
    required this.customsAzn,
    required this.totalAzn,
  });

  final OrderPriceAmount delivery;

  /// Null while the government calculator has not answered yet.
  final num? customsAzn;
  final num? totalAzn;
}

/// An amount in its own currency and its AZN value.
final class OrderPriceAmount {
  const OrderPriceAmount(this.amount, this.currency, this.azn);

  final num amount;
  final String currency;
  final num azn;
}
