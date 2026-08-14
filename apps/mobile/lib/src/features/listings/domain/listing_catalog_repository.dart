import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_option.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_vehicle_profile.dart';

/// Popular makes (always shown) plus the rest of the catalog (revealed via
/// a "show all" action) — see [ListingCatalogRepository.getMakesGrouped].
typedef ListingCatalogGroupedOptions = ({
  List<ListingCatalogOption> popular,
  List<ListingCatalogOption> other,
});

abstract interface class ListingCatalogRepository {
  Future<Result<List<ListingCatalogOption>>> getMakes({String? search});

  Future<Result<ListingCatalogGroupedOptions>> getMakesGrouped();

  Future<Result<List<ListingCatalogOption>>> getModels(String makeId);

  Future<Result<List<ListingCatalogOption>>> getColors();

  Future<Result<List<ListingCatalogOption>>> getMarkets();

  Future<Result<List<ListingCatalogOption>>> getExtras();

  Future<Result<List<ListingCatalogOption>>> getCities({String? search});

  Future<Result<ListingVehicleProfile>> getProfile(
    ListingVehicleProfileQuery query,
  );
}
