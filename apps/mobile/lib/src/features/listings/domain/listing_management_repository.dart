import 'package:avtoline_mobile/src/core/result/result.dart';

abstract interface class ListingManagementRepository {
  Future<Result<void>> markSold(int listingId);

  Future<Result<void>> delete(int listingId);

  Future<Result<DateTime>> bump(int listingId);
}
