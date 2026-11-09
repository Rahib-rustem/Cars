import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

abstract interface class ListingManagementRemoteDataSource {
  Future<void> markSold(int listingId);

  Future<void> delete(int listingId);

  Future<CarResponse> bump(int listingId);

  Future<BulkListingResponse> bulk(BulkListingRequest request);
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

  @override
  Future<CarResponse> bump(int listingId) async {
    final response = await _api.bump(id: listingId);
    final data = response.data;
    if (data == null) throw const FormatException('Bump response is empty');
    return data;
  }

  @override
  Future<BulkListingResponse> bulk(BulkListingRequest request) async {
    final data = (await _api.bulk(bulkListingRequest: request)).data;
    if (data == null) throw const FormatException('Bulk response is empty');
    return data;
  }
}
