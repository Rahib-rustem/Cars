import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

abstract interface class FavoritesRemoteDataSource {
  Future<List<int>> getFavoriteIds();

  Future<void> setFavorite(int listingId, {required bool favorite});

  Future<MobileCatalogPageResponse> getFavorites({
    required int page,
    required int size,
  });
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

  @override
  Future<MobileCatalogPageResponse> getFavorites({
    required int page,
    required int size,
  }) async {
    final response = await _api.favorites(page: page, size: size);
    final data = response.data;
    if (data == null) throw const FormatException('Empty favorites response');
    return data;
  }
}
