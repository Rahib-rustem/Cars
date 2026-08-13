import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

abstract interface class ListingCatalogRemoteDataSource {
  Future<List<VehicleMakeResponse>> getMakes();

  Future<List<VehiclePickerModelResponse>> getModels(String makeId);
}

final class ApiListingCatalogRemoteDataSource
    implements ListingCatalogRemoteDataSource {
  const ApiListingCatalogRemoteDataSource(this._api);

  final MobileCatalogControllerApi _api;

  @override
  Future<List<VehicleMakeResponse>> getMakes() async =>
      (await _api.makes()).data ?? const [];

  @override
  Future<List<VehiclePickerModelResponse>> getModels(String makeId) async =>
      (await _api.pickerModels(makeId: makeId)).data ?? const [];
}
