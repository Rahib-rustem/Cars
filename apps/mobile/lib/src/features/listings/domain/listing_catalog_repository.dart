import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/listings/domain/listing_catalog_option.dart';

abstract interface class ListingCatalogRepository {
  Future<Result<List<ListingCatalogOption>>> getMakes();

  Future<Result<List<ListingCatalogOption>>> getModels(String makeId);
}
