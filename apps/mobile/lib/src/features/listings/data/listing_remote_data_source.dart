import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

abstract interface class ListingRemoteDataSource {
  Future<MobileListingPageResponse> mine({
    required int page,
    required int size,
  });

  Future<CarResponse> forEditing(int listingId);

  Future<CarResponse> create(CreateCarRequest request, String submissionKey);

  Future<CarResponse> update(int id, CreateCarRequest request);

  Future<PriceOutlierAssessment> assessPrice(PriceAssessmentRequest request);

  Future<CustomsDutyEstimate> customsPreview(CustomsDutyRequest request);
}

final class ApiListingRemoteDataSource implements ListingRemoteDataSource {
  const ApiListingRemoteDataSource(this._api);

  final MobileListingsApi _api;

  @override
  Future<PriceOutlierAssessment> assessPrice(
    PriceAssessmentRequest request,
  ) async {
    final value = (await _api.assessPrice(
      priceAssessmentRequest: request,
    )).data;
    if (value == null) {
      throw const FormatException('Empty price assessment response');
    }
    return value;
  }

  @override
  Future<CustomsDutyEstimate> customsPreview(CustomsDutyRequest request) async {
    final value = (await _api.customsPreview(customsDutyRequest: request)).data;
    if (value?.totalAzn == null) {
      throw const FormatException('Empty customs preview response');
    }
    return value!;
  }

  @override
  Future<CarResponse> forEditing(int listingId) async {
    final value = (await _api.listingForEditing(id: listingId)).data;
    if (value?.id == null) {
      throw const FormatException('Empty listing response');
    }
    return value!;
  }

  @override
  Future<MobileListingPageResponse> mine({
    required int page,
    required int size,
  }) async {
    final value = (await _api.myListings(page: page, size: size)).data;
    if (value == null) throw const FormatException('Empty listings response');
    return value;
  }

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
