import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_page.dart';

abstract interface class FavoritesRepository {
  Future<Result<Set<int>>> getFavoriteIds();

  Future<Result<void>> setFavorite(int listingId, {required bool favorite});

  /// Same paginated shape the catalog grid uses — favorites render through
  /// the same [CatalogListingCard], not a bespoke widget.
  Future<Result<CatalogPage>> getFavorites({int page = 0, int size = 20});
}
