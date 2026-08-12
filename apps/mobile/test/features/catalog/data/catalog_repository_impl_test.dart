import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/data/catalog_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/catalog/data/catalog_repository_impl.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('CatalogRepositoryImpl', () {
    test('maps generated catalog page into stable domain models', () async {
      final remote = _FakeCatalogRemote(
        page: MobileCatalogPageResponse(
          items: [
            MobileCatalogListingResponse(
              id: 42,
              make: ' BMW ',
              model: 'X5',
              year: 2024,
              price: 75000,
              priceCurrency: MobileCatalogListingResponsePriceCurrencyEnum.AZN,
              primaryImageUrl: 'https://cdn.example/42.webp',
            ),
          ],
          page: 1,
          totalPages: 3,
          totalItems: 41,
          hasNextPage: true,
        ),
      );
      final repository = CatalogRepositoryImpl(remote, const FailureMapper());

      final result = await repository.getListings(
        filter: const CatalogFilter(make: 'BMW'),
        page: 1,
      );

      expect(result, isA<Success>());
      final page = (result as Success).value;
      expect(page.items.single.title, 'BMW X5');
      expect(page.items.single.currency, 'AZN');
      expect(page.page, 1);
      expect(page.hasNextPage, isTrue);
      expect(remote.lastFilter.make, 'BMW');
    });

    test('maps transport errors to typed failures', () async {
      final remote = _FakeCatalogRemote(
        error: DioException(
          requestOptions: RequestOptions(path: '/catalog/listings'),
          type: DioExceptionType.connectionError,
        ),
      );
      final repository = CatalogRepositoryImpl(remote, const FailureMapper());

      final result = await repository.getListings();

      expect(result, isA<Failure>());
      expect((result as Failure).failure, isA<NetworkFailure>());
    });

    test('rejects malformed listing without an id', () async {
      final remote = _FakeCatalogRemote(
        detail: MobileCatalogListingResponse(make: 'BMW'),
      );
      final repository = CatalogRepositoryImpl(remote, const FailureMapper());

      final result = await repository.getListing(42);

      expect(result, isA<Failure>());
      expect((result as Failure).failure, isA<UnexpectedFailure>());
    });
  });
}

final class _FakeCatalogRemote implements CatalogRemoteDataSource {
  _FakeCatalogRemote({this.page, this.detail, this.error});

  final MobileCatalogPageResponse? page;
  final MobileCatalogListingResponse? detail;
  final Object? error;
  CatalogFilter lastFilter = const CatalogFilter();

  @override
  Future<MobileCatalogListingResponse> getListing(int id) async {
    if (error case final error?) throw error;
    return detail ??
        MobileCatalogListingResponse(id: id, make: 'BMW', model: 'X5');
  }

  @override
  Future<MobileCatalogPageResponse> getListings({
    required CatalogFilter filter,
    required int page,
    required int size,
  }) async {
    lastFilter = filter;
    if (error case final error?) throw error;
    return this.page ?? MobileCatalogPageResponse(items: const []);
  }
}
