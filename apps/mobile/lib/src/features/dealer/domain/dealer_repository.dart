import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_page.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_page.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_profile.dart';

abstract interface class DealerRepository {
  Future<Result<DealerProfile>> getProfile(String slug);

  Future<Result<DealerPage>> getDealers({
    String? search,
    int page = 0,
    int size = 12,
  });

  /// Same [CatalogPage]/[CatalogListing] shape the main catalog grid
  /// renders — a dealer's own listings come back in the identical DTO
  /// shape, so they render through the same CatalogListingCard widget.
  Future<Result<CatalogPage>> getDealerListings({
    required int dealerId,
    int page = 0,
    int size = 12,
  });
}
