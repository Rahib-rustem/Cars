import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/catalog/data/catalog_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/catalog/data/catalog_repository_impl.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_detail.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_filter.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/catalog_media.dart';
import 'package:avtoline_mobile/src/features/catalog/domain/listing_report_reason.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('CatalogRepositoryImpl', () {
    test('requests newest listings first by default', () async {
      final remote = _FakeCatalogRemote(
        page: MobileCatalogPageResponse(items: const []),
      );
      final repository = CatalogRepositoryImpl(remote, const FailureMapper());

      await repository.getListings();

      expect(remote.lastFilter.sort, catalogDefaultSort);
    });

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
              forParts: true,
              availableByOrder: true,
              dealerVerified: true,
              isOfficial: true,
              status: 'SOLD',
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
      expect(page.items.single.forParts, isTrue);
      expect(page.items.single.availableByOrder, isTrue);
      expect(page.items.single.dealerVerified, isTrue);
      expect(page.items.single.isOfficial, isTrue);
      expect(page.items.single.isSold, isTrue);
      expect(page.page, 1);
      expect(page.hasNextPage, isTrue);
      expect(remote.lastFilter.make, 'BMW');
    });

    test('maps the detail status so a sold listing is detectable', () async {
      final remote = _FakeCatalogRemote(
        detail: MobileCatalogDetailResponse(
          id: 42,
          make: 'BMW',
          model: 'X5',
          status: 'SOLD',
        ),
      );
      final repository = CatalogRepositoryImpl(remote, const FailureMapper());

      final result = await repository.getListing(42);

      expect(result, isA<Success>());
      expect((result as Success<CatalogDetail>).value.isSold, isTrue);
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
        detail: MobileCatalogDetailResponse(make: 'BMW'),
      );
      final repository = CatalogRepositoryImpl(remote, const FailureMapper());

      final result = await repository.getListing(42);

      expect(result, isA<Failure>());
      expect((result as Failure).failure, isA<UnexpectedFailure>());
    });

    test('maps and orders safe detail media', () async {
      final remote = _FakeCatalogRemote(
        detail: MobileCatalogDetailResponse(
          id: 42,
          make: 'BMW',
          model: 'X5',
          media: [
            MobileCatalogMediaResponse(
              id: 2,
              url: 'https://cdn.example/video.mp4',
              type: MobileCatalogMediaResponseTypeEnum.VIDEO,
              displayOrder: 2,
            ),
            MobileCatalogMediaResponse(
              id: 1,
              url: 'https://cdn.example/image.webp',
              type: MobileCatalogMediaResponseTypeEnum.IMAGE,
              displayOrder: 1,
              primary: true,
            ),
            MobileCatalogMediaResponse(id: 3, url: ''),
          ],
        ),
      );
      final repository = CatalogRepositoryImpl(remote, const FailureMapper());

      final result = await repository.getListing(42);

      expect(result, isA<Success>());
      final detail = (result as Success<CatalogDetail>).value;
      expect(detail.media.map((item) => item.id), [1, 2]);
      expect(detail.media.first.isPrimary, isTrue);
      expect(detail.media.last.type, CatalogMediaType.video);
    });

    test('reveals and normalizes a generated contact phone', () async {
      final remote = _FakeCatalogRemote(
        phone: MobileContactPhoneResponse(phone: ' +994501234567 '),
      );
      final repository = CatalogRepositoryImpl(remote, const FailureMapper());

      final result = await repository.revealContactPhone(42);

      expect(result, isA<Success<String>>());
      expect((result as Success<String>).value, '+994501234567');
    });

    test('reports a listing with a reason and surfaces the message it sent', () async {
      final remote = _FakeCatalogRemote();
      final repository = CatalogRepositoryImpl(remote, const FailureMapper());

      final result = await repository.reportListing(
        42,
        ListingReportReason.other,
        'Saxta qiymət',
      );

      expect(result, isA<Success<void>>());
      expect(remote.lastReportedId, 42);
      expect(remote.lastReportedReason, ListingReportReason.other);
      expect(remote.lastReportedMessage, 'Saxta qiymət');
    });

    test('reports a canned reason with no message', () async {
      final remote = _FakeCatalogRemote();
      final repository = CatalogRepositoryImpl(remote, const FailureMapper());

      final result = await repository.reportListing(
        42,
        ListingReportReason.alreadySold,
        null,
      );

      expect(result, isA<Success<void>>());
      expect(remote.lastReportedReason, ListingReportReason.alreadySold);
      expect(remote.lastReportedMessage, isNull);
    });

    test('maps a failed report to a typed failure', () async {
      final remote = _FakeCatalogRemote(
        error: DioException(
          requestOptions: RequestOptions(path: '/listings/42/reports'),
          type: DioExceptionType.connectionError,
        ),
      );
      final repository = CatalogRepositoryImpl(remote, const FailureMapper());

      final result = await repository.reportListing(
        42,
        ListingReportReason.other,
        'Saxta qiymət',
      );

      expect(result, isA<Failure>());
      expect((result as Failure).failure, isA<NetworkFailure>());
    });

    test('reports whether this listing was already reported', () async {
      final remote = _FakeCatalogRemote(hasReported: true);
      final repository = CatalogRepositoryImpl(remote, const FailureMapper());

      final result = await repository.hasReportedListing(42);

      expect(result, isA<Success<bool>>());
      expect((result as Success<bool>).value, isTrue);
    });

    test('maps a failed hasReportedListing check to a typed failure', () async {
      final remote = _FakeCatalogRemote(
        error: DioException(
          requestOptions: RequestOptions(path: '/listings/42/reports/me'),
          type: DioExceptionType.connectionError,
        ),
      );
      final repository = CatalogRepositoryImpl(remote, const FailureMapper());

      final result = await repository.hasReportedListing(42);

      expect(result, isA<Failure>());
      expect((result as Failure).failure, isA<NetworkFailure>());
    });
  });
}

final class _FakeCatalogRemote implements CatalogRemoteDataSource {
  _FakeCatalogRemote({
    this.page,
    this.detail,
    this.phone,
    this.error,
    this.hasReported = false,
  });

  final MobileCatalogPageResponse? page;
  final MobileCatalogDetailResponse? detail;
  final MobileContactPhoneResponse? phone;
  final Object? error;
  final bool hasReported;
  CatalogFilter lastFilter = const CatalogFilter();
  int? lastReportedId;
  ListingReportReason? lastReportedReason;
  String? lastReportedMessage;

  @override
  Future<MobileCatalogConfigResponse> getConfig() async =>
      MobileCatalogConfigResponse();

  @override
  Future<List<VehicleMakeResponse>> getMakes() async => const [];

  @override
  Future<List<VehicleMakeResponse>> searchMakes(String query) async =>
      getMakes();

  @override
  Future<VehicleMakesGroupedResponse> getGroupedMakes() async =>
      VehicleMakesGroupedResponse();

  @override
  Future<List<VehiclePickerModelResponse>> getModels(String makeId) async =>
      const [];

  @override
  Future<List<VehiclePickerModelResponse>> searchModels(
    String makeId, {
    String query = '',
  }) async => getModels(makeId);

  @override
  Future<VehicleMetaResponse> getMeta() async => VehicleMetaResponse();

  @override
  Future<List<CityResponse>> getCities({String? search}) async => const [];

  @override
  Future<MobileCatalogDetailResponse> getListing(int id) async {
    if (error case final error?) throw error;
    return detail ??
        MobileCatalogDetailResponse(id: id, make: 'BMW', model: 'X5');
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

  @override
  Future<MobileContactPhoneResponse> revealContactPhone(int id) async {
    if (error case final error?) throw error;
    return phone ?? MobileContactPhoneResponse(phone: '+994501234567');
  }

  @override
  Future<void> reportListing(
    int id,
    ListingReportReason reason,
    String? message,
  ) async {
    if (error case final error?) throw error;
    lastReportedId = id;
    lastReportedReason = reason;
    lastReportedMessage = message;
  }

  @override
  Future<bool> hasReportedListing(int id) async {
    if (error case final error?) throw error;
    return hasReported;
  }

  @override
  Future<void> recordView(int id) async {}
}
