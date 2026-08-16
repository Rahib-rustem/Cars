/// Mirrors backend `DealerStatsResponse`. `totalViews` is an all-time sum
/// across every listing the dealer owns; `inquiriesThisMonth` resets at the
/// calendar-month boundary — two different time windows sitting side by
/// side in the same KPI row, same as web.
final class DealerStats {
  const DealerStats({
    required this.activeListings,
    required this.pendingListings,
    required this.totalViews,
    required this.inquiriesThisMonth,
  });

  final int activeListings;
  final int pendingListings;
  final int totalViews;
  final int inquiriesThisMonth;
}
