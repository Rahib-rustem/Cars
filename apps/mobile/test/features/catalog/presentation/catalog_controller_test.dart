import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_meta.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_detail.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_listing.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_page.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_repository.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/vehicle_option.dart';
import 'package:avtoline_mobile/src/features/catalog/presentation/catalog_controller.dart';
import 'package:flutter_test/flutter_test.dart';

import '../test_support/catalog_repository_vehicle_search_stubs.dart';

void main() {
  test('loadMore appends items and preserves pagination metadata', () async {
    final repository = _QueuedCatalogRepository([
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
    final controller = CatalogController(repository);

    await controller.loadFirstPage();
    await controller.loadMore();

    expect(controller.catalog?.items.map((item) => item.id), [1, 2]);
    expect(controller.catalog?.page, 1);
    expect(controller.catalog?.hasNextPage, isFalse);
  });

  test('pagination failure keeps partial data available', () async {
    final repository = _QueuedCatalogRepository([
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
    final controller = CatalogController(repository);

    await controller.loadFirstPage();
    await controller.loadMore();

    expect(controller.catalog?.items.single.id, 1);
    expect(controller.partialFailure, isTrue);
    expect(controller.failure, isNull);
  });

  test('applying a filter restarts pagination from the first page', () async {
    final repository = _QueuedCatalogRepository([
      const Success(
        CatalogPage(
          items: [],
          page: 0,
          totalPages: 0,
          totalItems: 0,
          hasNextPage: false,
        ),
      ),
    ]);
    final controller = CatalogController(repository);

    await controller.applyFilter(const CatalogFilter(make: 'BMW'));

    expect(repository.pages, [0]);
    expect(repository.filters.single.make, 'BMW');
  });
}

final class _QueuedCatalogRepository
    with CatalogRepositoryVehicleSearchStubs
    implements CatalogRepository {
  _QueuedCatalogRepository(this._results);

  final List<Result<CatalogPage>> _results;
  final List<int> pages = [];
  final List<CatalogFilter> filters = [];
  int _index = 0;

  @override
  Future<Result<List<VehicleOption>>> getMakes() async => const Success([]);

  @override
  Future<Result<List<VehicleOption>>> getModels(String makeId) async =>
      const Success([]);

  @override
  Future<Result<CatalogMeta>> getMeta() async => const Success(CatalogMeta());

  @override
  Future<Result<List<VehicleOption>>> searchCities(String query) async =>
      const Success([]);

  @override
  Future<Result<CatalogDetail>> getListing(int id) {
    throw UnimplementedError();
  }

  @override
  Future<Result<String>> revealContactPhone(int id) {
    throw UnimplementedError();
  }

  @override
  Future<Result<CatalogPage>> getListings({
    CatalogFilter filter = const CatalogFilter(),
    int page = 0,
    int size = 20,
  }) async {
    pages.add(page);
    filters.add(filter);
    return _results[_index++];
  }

  @override
  Future<Result<void>> recordView(int id) async => const Success(null);
}
