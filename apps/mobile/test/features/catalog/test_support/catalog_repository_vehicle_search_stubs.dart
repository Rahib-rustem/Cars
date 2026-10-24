import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_config.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_grouped_makes.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_repository.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/listing_report_reason.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/vehicle_option.dart';

/// Default vehicle-search stubs for lightweight test doubles.
mixin CatalogRepositoryVehicleSearchStubs implements CatalogRepository {
  @override
  Future<Result<CatalogConfig>> getConfig() async =>
      const Success(CatalogConfig.fallback());

  @override
  Future<Result<List<VehicleOption>>> searchMakes(String query) async =>
      getMakes();

  @override
  Future<Result<CatalogGroupedMakes>> getGroupedMakes() async {
    final makes = await getMakes();
    return switch (makes) {
      Success(value: final items) => Success(
        CatalogGroupedMakes(popular: items, other: const []),
      ),
      Failure(failure: final failure) => Failure(failure),
    };
  }

  @override
  Future<Result<List<VehicleOption>>> searchModels(
    String makeId, {
    String query = '',
  }) async => getModels(makeId);

  @override
  Future<Result<void>> reportListing(
    int id,
    ListingReportReason reason,
    String? message,
  ) async => const Success(null);

  @override
  Future<Result<bool>> hasReportedListing(int id) async => const Success(false);

  @override
  Future<Result<void>> recordView(int id) async => const Success(null);
}
