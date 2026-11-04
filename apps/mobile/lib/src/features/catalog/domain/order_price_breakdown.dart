import 'package:avtoline_mobile/src/core/money/usd_azn.dart';

/// "Qiymət nədən ibarətdir" for a by-order listing (2026-11-04), as the source
/// shows it — same rules as web's `orderPriceBreakdown` (orderExtraCosts.ts):
/// the price is always the delivered-to-Baku price ("Bakı təhvili") and the
/// system computes customs — no dealer choice. The headline is ≈ price +
/// customs; while customs is still being calculated it stays the price.
sealed class OrderPriceBreakdown {
  const OrderPriceBreakdown();

  static OrderPriceBreakdown of({
    required bool availableByOrder,
    required num? price,
    required String? currency,
    required num? customsDutyEstimate,
  }) {
    if (!availableByOrder || price == null || price <= 0) {
      return const OrderPriceNone();
    }
    final priceAzn = foreignToAzn(price, currency) ?? price;
    return OrderPriceForOrder(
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

  /// The by-order headline (≈ price + customs); null for in-stock listings
  /// and while customs is pending.
  num? get headlineTotalAzn => switch (this) {
    OrderPriceForOrder(:final totalAzn) => totalAzn,
    _ => null,
  };
}

final class OrderPriceNone extends OrderPriceBreakdown {
  const OrderPriceNone();
}

final class OrderPriceForOrder extends OrderPriceBreakdown {
  const OrderPriceForOrder({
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
