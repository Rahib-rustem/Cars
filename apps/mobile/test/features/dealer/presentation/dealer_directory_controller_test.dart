import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_page.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_page.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_profile.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_make.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_repository.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_summary.dart';
import 'package:avtoline_mobile/src/features/dealer/presentation/dealer_directory_controller.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('load populates the page on success', () async {
    final repository = _QueuedDealerRepository([
      const Success(
        DealerPage(
          items: [
            DealerSummary(
              id: 1,
              companyName: 'Avtoline Motors',
              slug: 'avtoline-motors',
            ),
          ],
          page: 0,
          totalPages: 1,
          totalItems: 1,
          hasNextPage: false,
        ),
      ),
    ]);
    final controller = DealerDirectoryController(repository);

    await controller.load();

    expect(controller.page?.items.single.companyName, 'Avtoline Motors');
    expect(controller.loading, isFalse);
    expect(controller.failure, isNull);
  });

  test('load surfaces a failure and clears any previous page', () async {
    final repository = _QueuedDealerRepository([
      const Failure(NetworkFailure()),
    ]);
    final controller = DealerDirectoryController(repository);

    await controller.load();

    expect(controller.page, isNull);
    expect(controller.failure, isA<NetworkFailure>());
  });

  test(
    'applySearch restarts pagination with the trimmed search term',
    () async {
      final repository = _QueuedDealerRepository([
        const Success(
          DealerPage(
            items: [],
            page: 0,
            totalPages: 0,
            totalItems: 0,
            hasNextPage: false,
          ),
        ),
      ]);
      final controller = DealerDirectoryController(repository);

      await controller.applySearch('  avtoline  ');

      expect(repository.searches, ['avtoline']);
    },
  );

  test('an empty search term is sent as null, not an empty string', () async {
    final repository = _QueuedDealerRepository([
      const Success(
        DealerPage(
          items: [],
          page: 0,
          totalPages: 0,
          totalItems: 0,
          hasNextPage: false,
        ),
      ),
    ]);
    final controller = DealerDirectoryController(repository);

    await controller.applySearch('   ');

    expect(repository.searches, [null]);
  });

  test('loadMore appends items and preserves pagination metadata', () async {
    final repository = _QueuedDealerRepository([
      const Success(
        DealerPage(
          items: [
            DealerSummary(
              id: 1,
              companyName: 'Avtoline Motors',
              slug: 'avtoline-motors',
            ),
          ],
          page: 0,
          totalPages: 2,
          totalItems: 2,
          hasNextPage: true,
        ),
      ),
      const Success(
        DealerPage(
          items: [
            DealerSummary(id: 2, companyName: 'Baku Auto', slug: 'baku-auto'),
          ],
          page: 1,
          totalPages: 2,
          totalItems: 2,
          hasNextPage: false,
        ),
      ),
    ]);
    final controller = DealerDirectoryController(repository);

    await controller.load();
    await controller.loadMore();

    expect(controller.page?.items.map((item) => item.id), [1, 2]);
    expect(controller.page?.hasNextPage, isFalse);
  });

  test(
    'a loadMore failure keeps existing items and sets partialFailure',
    () async {
      final repository = _QueuedDealerRepository([
        const Success(
          DealerPage(
            items: [
              DealerSummary(
                id: 1,
                companyName: 'Avtoline Motors',
                slug: 'avtoline-motors',
              ),
            ],
            page: 0,
            totalPages: 2,
            totalItems: 2,
            hasNextPage: true,
          ),
        ),
        const Failure(NetworkFailure()),
      ]);
      final controller = DealerDirectoryController(repository);

      await controller.load();
      await controller.loadMore();

      expect(controller.page?.items.single.id, 1);
      expect(controller.partialFailure, isTrue);
      expect(controller.failure, isNull);
    },
  );
}

final class _QueuedDealerRepository implements DealerRepository {
  _QueuedDealerRepository(this._results);

  final List<Result<DealerPage>> _results;
  final List<String?> searches = [];
  int _index = 0;

  @override
  Future<Result<DealerProfile>> getProfile(String slug) =>
      throw UnimplementedError();

  @override
  Future<Result<DealerPage>> getDealers({
    String? search,
    int page = 0,
    int size = 12,
  }) async {
    searches.add(search);
    return _results[_index++];
  }

  @override
  Future<Result<CatalogPage>> getDealerListings({
    required int dealerId,
    String? make,
    int page = 0,
    int size = 12,
  }) => throw UnimplementedError();

  @override
  Future<Result<List<DealerMake>>> getDealerMakes(int dealerId) async =>
      const Success(<DealerMake>[]);
}
