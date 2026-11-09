/// Views, phone reveals, favorites and inquiries over one window of Baku
/// days — backend `ListingStatsService.StatsTotals`, same as web's
/// `ListingStatsTotals`.
final class ListingStatsTotals {
  const ListingStatsTotals({
    required this.views,
    required this.phoneReveals,
    required this.favorites,
    required this.inquiries,
  });

  static const zero = ListingStatsTotals(
    views: 0,
    phoneReveals: 0,
    favorites: 0,
    inquiries: 0,
  );

  final int views;
  final int phoneReveals;
  final int favorites;
  final int inquiries;

  bool get isEmpty =>
      views == 0 && phoneReveals == 0 && favorites == 0 && inquiries == 0;
}

/// The dashboard's "last 7 / 30 days" switch.
enum StatsPeriod {
  d7('7d'),
  d30('30d');

  const StatsPeriod(this.code);

  final String code;
}

final class ListingDayStats {
  const ListingDayStats({required this.day, required this.totals});

  /// Baku calendar day (date only).
  final DateTime day;
  final ListingStatsTotals totals;
}

/// One listing's activity per day — every day of the window present.
final class ListingDailyStats {
  const ListingDailyStats({
    required this.carId,
    required this.carTitle,
    required this.days,
    required this.totals,
  });

  final int carId;
  final String carTitle;
  final List<ListingDayStats> days;
  final ListingStatsTotals totals;
}

/// How a figure moved against the previous same-length window — the same
/// rule as web's `statsDelta`.
sealed class StatsDelta {
  const StatsDelta();

  factory StatsDelta.of(int current, int previous) {
    if (current == previous) return const StatsSame();
    if (previous == 0) return const StatsNew();
    final percent = ((current - previous).abs() / previous * 100).round();
    return current > previous ? StatsUp(percent) : StatsDown(percent);
  }
}

final class StatsUp extends StatsDelta {
  const StatsUp(this.percent);
  final int percent;
}

final class StatsDown extends StatsDelta {
  const StatsDown(this.percent);
  final int percent;
}

final class StatsSame extends StatsDelta {
  const StatsSame();
}

/// Nothing before, something now — a percentage would be infinite.
final class StatsNew extends StatsDelta {
  const StatsNew();
}
