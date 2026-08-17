import 'dart:async';

import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_page.dart';
import 'package:avtoline_mobile/src/features/favorites/domain/favorites_repository.dart';
import 'package:avtoline_mobile/src/features/favorites/presentation/favorites_controller.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('sync replaces local state with the server state', () async {
    final repository = _FavoritesRepository(ids: const Success({3, 7}));
    final controller = FavoritesController(repository, authenticated: false);

    expect(
      await controller.toggle(3),
      FavoriteToggleResult.authenticationRequired,
    );
    expect(repository.mutations, isEmpty);

    final authenticated = FavoritesController(repository, authenticated: true);
    await authenticated.sync();

    expect(authenticated.contains(3), isTrue);
    expect(authenticated.contains(7), isTrue);
  });

  test('toggle updates immediately and blocks duplicate taps', () async {
    final mutation = Completer<Result<void>>();
    final repository = _FavoritesRepository(
      ids: const Success({}),
      mutation: mutation,
    );
    final controller = FavoritesController(repository, authenticated: true);

    final first = controller.toggle(42);
    expect(controller.contains(42), isTrue);
    expect(controller.isPending(42), isTrue);
    expect(await controller.toggle(42), FavoriteToggleResult.busy);
    expect(repository.mutations, [(42, true)]);

    mutation.complete(const Success(null));
    expect(await first, FavoriteToggleResult.updated);
    expect(controller.contains(42), isTrue);
    expect(controller.isPending(42), isFalse);
  });

  test('failed mutation rolls optimistic state back', () async {
    final repository = _FavoritesRepository(
      ids: const Success({9}),
      mutationResult: const Failure(NetworkFailure()),
    );
    final controller = FavoritesController(repository, authenticated: true);
    await controller.sync();

    expect(await controller.toggle(9), FavoriteToggleResult.rolledBack);
    expect(controller.contains(9), isTrue);
    expect(controller.failure, isA<NetworkFailure>());
  });
}

final class _FavoritesRepository implements FavoritesRepository {
  _FavoritesRepository({
    required this.ids,
    this.mutation,
    this.mutationResult = const Success(null),
  });

  final Result<Set<int>> ids;
  final Completer<Result<void>>? mutation;
  final Result<void> mutationResult;
  final List<(int, bool)> mutations = [];

  @override
  Future<Result<Set<int>>> getFavoriteIds() async => ids;

  @override
  Future<Result<void>> setFavorite(int listingId, {required bool favorite}) {
    mutations.add((listingId, favorite));
    return mutation?.future ?? Future.value(mutationResult);
  }

  @override
  Future<Result<CatalogPage>> getFavorites({int page = 0, int size = 20}) =>
      throw UnimplementedError();
}
