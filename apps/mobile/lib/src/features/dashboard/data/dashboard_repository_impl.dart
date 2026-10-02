import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/dashboard/data/dashboard_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/dealer_stats.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/dashboard_listing.dart';
import 'package:avtoline_mobile/src/features/dashboard/domain/dashboard_repository.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing.dart';

final class DashboardRepositoryImpl implements DashboardRepository {
  const DashboardRepositoryImpl(this._remote, this._failureMapper);

  final DashboardRemoteDataSource _remote;
  final FailureMapper _failureMapper;

  @override
  Future<Result<DealerStats>> getStats() => _guard(() async {
    final source = await _remote.getStats();
    return DealerStats(
      activeListings: source.activeListings ?? 0,
      pendingListings: source.pendingListings ?? 0,
      totalViews: source.totalViews ?? 0,
      inquiriesThisMonth: source.inquiriesThisMonth ?? 0,
    );
  });

  @override
  Future<Result<List<DashboardListing>>> getRecentListings() =>
      _guard(() async {
        final source = await _remote.getRecentListings();
        return source.map(_mapListing).toList();
      });

  @override
  Future<Result<List<InquiryThread>>> getRecentInquiries() => _guard(() async {
    final source = await _remote.getRecentInquiries();
    return source.map(_mapInquiry).toList();
  });

  Future<Result<T>> _guard<T>(Future<T> Function() operation) async {
    try {
      return Success(await operation());
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  DashboardListing _mapListing(MobileDashboardListingResponse source) =>
      DashboardListing(
        id: source.id ?? 0,
        make: source.make ?? '',
        model: source.model ?? '',
        status: _mapStatus(source.status),
        year: source.year,
        price: source.price,
        currency: source.priceCurrency?.name,
        mileage: source.mileage,
        mileageUnit: source.mileageUnit?.value,
        primaryImageUrl: source.primaryImageUrl,
      );

  ManagedListingStatus _mapStatus(
    MobileDashboardListingResponseStatusEnum? status,
  ) => switch (status) {
    MobileDashboardListingResponseStatusEnum.ACTIVE =>
      ManagedListingStatus.active,
    MobileDashboardListingResponseStatusEnum.SOLD => ManagedListingStatus.sold,
    MobileDashboardListingResponseStatusEnum.REJECTED =>
      ManagedListingStatus.rejected,
    MobileDashboardListingResponseStatusEnum.ARCHIVED =>
      ManagedListingStatus.archived,
    MobileDashboardListingResponseStatusEnum.EXPIRED =>
      ManagedListingStatus.expired,
    _ => ManagedListingStatus.pendingReview,
  };

  InquiryThread _mapInquiry(DashboardInquiryResponse source) => InquiryThread(
    id: source.id ?? 0,
    role: InquiryRole.seller,
    messages: const [],
    read: source.read ?? false,
    canSend: source.canSend ?? false,
    awaitingYourReply: source.awaitingYourReply ?? false,
    preview: source.message ?? '',
    contactName: source.contactName ?? '',
    listingId: source.carId,
    listingTitle: source.carTitle ?? '',
    listingImageUrl: source.carImageUrl,
    lastMessageAt: source.lastMessageAt,
  );
}
