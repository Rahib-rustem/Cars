import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

abstract interface class FavoritesRemoteDataSource {
  Future<List<int>> getFavoriteIds();

  Future<void> setFavorite(int listingId, {required bool favorite});
}

final class ApiFavoritesRemoteDataSource implements FavoritesRemoteDataSource {
  const ApiFavoritesRemoteDataSource(this._api);

  final MobileFavoritesControllerApi _api;

  @override
  Future<List<int>> getFavoriteIds() async =>
      (await _api.ids()).data ?? const [];

  @override
  Future<void> setFavorite(int listingId, {required bool favorite}) async {
    if (favorite) {
      await _api.add(listingId: listingId);
    } else {
      await _api.remove(listingId: listingId);
    }
  }
}
