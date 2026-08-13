import 'package:avtoline_mobile/src/core/result/result.dart';

abstract interface class FavoritesRepository {
  Future<Result<Set<int>>> getFavoriteIds();

  Future<Result<void>> setFavorite(int listingId, {required bool favorite});
}
