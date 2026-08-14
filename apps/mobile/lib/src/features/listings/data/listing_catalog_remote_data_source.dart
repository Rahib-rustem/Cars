import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/features/listings/domain/listing_vehicle_profile.dart';

abstract interface class ListingCatalogRemoteDataSource {
  Future<List<VehicleMakeResponse>> getMakes();

  Future<List<VehiclePickerModelResponse>> getModels(String makeId);

  Future<VehicleMetaResponse> getMeta();

  Future<VehicleModelProfileResponse> getProfile(
    ListingVehicleProfileQuery query,
  );

  Future<List<CityResponse>> getCities({String? search});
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

  @override
  Future<VehicleMetaResponse> getMeta() async {
    final data = (await _api.meta()).data;
    if (data == null) throw const FormatException('Empty vehicle metadata');
    return data;
  }

  @override
  Future<VehicleModelProfileResponse> getProfile(
    ListingVehicleProfileQuery query,
  ) async {
    final response = await _api.modelProfile(
      makeId: query.makeId,
      modelId: query.modelId,
      modelName: query.modelName,
      year: query.year,
      generationId: query.generationId,
      categoryId: query.categoryId,
      fuelTypeId: query.fuelTypeId,
      gearId: query.gearId,
      transmissionId: query.transmissionId,
    );
    final data = response.data;
    if (data == null) throw const FormatException('Empty vehicle profile');
    return data;
  }

  @override
  Future<List<CityResponse>> getCities({String? search}) async =>
      (await _api.cities(search: search)).data ?? const [];
}
