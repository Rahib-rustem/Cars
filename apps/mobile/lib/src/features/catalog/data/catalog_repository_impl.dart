import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_grouped_makes.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_config.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_detail.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_media.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_meta.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_page.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_repository.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/listing_report_reason.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/vehicle_option.dart';
import 'package:avtoline_mobile/src/features/catalog/data/catalog_listing_mapper.dart';
import 'package:avtoline_mobile/src/features/catalog/data/catalog_remote_data_source.dart';

final class CatalogRepositoryImpl implements CatalogRepository {
  const CatalogRepositoryImpl(this._remote, this._failureMapper);

  final CatalogRemoteDataSource _remote;
  final FailureMapper _failureMapper;

  @override
  Future<Result<CatalogPage>> getListings({
    CatalogFilter filter = const CatalogFilter(),
    int page = 0,
    int size = 12,
  }) async {
    try {
      final response = await _remote.getListings(
        filter: filter,
        page: page,
        size: size,
      );
      return Success(
        CatalogPage(
          items: (response.items ?? const []).map(mapCatalogListing).toList(),
          page: response.page ?? page,
          totalPages: response.totalPages ?? 0,
          totalItems: response.totalItems ?? 0,
          hasNextPage: response.hasNextPage ?? false,
        ),
      );
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  @override
  Future<Result<CatalogDetail>> getListing(int id) async {
    try {
      return Success(_mapDetail(await _remote.getListing(id)));
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  @override
  Future<Result<String>> revealContactPhone(int id) async {
    try {
      final phone = (await _remote.revealContactPhone(id)).phone?.trim();
      if (phone == null || phone.isEmpty) {
        throw const FormatException('Listing phone is missing');
      }
      return Success(phone);
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  @override
  Future<Result<void>> recordView(int id) async {
    try {
      await _remote.recordView(id);
      return const Success(null);
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  @override
  Future<Result<void>> reportListing(
    int id,
    ListingReportReason reason,
    String? message,
  ) async {
    try {
      await _remote.reportListing(id, reason, message);
      return const Success(null);
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  @override
  Future<Result<bool>> hasReportedListing(int id) async {
    try {
      return Success(await _remote.hasReportedListing(id));
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  @override
  Future<Result<List<VehicleOption>>> getMakes() =>
      _options(() => _remote.getMakes(), _makeOption);

  @override
  Future<Result<List<VehicleOption>>> searchMakes(String query) =>
      _options(() => _remote.searchMakes(query), _makeOption);

  @override
  Future<Result<CatalogGroupedMakes>> getGroupedMakes() async {
    try {
      final grouped = await _remote.getGroupedMakes();
      return Success(
        CatalogGroupedMakes(
          popular: (grouped.popular ?? const [])
              .where((item) => item.id != null && item.name != null)
              .map(_makeOption)
              .toList(),
          other: (grouped.other ?? const [])
              .where((item) => item.id != null && item.name != null)
              .map(_makeOption)
              .toList(),
        ),
      );
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  @override
  Future<Result<List<VehicleOption>>> getModels(String makeId) =>
      _options(() => _remote.getModels(makeId), _modelOption);

  @override
  Future<Result<List<VehicleOption>>> searchModels(
    String makeId, {
    String query = '',
  }) =>
      _options(() => _remote.searchModels(makeId, query: query), _modelOption);

  @override
  Future<Result<CatalogMeta>> getMeta() async {
    try {
      final meta = await _remote.getMeta();
      return Success(
        CatalogMeta(
          colors: (meta.colors ?? const [])
              .where((item) => item.id != null && item.name != null)
              .map(
                (item) => CatalogColorOption(
                  id: item.id!,
                  name: item.name!,
                  hex: item.hex,
                ),
              )
              .toList(),
          drivetrains: _vehicleOptions(meta.gears),
          markets: _vehicleOptions(meta.markets),
          extras: _vehicleOptions(meta.extras),
          seats: _vehicleOptions(meta.seats),
        ),
      );
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  @override
  Future<Result<List<VehicleOption>>> searchCities(String query) async {
    try {
      final cities = await _remote.getCities(
        search: query.trim().isEmpty ? null : query.trim(),
      );
      return Success(
        cities
            .where((city) => city.name?.trim().isNotEmpty ?? false)
            .map((city) => VehicleOption(id: city.name!, name: city.name!))
            .toList(),
      );
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  @override
  Future<Result<CatalogConfig>> getConfig() async {
    try {
      final response = await _remote.getConfig();
      return Success(
        CatalogConfig(
          orderListingsEnabled: response.orderListingsEnabled ?? false,
          showroomProgramEnabled: response.showroomProgramEnabled ?? true,
        ),
      );
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  List<VehicleOption> _vehicleOptions(List<VehicleOptionResponse>? source) =>
      (source ?? const [])
          .where((item) => item.id != null && item.name != null)
          .map((item) => VehicleOption(id: item.id!, name: item.name!))
          .toList();

  VehicleOption _makeOption(VehicleMakeResponse item) =>
      VehicleOption(id: item.id!, name: item.name!, logoUrl: item.logoUrl);

  VehicleOption _modelOption(VehiclePickerModelResponse item) => VehicleOption(
    id: item.id!,
    name: item.name!,
    featured: item.suggested ?? false,
  );

  Future<Result<List<VehicleOption>>> _options<T>(
    Future<List<T>> Function() load,
    VehicleOption Function(T item) map,
  ) async {
    try {
      final options = (await load()).map(map).toList();
      return Success(options);
    } on Object catch (error) {
      return Failure(_failureMapper.from(error));
    }
  }

  CatalogDetail _mapDetail(MobileCatalogDetailResponse source) {
    final id = source.id;
    if (id == null) throw const FormatException('Listing id is missing');
    final media =
        (source.media ?? const [])
            .where((item) => item.id != null && (item.url?.isNotEmpty ?? false))
            .map(
              (item) => CatalogMedia(
                id: item.id!,
                url: item.url!,
                type: item.type == MobileCatalogMediaResponseTypeEnum.VIDEO
                    ? CatalogMediaType.video
                    : CatalogMediaType.image,
                isPrimary: item.primary ?? false,
                displayOrder: item.displayOrder ?? 0,
                width: item.width,
                height: item.height,
              ),
            )
            .toList()
          ..sort(
            (left, right) => left.displayOrder.compareTo(right.displayOrder),
          );
    return CatalogDetail(
      id: id,
      make: source.make?.trim() ?? '',
      model: source.model?.trim() ?? '',
      media: media,
      year: source.year,
      price: source.price,
      currency: source.priceCurrency?.value,
      mileage: source.mileage,
      mileageUnit: source.mileageUnit,
      color: source.color,
      fuelType: source.fuelType,
      transmission: source.transmission,
      condition: source.condition,
      bodyType: source.bodyType,
      engineSize: source.engineSize,
      horsepower: source.horsepower,
      doors: source.doors,
      seats: source.seats,
      drivetrain: source.drivetrain,
      marketId: source.marketId,
      marketName: source.marketName,
      extras: source.extras ?? const [],
      hasHit: source.hasHit ?? false,
      painted: source.painted ?? false,
      forParts: source.forParts ?? false,
      vinVerified: source.vinVerified ?? false,
      availableByOrder: source.availableByOrder ?? false,
      customsIncluded: source.customsIncluded,
      bakuDeliveryPrice: source.bakuDeliveryPrice,
      bakuDeliveryCurrency: source.bakuDeliveryPriceCurrency?.value,
      customsDutyEstimate: source.customsDutyEstimate,
      creditAvailable: source.creditAvailable ?? false,
      barterPossible: source.barterPossible ?? false,
      sellerType: source.sellerType,
      viewCount: source.viewCount,
      createdAt: source.createdAt,
      location: source.location,
      description: source.description,
      dealerName: source.dealerName,
      dealerSlug: source.dealerSlug,
      dealerVerified: source.dealerVerified ?? false,
      dealerOfficialRepresentative:
          source.dealerOfficialRepresentative ?? false,
      isOfficial: source.isOfficial ?? false,
      hasShowroom: source.hasShowroom ?? false,
      contactName: source.contactName,
      ownerName: source.ownerName,
      ownerCreatedAt: source.ownerCreatedAt,
      ownerActiveListingCount: source.ownerActiveListingCount,
      slug: source.slug,
      status: source.status,
    );
  }
}
