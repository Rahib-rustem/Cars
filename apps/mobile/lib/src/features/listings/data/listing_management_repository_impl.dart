import 'package:avtoline_mobile_api/avtoline_mobile_api.dart' as api;

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/data/listing_management_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/listings/domain/bulk_listing.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_management_repository.dart';

final class ListingManagementRepositoryImpl
    implements ListingManagementRepository {
  const ListingManagementRepositoryImpl(this._remote, this._failureMapper);

  final ListingManagementRemoteDataSource _remote;
  final FailureMapper _failureMapper;

  @override
  Future<Result<void>> markSold(int listingId) =>
      _run(() => _remote.markSold(listingId));

  @override
  Future<Result<void>> delete(int listingId) =>
      _run(() => _remote.delete(listingId));

  @override
  Future<Result<DateTime>> bump(int listingId) async {
    try {
      final response = await _remote.bump(listingId);
      final bumpedAt = response.bumpedAt;
      if (bumpedAt == null) {
        throw const FormatException('Bump response is missing bumpedAt');
      }
      return Success(bumpedAt);
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  @override
  Future<Result<BulkListingOutcome>> bulk(
    BulkListingAction action,
    List<int> ids, {
    BulkPriceChange? price,
  }) async {
    try {
      final response = await _remote.bulk(
        api.BulkListingRequest(
          action: switch (action) {
            BulkListingAction.markSold => api.BulkListingRequestActionEnum.MARK_SOLD,
            BulkListingAction.bump => api.BulkListingRequestActionEnum.BUMP,
            BulkListingAction.changePrice =>
              api.BulkListingRequestActionEnum.CHANGE_PRICE,
            BulkListingAction.delete => api.BulkListingRequestActionEnum.DELETE,
          },
          ids: ids,
          price: price == null
              ? null
              : api.BulkPriceChange(
                  mode: price.mode == BulkPriceMode.percent
                      ? api.BulkPriceChangeModeEnum.PERCENT
                      : api.BulkPriceChangeModeEnum.AMOUNT,
                  value: price.value,
                ),
        ),
      );
      return Success(
        BulkListingOutcome(
          okCount: response.okCount ?? 0,
          failures: [
            for (final item in response.results ?? const <api.BulkListingItem>[])
              if (item.ok != true && item.id != null)
                BulkListingFailure(
                  listingId: item.id!,
                  code: item.errorCode ?? 'unexpected',
                ),
          ],
        ),
      );
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  Future<Result<void>> _run(Future<void> Function() operation) async {
    try {
      await operation();
      return const Success(null);
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }
}
