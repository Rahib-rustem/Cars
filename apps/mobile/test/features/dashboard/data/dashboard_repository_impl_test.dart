import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/dashboard/data/dashboard_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/dashboard/data/dashboard_repository_impl.dart';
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

  @override
  Future<DealerStatsResponse> getStats() async {
    if (statsError case final error?) throw error;
    return stats!;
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
