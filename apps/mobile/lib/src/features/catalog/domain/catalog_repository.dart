import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_config.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_grouped_makes.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_detail.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_meta.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_page.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/listing_report_reason.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/vehicle_option.dart';

abstract interface class CatalogRepository {
  Future<Result<CatalogPage>> getListings({
    CatalogFilter filter = const CatalogFilter(),
    int page = 0,
    int size = 12,
  });

  Future<Result<CatalogDetail>> getListing(int id);

  Future<Result<String>> revealContactPhone(int id);

  /// The detail screen was opened — counted on the server exactly like the
  /// web page's view beacon (once per IP and listing within its window).
  /// Fire-and-forget: the caller never waits for or reacts to the result.
  Future<Result<void>> recordView(int id);

  Future<Result<void>> reportListing(
    int id,
    ListingReportReason reason,
    String? message,
  );

  /// Lets the UI hide/disable the report action once this user has already
  /// reported this listing, instead of only finding out from a failed submit.
  Future<Result<bool>> hasReportedListing(int id);

  Future<Result<List<VehicleOption>>> getMakes();

  Future<Result<List<VehicleOption>>> searchMakes(String query);

  Future<Result<CatalogGroupedMakes>> getGroupedMakes();

  Future<Result<List<VehicleOption>>> getModels(String makeId);

  Future<Result<List<VehicleOption>>> searchModels(
    String makeId, {
    String query = '',
  });

  Future<Result<CatalogMeta>> getMeta();

  Future<Result<List<VehicleOption>>> searchCities(String query);

  Future<Result<CatalogConfig>> getConfig();
}
