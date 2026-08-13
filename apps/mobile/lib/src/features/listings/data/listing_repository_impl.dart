import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_repository.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing.dart';
import 'package:avtoline_mobile/src/features/listings/domain/managed_listing_page.dart';

final class ListingRepositoryImpl implements ListingRepository {
  const ListingRepositoryImpl(this._remote, this._failureMapper);

  final ListingRemoteDataSource _remote;
  final FailureMapper _failureMapper;

  @override
  Future<Result<ManagedListingPage>> mine({int page = 0, int size = 20}) async {
    try {
      final response = await _remote.mine(page: page, size: size);
      return Success(
        ManagedListingPage(
          items: (response.items ?? const []).map(_managedListing).toList(),
          page: response.page ?? page,
          totalItems: response.totalItems ?? 0,
          hasNextPage: response.hasNextPage ?? false,
        ),
      );
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  ManagedListing _managedListing(CarResponse source) {
    final id = source.id;
    final status = source.status;
    if (id == null || status == null) {
      throw const FormatException('Incomplete managed listing');
    }
    return ManagedListing(
      id: id,
      make: source.make?.trim() ?? '',
      model: source.model?.trim() ?? '',
      status: switch (status) {
        CarResponseStatusEnum.PENDING_REVIEW =>
          ManagedListingStatus.pendingReview,
        CarResponseStatusEnum.ACTIVE => ManagedListingStatus.active,
        CarResponseStatusEnum.SOLD => ManagedListingStatus.sold,
        CarResponseStatusEnum.REJECTED => ManagedListingStatus.rejected,
        CarResponseStatusEnum.ARCHIVED => ManagedListingStatus.archived,
      },
      year: source.year,
      price: source.price,
      currency: source.priceCurrency?.value,
      primaryImageUrl: source.primaryImageUrl,
      rejectionReason: source.rejectionReason?.trim(),
    );
  }

  @override
  Future<Result<CarResponse>> save({
    required CreateCarRequest request,
    required String submissionKey,
    int? listingId,
  }) async {
    try {
      return Success(
        listingId == null
            ? await _remote.create(request, submissionKey)
            : await _remote.update(listingId, request),
      );
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }
}
