import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';

abstract interface class CatalogRemoteDataSource {
  Future<MobileCatalogPageResponse> getListings({
    required CatalogFilter filter,
    required int page,
    required int size,
  });

  Future<MobileCatalogDetailResponse> getListing(int id);

  Future<MobileContactPhoneResponse> revealContactPhone(int id);

  Future<List<VehicleMakeResponse>> getMakes();

  Future<List<VehicleModelResponse>> getModels(String makeId);
}

final class ApiCatalogRemoteDataSource implements CatalogRemoteDataSource {
  const ApiCatalogRemoteDataSource(this._api);

  final MobileCatalogControllerApi _api;

  @override
  Future<MobileCatalogPageResponse> getListings({
    required CatalogFilter filter,
    required int page,
    required int size,
  }) async {
    final response = await _api.listings(
      make: filter.make,
      model: filter.model,
      yearMin: filter.yearMin,
      yearMax: filter.yearMax,
      priceMin: filter.priceMin,
      priceMax: filter.priceMax,
      page: page,
      size: size,
    );
    final data = response.data;
    if (data == null) throw const FormatException('Empty catalog response');
    return data;
  }

  @override
  Future<MobileCatalogDetailResponse> getListing(int id) async {
    final response = await _api.listing(id: id);
    final data = response.data;
    if (data == null) throw const FormatException('Empty listing response');
    return data;
  }

  @override
  Future<MobileContactPhoneResponse> revealContactPhone(int id) async {
    final response = await _api.revealContactPhone(id: id);
    final data = response.data;
    if (data == null) throw const FormatException('Empty phone response');
    return data;
  }

  @override
  Future<List<VehicleMakeResponse>> getMakes() async =>
      (await _api.makes()).data ?? const [];

  @override
  Future<List<VehicleModelResponse>> getModels(String makeId) async =>
      (await _api.models(makeId: makeId)).data ?? const [];
}
