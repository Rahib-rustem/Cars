import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/dashboard/data/dashboard_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/dashboard/data/dashboard_repository_impl.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/dealer_stats.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/listing_stats.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing.dart';

void main() {
  DashboardRepositoryImpl repository(_FakeRemote remote) =>
      DashboardRepositoryImpl(remote, const FailureMapper());

  test(
    'getStats maps every KPI field, defaulting missing ones to zero',
    () async {
      final result = await repository(
        _FakeRemote(
          stats: DealerStatsResponse(
            activeListings: 3,
            pendingListings: 0,
            totalViews: 8,
          ),
        ),
      ).getStats();

      final stats = (result as Success).value;
      expect(stats.activeListings, 3);
      expect(stats.pendingListings, 0);
      expect(stats.totalViews, 8);
      expect(stats.inquiriesThisMonth, 0);
    },
  );

  test('getStats maps the activity window and asks for the chosen period', () async {
    final remote = _FakeRemote(
      stats: DealerStatsResponse(
        activeListings: 1,
        period: '30d',
        current: StatsTotals(views: 400, phoneReveals: 30, favorites: 6, inquiries: 9),
        previous: StatsTotals(views: 100),
      ),
    );

    final result = await repository(remote).getStats(period: StatsPeriod.d30);

    final stats = (result as Success<DealerStats>).value;
    expect(remote.periodAsked, '30d');
    expect(stats.period, StatsPeriod.d30);
    expect(stats.current.views, 400);
    expect(stats.current.inquiries, 9);
    expect(stats.previous.views, 100);
    expect(stats.previous.phoneReveals, 0, reason: 'missing → 0');
  });

  test('getListingStats maps every day and the totals', () async {
    final remote = _FakeRemote()
      ..listingStats = ListingDailyStatsResponse(
        carId: 7,
        carTitle: 'Kia Sportage 2021',
        days: [
          DayStats(day: DateTime(2026, 11, 4), views: 3, phoneReveals: 1),
          DayStats(day: DateTime(2026, 11, 5), views: 5),
        ],
        totals: StatsTotals(views: 8, phoneReveals: 1),
      );

    final result = await repository(remote).getListingStats(7, days: 7);

    final stats = (result as Success<ListingDailyStats>).value;
    expect(remote.listingStatsAsked, (id: 7, days: 7));
    expect(stats.carTitle, 'Kia Sportage 2021');
    expect(stats.days.map((d) => d.totals.views), [3, 5]);
    expect(stats.totals.views, 8);
    expect(stats.totals.isEmpty, isFalse);
  });

  test('getStats maps a transport error to a typed failure', () async {
    final result = await repository(
      _FakeRemote(statsError: const _TransportError()),
    ).getStats();

    expect(result, isA<Failure>());
  });

  test('getRecentListings maps status, price, and mileage fields', () async {
    final result = await repository(
      _FakeRemote(
        listings: [
          MobileDashboardListingResponse(
            id: 501,
            make: 'Toyota',
            model: 'Camry',
            year: 2026,
            price: 57500,
            priceCurrency: MobileDashboardListingResponsePriceCurrencyEnum.AZN,
            mileage: 0,
            mileageUnit: MobileDashboardListingResponseMileageUnitEnum.km,
            status: MobileDashboardListingResponseStatusEnum.ACTIVE,
            primaryImageUrl: 'https://cdn/camry.jpg',
          ),
        ],
      ),
    ).getRecentListings();

    final listings = (result as Success).value;
    expect(listings, hasLength(1));
    expect(listings.first.title, 'Toyota Camry');
    expect(listings.first.status, ManagedListingStatus.active);
    expect(listings.first.primaryImageUrl, 'https://cdn/camry.jpg');
  });

  test('getRecentListings maps every listing status distinctly', () async {
    Future<ManagedListingStatus> statusFor(
      MobileDashboardListingResponseStatusEnum status,
    ) async {
      final result = await repository(
        _FakeRemote(
          listings: [
            MobileDashboardListingResponse(
              id: 1,
              make: 'X',
              model: 'Y',
              status: status,
            ),
          ],
        ),
      ).getRecentListings();
      return (result as Success).value.first.status;
    }

    expect(
      await statusFor(MobileDashboardListingResponseStatusEnum.PENDING_REVIEW),
      ManagedListingStatus.pendingReview,
    );
    expect(
      await statusFor(MobileDashboardListingResponseStatusEnum.SOLD),
      ManagedListingStatus.sold,
    );
    expect(
      await statusFor(MobileDashboardListingResponseStatusEnum.REJECTED),
      ManagedListingStatus.rejected,
    );
    expect(
      await statusFor(MobileDashboardListingResponseStatusEnum.ARCHIVED),
      ManagedListingStatus.archived,
    );
  });

  test(
    'getRecentInquiries maps every field and always leaves messages empty',
    () async {
      final result = await repository(
        _FakeRemote(
          inquiries: [
            DashboardInquiryResponse(
              id: 9,
              message: 'Salam, hələ satılırmı?',
              contactName: 'Elvin',
              read: false,
              canSend: true,
              awaitingYourReply: true,
              carId: 501,
              carTitle: 'Toyota Camry 2026',
              carImageUrl: 'https://cdn/camry.jpg',
              lastMessageAt: DateTime(2026, 1, 15),
              messages: const [],
            ),
          ],
        ),
      ).getRecentInquiries();

      final inquiries = (result as Success).value;
      expect(inquiries, hasLength(1));
      final inquiry = inquiries.first as InquiryThread;
      expect(inquiry.id, 9);
      expect(inquiry.role, InquiryRole.seller);
      expect(inquiry.preview, 'Salam, hələ satılırmı?');
      expect(inquiry.contactName, 'Elvin');
      expect(inquiry.read, isFalse);
      expect(inquiry.listingId, 501);
      expect(inquiry.listingTitle, 'Toyota Camry 2026');
      expect(inquiry.messages, isEmpty);
    },
  );

  test(
    'getRecentInquiries maps a transport error to a typed failure',
    () async {
      final result = await repository(
        _FakeRemote(inquiriesError: const _TransportError()),
      ).getRecentInquiries();

      expect(result, isA<Failure>());
    },
  );
}

final class _TransportError implements Exception {
  const _TransportError();
}

final class _FakeRemote implements DashboardRemoteDataSource {
  _FakeRemote({
    this.stats,
    this.statsError,
    this.listings = const [],
    this.inquiries = const [],
    this.inquiriesError,
  });

  final DealerStatsResponse? stats;
  final Object? statsError;
  final List<MobileDashboardListingResponse> listings;
  final List<DashboardInquiryResponse> inquiries;
  final Object? inquiriesError;

  String? periodAsked;
  ({int id, int days})? listingStatsAsked;
  ListingDailyStatsResponse? listingStats;

  @override
  Future<DealerStatsResponse> getStats({String period = '7d'}) async {
    periodAsked = period;
    if (statsError case final error?) throw error;
    return stats!;
  }

  @override
  Future<ListingDailyStatsResponse> getListingStats(
    int id, {
    int days = 30,
  }) async {
    listingStatsAsked = (id: id, days: days);
    return listingStats!;
  }

  @override
  Future<List<MobileDashboardListingResponse>> getRecentListings() async =>
      listings;

  @override
  Future<List<DashboardInquiryResponse>> getRecentInquiries() async {
    if (inquiriesError case final error?) throw error;
    return inquiries;
  }
}
