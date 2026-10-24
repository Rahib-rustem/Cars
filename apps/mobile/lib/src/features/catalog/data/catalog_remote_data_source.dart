import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/listing_report_reason.dart';

abstract interface class CatalogRemoteDataSource {
  Future<MobileCatalogPageResponse> getListings({
    required CatalogFilter filter,
    required int page,
    required int size,
  });

  Future<MobileCatalogDetailResponse> getListing(int id);

  Future<MobileContactPhoneResponse> revealContactPhone(int id);

  Future<void> recordView(int id);

  Future<void> reportListing(int id, ListingReportReason reason, String? message);

  Future<bool> hasReportedListing(int id);

  Future<List<VehicleMakeResponse>> getMakes();

  Future<List<VehicleMakeResponse>> searchMakes(String query);

  Future<VehicleMakesGroupedResponse> getGroupedMakes();

  /// The "picker" variant (not the plain `/models` list) — carries the
  /// `suggested` flag the create-listing form already uses to show the
  /// most common models in the Azerbaijan market first.
  Future<List<VehiclePickerModelResponse>> getModels(String makeId);

  Future<List<VehiclePickerModelResponse>> searchModels(
    String makeId, {
    String query = '',
  });

  Future<VehicleMetaResponse> getMeta();

  Future<List<CityResponse>> getCities({String? search});

  Future<MobileCatalogConfigResponse> getConfig();
}

final class ApiCatalogRemoteDataSource implements CatalogRemoteDataSource {
  const ApiCatalogRemoteDataSource(this._api, this._listingsApi);

  final MobileCatalogControllerApi _api;
  // Reports live on MobileListingController (POST /listings/{id}/reports) —
  // a different generated client than the catalog browsing endpoints above,
  // shared with the listings-authoring feature via mobileListingsApiProvider.
  final MobileListingsApi _listingsApi;

  @override
  Future<MobileCatalogPageResponse> getListings({
    required CatalogFilter filter,
    required int page,
    required int size,
  }) async {
    final response = await _api.listings(
      id: filter.id,
      make: filter.make,
      model: filter.model,
      yearMin: filter.yearMin,
      yearMax: filter.yearMax,
      priceMin: filter.priceMin,
      priceMax: filter.priceMax,
      mileageMin: filter.mileageMin,
      mileageMax: filter.mileageMax,
      fuelType: filter.fuelType,
      transmission: filter.transmission,
      condition: filter.condition,
      bodyType: filter.bodyType,
      location: filter.location,
      availableByOrder: filter.availableByOrder,
      creditAvailable: filter.creditAvailable,
      barterPossible: filter.barterPossible,
      color: filter.color,
      drivetrain: filter.drivetrain,
      engineSizeMin: filter.engineSizeMin?.toString(),
      engineSizeMax: filter.engineSizeMax?.toString(),
      horsepowerMin: filter.horsepowerMin,
      horsepowerMax: filter.horsepowerMax,
      seats: filter.seats,
      marketId: filter.marketId,
      sellerType: filter.sellerType,
      extras: filter.extras.isEmpty ? null : filter.extras,
      hasHit: filter.hasHit,
      painted: filter.painted,
      forParts: filter.forParts,
      vinVerified: filter.vinVerified,
      doors: filter.doors,
      sort: filter.sort,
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
  Future<void> recordView(int id) async {
    await _api.recordView(id: id);
  }

  @override
  Future<MobileContactPhoneResponse> revealContactPhone(int id) async {
    final response = await _api.revealContactPhone(id: id);
    final data = response.data;
    if (data == null) throw const FormatException('Empty phone response');
    return data;
  }

  @override
  Future<void> reportListing(
    int id,
    ListingReportReason reason,
    String? message,
  ) async {
    await _listingsApi.report(
      id: id,
      reportListingRequest: ReportListingRequest(
        reason: _toApiReason(reason),
        message: message,
      ),
    );
  }

  @override
  Future<bool> hasReportedListing(int id) async {
    final response = await _listingsApi.hasReported(id: id);
    return response.data?.reported ?? false;
  }

  static ReportListingRequestReasonEnum _toApiReason(
    ListingReportReason reason,
  ) => switch (reason) {
    ListingReportReason.spam => ReportListingRequestReasonEnum.SPAM,
    ListingReportReason.misleadingPrice =>
      ReportListingRequestReasonEnum.MISLEADING_PRICE,
    ListingReportReason.alreadySold =>
      ReportListingRequestReasonEnum.ALREADY_SOLD,
    ListingReportReason.fraud => ReportListingRequestReasonEnum.FRAUD,
    ListingReportReason.inappropriateContent =>
      ReportListingRequestReasonEnum.INAPPROPRIATE_CONTENT,
    ListingReportReason.duplicateListing =>
      ReportListingRequestReasonEnum.DUPLICATE_LISTING,
    ListingReportReason.wrongCategory =>
      ReportListingRequestReasonEnum.WRONG_CATEGORY,
    ListingReportReason.other => ReportListingRequestReasonEnum.OTHER,
  };

  @override
  Future<List<VehicleMakeResponse>> getMakes() async =>
      (await _api.makes(limit: 100)).data ?? const [];

  @override
  Future<List<VehicleMakeResponse>> searchMakes(String query) async =>
      (await _api.makes(q: query.trim(), limit: 100)).data ?? const [];

  @override
  Future<VehicleMakesGroupedResponse> getGroupedMakes() async {
    final data = (await _api.groupedMakes()).data;
    if (data == null) throw const FormatException('Empty grouped makes');
    return data;
  }

  @override
  Future<List<VehiclePickerModelResponse>> getModels(String makeId) async =>
      (await _api.pickerModels(makeId: makeId)).data ?? const [];

  @override
  Future<List<VehiclePickerModelResponse>> searchModels(
    String makeId, {
    String query = '',
  }) async =>
      (await _api.pickerModels(makeId: makeId, q: query.trim())).data ??
      const [];

  @override
  Future<VehicleMetaResponse> getMeta() async {
    final data = (await _api.meta()).data;
    if (data == null) throw const FormatException('Empty meta response');
    return data;
  }

  @override
  Future<List<CityResponse>> getCities({String? search}) async =>
      (await _api.cities(search: search)).data ?? const [];

  @override
  Future<MobileCatalogConfigResponse> getConfig() async {
    final response = await _api.config();
    final data = response.data;
    if (data == null) {
      throw const FormatException('Empty catalog config response');
    }
    return data;
  }
}
