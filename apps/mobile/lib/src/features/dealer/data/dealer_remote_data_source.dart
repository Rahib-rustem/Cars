import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

abstract interface class DealerRemoteDataSource {
  Future<MobileDealerProfileResponse> getProfile(String slug);

  Future<MobileDealerSummaryPageResponse> getDealers({
    String? search,
    required int page,
    required int size,
  });

  Future<MobileCatalogPageResponse> getDealerListings({
    required int dealerId,
    String? make,
    required int page,
    required int size,
  });

  Future<List<DealerMakeCount>> getDealerMakes(int dealerId);
}

final class ApiDealerRemoteDataSource implements DealerRemoteDataSource {
  const ApiDealerRemoteDataSource(this._api);

  final MobileDealerApi _api;

  @override
  Future<MobileDealerProfileResponse> getProfile(String slug) async {
    final response = await _api.getProfile(slug: slug);
    final data = response.data;
    if (data == null) throw const FormatException('Empty dealer response');
    return data;
  }

  @override
  Future<MobileDealerSummaryPageResponse> getDealers({
    String? search,
    required int page,
    required int size,
  }) async {
    final response = await _api.getDealers(
      pageable: Pageable(page: page, size: size),
      search: search,
    );
    final data = response.data;
    if (data == null) throw const FormatException('Empty dealers response');
    return data;
  }

  @override
  Future<MobileCatalogPageResponse> getDealerListings({
    required int dealerId,
    String? make,
    required int page,
    required int size,
  }) async {
    final response = await _api.getDealerListings(
      dealerId: dealerId,
      make: make,
      pageable: Pageable(page: page, size: size),
    );
    final data = response.data;
    if (data == null) {
      throw const FormatException('Empty dealer listings response');
    }
    return data;
  }

  @override
  Future<List<DealerMakeCount>> getDealerMakes(int dealerId) async {
    final response = await _api.getDealerMakes(dealerId: dealerId);
    final data = response.data;
    if (data == null)
      throw const FormatException('Empty dealer makes response');
    return data;
  }
}
