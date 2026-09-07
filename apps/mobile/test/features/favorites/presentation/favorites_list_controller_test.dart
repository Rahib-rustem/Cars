import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_page.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_listing.dart';
import 'package:avtoline_mobile/src/features/favorites/domain/favorites_repository.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/favorites_list_controller.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('load populates the page on success', () async {
    final repository = _QueuedFavoritesRepository([
      const Success(
        CatalogPage(
          items: [CatalogListing(id: 1, make: 'BMW', model: 'X5')],
          page: 0,
          totalPages: 1,
          totalItems: 1,
          hasNextPage: false,
        ),
      ),
    ]);
    final controller = FavoritesListController(repository);

    await controller.load();

    expect(controller.page?.items.single.id, 1);
    expect(controller.loading, isFalse);
    expect(controller.failure, isNull);
  });

  test('load surfaces a failure and clears any previous page', () async {
    final repository = _QueuedFavoritesRepository([
      const Failure(NetworkFailure()),
    ]);
    final controller = FavoritesListController(repository);

    await controller.load();

    expect(controller.page, isNull);
    expect(controller.failure, isA<NetworkFailure>());
  });

  test('loadMore appends items and preserves pagination metadata', () async {
    final repository = _QueuedFavoritesRepository([
      const Success(
        CatalogPage(
          items: [CatalogListing(id: 1, make: 'BMW', model: 'X5')],
          page: 0,
          totalPages: 2,
          totalItems: 2,
          hasNextPage: true,
        ),
      ),
      const Success(
        CatalogPage(
          items: [CatalogListing(id: 2, make: 'Audi', model: 'Q7')],
          page: 1,
          totalPages: 2,
          totalItems: 2,
          hasNextPage: false,
        ),
      ),
    ]);
    final controller = FavoritesListController(repository);

    await controller.load();
    await controller.loadMore();

    expect(controller.page?.items.map((item) => item.id), [1, 2]);
    expect(controller.page?.hasNextPage, isFalse);
  });

  test(
    'a loadMore failure keeps existing items and sets partialFailure',
    () async {
      final repository = _QueuedFavoritesRepository([
        const Success(
          CatalogPage(
            items: [CatalogListing(id: 1, make: 'BMW', model: 'X5')],
            page: 0,
            totalPages: 2,
            totalItems: 2,
            hasNextPage: true,
          ),
        ),
        const Failure(NetworkFailure()),
      ]);
      final controller = FavoritesListController(repository);

      await controller.load();
      await controller.loadMore();

      expect(controller.page?.items.single.id, 1);
      expect(controller.partialFailure, isTrue);
      expect(controller.failure, isNull);
    },
  );

  test('loadMore is a no-op when there is no next page', () async {
    final repository = _QueuedFavoritesRepository([
      const Success(
        CatalogPage(
          items: [CatalogListing(id: 1, make: 'BMW', model: 'X5')],
          page: 0,
          totalPages: 1,
          totalItems: 1,
          hasNextPage: false,
        ),
      ),
    ]);
    final controller = FavoritesListController(repository);
    await controller.load();

    await controller.loadMore();

    expect(repository.pageRequests, [0]);
  });
}

final class _QueuedFavoritesRepository implements FavoritesRepository {
  _QueuedFavoritesRepository(this._results);

  final List<Result<CatalogPage>> _results;
  final List<int> pageRequests = [];
  int _index = 0;

  @override
  Future<Result<Set<int>>> getFavoriteIds() async => const Success({});

  @override
  Future<Result<void>> setFavorite(
    int listingId, {
    required bool favorite,
  }) async => const Success(null);

  @override
  Future<Result<CatalogPage>> getFavorites({
    int page = 0,
    int size = 20,
  }) async {
    pageRequests.add(page);
    return _results[_index++];
  }
}
