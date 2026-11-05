/// Dealer bulk actions — backend `BulkListingRequest`, same service as web.
enum BulkListingAction { markSold, bump, changePrice, delete }

enum BulkPriceMode { percent, amount }

final class BulkPriceChange {
  const BulkPriceChange({required this.mode, required this.value});

  final BulkPriceMode mode;

  /// percent: -5 = 5% cheaper; amount: -500 = 500 less.
  final num value;

  /// Same rounding as the server (`BulkListingService.nextPrice`): whole units, half up.
  int apply(num price) {
    final next = mode == BulkPriceMode.percent
        ? price * (1 + value / 100)
        : price + value;
    return next.round();
  }
}

final class BulkListingFailure {
  const BulkListingFailure({required this.listingId, required this.code});

  final int listingId;

  /// Backend error code, e.g. `listing.bulk_not_applicable`.
  final String code;
}

final class BulkListingOutcome {
  const BulkListingOutcome({required this.okCount, required this.failures});

  final int okCount;
  final List<BulkListingFailure> failures;
}
