import 'package:test/test.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

/// tests for MobileFavoritesControllerApi
void main() {
  final instance = AvtolineMobileApi().getMobileFavoritesControllerApi();

  group(MobileFavoritesControllerApi, () {
    //Future<FavoriteStatusResponse> add(int listingId) async
    test('test add', () async {
      // TODO
    });

    //Future<MobileCatalogPageResponse> favorites({ int page, int size }) async
    test('test favorites', () async {
      // TODO
    });

    //Future<List<int>> ids() async
    test('test ids', () async {
      // TODO
    });

    //Future<FavoriteStatusResponse> remove(int listingId) async
    test('test remove', () async {
      // TODO
    });
  });
}
