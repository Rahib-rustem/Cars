import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/dealer_stats.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/dashboard_listing.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/dashboard_repository.dart';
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

    expect(controller.stats, stats);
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

    expect(controller.stats, stats);
    expect(controller.listings, isEmpty);
    expect(controller.listingsFailure, isA<UnexpectedFailure>());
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

  @override
  Future<Result<DealerStats>> getStats() async =>
      statsError != null ? Failure(statsError!) : Success(stats!);

  @override
  Future<Result<List<DashboardListing>>> getRecentListings() async =>
      listingsError != null ? Failure(listingsError!) : Success(listings);

  @override
  Future<Result<List<InquiryThread>>> getRecentInquiries() async =>
      throw StateError('Hidden inquiries must not be loaded by the dashboard');
}
