import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

abstract interface class ListingRemoteDataSource {
  Future<CarResponse> create(CreateCarRequest request, String submissionKey);

  Future<CarResponse> update(int id, CreateCarRequest request);
}

final class ApiListingRemoteDataSource implements ListingRemoteDataSource {
  const ApiListingRemoteDataSource(this._api);

  final MobileListingsApi _api;

  @override
  Future<CarResponse> create(
    CreateCarRequest request,
    String submissionKey,
  ) async {
    final value = (await _api.createListing(
      idempotencyKey: submissionKey,
      createCarRequest: request,
    )).data;
    if (value?.id == null) {
      throw const FormatException('Empty listing response');
    }
    return value!;
  }

  @override
  Future<CarResponse> update(int id, CreateCarRequest request) async {
    final value = (await _api.updateListing(
      id: id,
      createCarRequest: request,
    )).data;
    if (value?.id == null) {
      throw const FormatException('Empty listing response');
    }
    return value!;
  }
}
