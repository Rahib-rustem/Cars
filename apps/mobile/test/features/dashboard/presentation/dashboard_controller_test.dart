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
  const inquiry = InquiryThread(
    id: 9,
    role: InquiryRole.seller,
    messages: [],
    read: false,
    canSend: true,
    awaitingYourReply: false,
  );

  test('load populates all three sections on success', () async {
    final controller = DashboardController(
      _FakeRepository(stats: stats, listings: [listing], inquiries: [inquiry]),
    );

    await controller.load();

    expect(controller.stats, stats);
    expect(controller.listings, [listing]);
    expect(controller.inquiries, [inquiry]);
    expect(controller.statsLoading, isFalse);
    expect(controller.listingsLoading, isFalse);
    expect(controller.inquiriesLoading, isFalse);
  });

  test(
    'a failed inquiries call does not blank out stats or listings that already loaded',
    () async {
      final controller = DashboardController(
        _FakeRepository(
          stats: stats,
          listings: [listing],
          inquiriesError: const UnexpectedFailure(),
        ),
      );

      await controller.load();

      expect(controller.stats, stats);
      expect(controller.listings, [listing]);
      expect(controller.inquiries, isEmpty);
      expect(controller.inquiriesFailure, isA<UnexpectedFailure>());
    },
  );

  test(
    'a failed stats call does not prevent listings/inquiries from loading',
    () async {
      final controller = DashboardController(
        _FakeRepository(
          statsError: const UnexpectedFailure(),
          listings: [listing],
          inquiries: [inquiry],
        ),
      );

      await controller.load();

      expect(controller.stats, isNull);
      expect(controller.statsFailure, isA<UnexpectedFailure>());
      expect(controller.listings, [listing]);
      expect(controller.inquiries, [inquiry]);
    },
  );

  test(
    'a failed listings call does not prevent stats/inquiries from loading',
    () async {
      final controller = DashboardController(
        _FakeRepository(
          stats: stats,
          listingsError: const UnexpectedFailure(),
          inquiries: [inquiry],
        ),
      );

      await controller.load();

      expect(controller.stats, stats);
      expect(controller.listings, isEmpty);
      expect(controller.listingsFailure, isA<UnexpectedFailure>());
      expect(controller.inquiries, [inquiry]);
    },
  );
}

final class _FakeRepository implements DashboardRepository {
  _FakeRepository({
    this.stats,
    this.statsError,
    this.listings = const [],
    this.listingsError,
    this.inquiries = const [],
    this.inquiriesError,
  });

  final DealerStats? stats;
  final AppFailure? statsError;
  final List<DashboardListing> listings;
  final AppFailure? listingsError;
  final List<InquiryThread> inquiries;
  final AppFailure? inquiriesError;

  @override
  Future<Result<DealerStats>> getStats() async =>
      statsError != null ? Failure(statsError!) : Success(stats!);

  @override
  Future<Result<List<DashboardListing>>> getRecentListings() async =>
      listingsError != null ? Failure(listingsError!) : Success(listings);

  @override
  Future<Result<List<InquiryThread>>> getRecentInquiries() async =>
      inquiriesError != null ? Failure(inquiriesError!) : Success(inquiries);
}
