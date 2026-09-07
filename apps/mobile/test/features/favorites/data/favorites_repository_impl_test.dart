import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_page.dart';
import 'package:avtoline_mobile/src/features/favorites/data/favorites_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/favorites/data/favorites_repository_impl.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

void main() {
  test('deduplicates favorite ids from the remote list', () async {
    final repository = FavoritesRepositoryImpl(
      _Remote(ids: [1, 2, 2, 3]),
      const FailureMapper(),
    );

    final result = await repository.getFavoriteIds();

    expect((result as Success<Set<int>>).value, {1, 2, 3});
  });

  test('maps a remote failure instead of throwing', () async {
    final repository = FavoritesRepositoryImpl(
      _Remote(idsError: StateError('boom')),
      const FailureMapper(),
    );

    final result = await repository.getFavoriteIds();

    expect(result, isA<Failure<Set<int>>>());
    expect((result as Failure<Set<int>>).failure, isA<UnexpectedFailure>());
  });

  test('setFavorite forwards the listing id and desired state', () async {
    final remote = _Remote(ids: const []);
    final repository = FavoritesRepositoryImpl(remote, const FailureMapper());

    final result = await repository.setFavorite(42, favorite: true);

    expect(result, isA<Success<void>>());
    expect(remote.setCalls, [(42, true)]);
  });

  test('setFavorite maps a remote failure instead of throwing', () async {
    final repository = FavoritesRepositoryImpl(
      _Remote(ids: const [], setError: StateError('boom')),
      const FailureMapper(),
    );

    final result = await repository.setFavorite(42, favorite: false);

    expect(result, isA<Failure<void>>());
  });

  test(
    'getFavorites maps a generated page into stable domain models',
    () async {
      final repository = FavoritesRepositoryImpl(
        _Remote(
          ids: const [],
          page: MobileCatalogPageResponse(
            items: [
              MobileCatalogListingResponse(
                id: 7,
                make: 'Toyota',
                model: 'Camry',
              ),
            ],
            page: 0,
            totalPages: 2,
            totalItems: 21,
            hasNextPage: true,
          ),
        ),
        const FailureMapper(),
      );

      final result = await repository.getFavorites();

      expect(result, isA<Success<CatalogPage>>());
      final page = (result as Success<CatalogPage>).value;
      expect(page.items.single.id, 7);
      expect(page.items.single.title, 'Toyota Camry');
      expect(page.hasNextPage, isTrue);
      expect(page.totalItems, 21);
    },
  );

  test('getFavorites maps a remote failure instead of throwing', () async {
    final repository = FavoritesRepositoryImpl(
      _Remote(ids: const [], pageError: StateError('boom')),
      const FailureMapper(),
    );

    final result = await repository.getFavorites();

    expect(result, isA<Failure<CatalogPage>>());
    expect((result as Failure<CatalogPage>).failure, isA<UnexpectedFailure>());
  });
}

final class _Remote implements FavoritesRemoteDataSource {
  _Remote({
    this.ids = const [],
    this.idsError,
    this.setError,
    this.page,
    this.pageError,
  });

  final List<int> ids;
  final Object? idsError;
  final Object? setError;
  final MobileCatalogPageResponse? page;
  final Object? pageError;
  final setCalls = <(int, bool)>[];

  @override
  Future<List<int>> getFavoriteIds() async {
    if (idsError != null) throw idsError!;
    return ids;
  }

  @override
  Future<void> setFavorite(int listingId, {required bool favorite}) async {
    if (setError != null) throw setError!;
    setCalls.add((listingId, favorite));
  }

  @override
  Future<MobileCatalogPageResponse> getFavorites({
    required int page,
    required int size,
  }) async {
    if (pageError != null) throw pageError!;
    return this.page!;
  }
}
