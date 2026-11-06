import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/dealer_stats.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/dashboard_listing.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/dashboard_repository.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/listing_stats.dart';
import 'package:avtoline_mobile/src/features/dashboard/presentation/dashboard_controller.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing.dart';

void main() {
  const stats = DealerStats(
    activeListings: 3,
    pendingListings: 0,
    totalViews: 8,
    inquiriesThisMonth: 0,
  );
  const listing = DashboardListing(
    id: 501,
    make: 'Toyota',
    model: 'Camry',
    status: ManagedListingStatus.active,
  );
  test('load populates both visible sections on success', () async {
    final controller = DashboardController(
      _FakeRepository(stats: stats, listings: [listing]),
    );

    await controller.load();

    expect(controller.stats?.totalViews, stats.totalViews);
    expect(controller.listings, [listing]);
    expect(controller.statsLoading, isFalse);
    expect(controller.listingsLoading, isFalse);
  });

  test('a failed stats call does not prevent listings from loading', () async {
    final controller = DashboardController(
      _FakeRepository(
        statsError: const UnexpectedFailure(),
        listings: [listing],
      ),
    );

    await controller.load();

    expect(controller.stats, isNull);
    expect(controller.statsFailure, isA<UnexpectedFailure>());
    expect(controller.listings, [listing]);
  });

  test('a failed listings call does not prevent stats from loading', () async {
    final controller = DashboardController(
      _FakeRepository(stats: stats, listingsError: const UnexpectedFailure()),
    );

    await controller.load();

    expect(controller.stats?.activeListings, stats.activeListings);
    expect(controller.listings, isEmpty);
    expect(controller.listingsFailure, isA<UnexpectedFailure>());
  });

  test('changePeriod asks for the new window; a failure keeps the old numbers', () async {
    final repository = _FakeRepository(stats: stats, listings: [listing]);
    final controller = DashboardController(repository);
    await controller.load();
    expect(repository.periodsAsked, [StatsPeriod.d7]);

    await controller.changePeriod(StatsPeriod.d30);
    expect(repository.periodsAsked.last, StatsPeriod.d30);
    expect(controller.stats?.period, StatsPeriod.d30);

    await controller.changePeriod(StatsPeriod.d30);
    expect(repository.periodsAsked.length, 2, reason: 'same period: no call');

    repository.nextStatsError = const UnexpectedFailure();
    await controller.changePeriod(StatsPeriod.d7);
    expect(controller.statsFailure, isA<UnexpectedFailure>());
    expect(controller.stats?.period, StatsPeriod.d30, reason: 'old numbers stay');
  });

  test('StatsDelta follows the web rule', () {
    expect(StatsDelta.of(150, 100), isA<StatsUp>().having((d) => d.percent, 'percent', 50));
    expect(StatsDelta.of(2, 3), isA<StatsDown>().having((d) => d.percent, 'percent', 33));
    expect(StatsDelta.of(0, 0), isA<StatsSame>());
    expect(StatsDelta.of(5, 0), isA<StatsNew>());
  });
}

final class _FakeRepository implements DashboardRepository {
  _FakeRepository({
    this.stats,
    this.statsError,
    this.listings = const [],
    this.listingsError,
  });

  final DealerStats? stats;
  final AppFailure? statsError;
  final List<DashboardListing> listings;
  final AppFailure? listingsError;

  final List<StatsPeriod> periodsAsked = [];
  AppFailure? nextStatsError;

  @override
  Future<Result<DealerStats>> getStats({
    StatsPeriod period = StatsPeriod.d7,
  }) async {
    periodsAsked.add(period);
    final error = nextStatsError ?? statsError;
    nextStatsError = null;
    if (error != null) return Failure(error);
    return Success(
      DealerStats(
        activeListings: stats!.activeListings,
        pendingListings: stats!.pendingListings,
        totalViews: stats!.totalViews,
        inquiriesThisMonth: stats!.inquiriesThisMonth,
        period: period,
        current: stats!.current,
        previous: stats!.previous,
      ),
    );
  }

  @override
  Future<Result<ListingDailyStats>> getListingStats(
    int id, {
    int days = 30,
  }) async => throw StateError('not used by the dashboard');

  @override
  Future<Result<List<DashboardListing>>> getRecentListings() async =>
      listingsError != null ? Failure(listingsError!) : Success(listings);

  @override
  Future<Result<List<InquiryThread>>> getRecentInquiries() async =>
      throw StateError('Hidden inquiries must not be loaded by the dashboard');
}
