import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/domain/bulk_listing.dart';

abstract interface class ListingManagementRepository {
  Future<Result<void>> markSold(int listingId);

  Future<Result<void>> delete(int listingId);

  Future<Result<DateTime>> bump(int listingId);

  /// One action on many of the dealer's listings; per-listing failures come
  /// back in the outcome, not as a [Failure].
  Future<Result<BulkListingOutcome>> bulk(
    BulkListingAction action,
    List<int> ids, {
    BulkPriceChange? price,
  });
}
