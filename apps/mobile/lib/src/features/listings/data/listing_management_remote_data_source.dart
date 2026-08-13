import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

abstract interface class ListingManagementRemoteDataSource {
  Future<void> markSold(int listingId);

  Future<void> delete(int listingId);
}

final class ApiListingManagementRemoteDataSource
    implements ListingManagementRemoteDataSource {
  const ApiListingManagementRemoteDataSource(this._api);

  final MobileListingsApi _api;

  @override
  Future<void> markSold(int listingId) async {
    await _api.markSold(id: listingId);
  }

  @override
  Future<void> delete(int listingId) async {
    await _api.deleteListing(id: listingId);
  }
}
