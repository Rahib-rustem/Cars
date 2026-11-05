import 'package:avtoline_mobile/src/features/dashboard/domain/listing_stats.dart';

/// Mirrors backend `DealerStatsResponse`. `totalViews` is an all-time sum
/// across every listing the dealer owns; `inquiriesThisMonth` resets at the
/// calendar-month boundary — two different time windows sitting side by
/// side in the same KPI row, same as web. `current` / `previous` are the
/// activity of the chosen [period] and of the same-length window before it.
final class DealerStats {
  const DealerStats({
    required this.activeListings,
    required this.pendingListings,
    required this.totalViews,
    required this.inquiriesThisMonth,
    this.period = StatsPeriod.d7,
    this.current = ListingStatsTotals.zero,
    this.previous = ListingStatsTotals.zero,
  });

  final int activeListings;
  final int pendingListings;
  final int totalViews;
  final int inquiriesThisMonth;
  final StatsPeriod period;
  final ListingStatsTotals current;
  final ListingStatsTotals previous;
}
