import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/dealer/data/dealer_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/dealer/data/dealer_repository_impl.dart';
import 'package:avtoline_mobile/src/features/dealer/domain/dealer_make.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('DealerRepositoryImpl', () {
    test(
      'maps a generated profile response into a stable domain model',
      () async {
        final remote = _FakeDealerRemote(
          profile: MobileDealerProfileResponse(
            id: 7,
            companyName: 'Avtoline Motors MMC',
            businessType: 'SHOWROOM',
            description: 'Rəsmi diler',
            tagline: 'Avtomobil lizinqi',
            logoUrl: 'https://cdn.example/logo.png',
            coverPhotoUrl: 'https://cdn.example/cover.png',
            address: 'Nizami r., 6',
            city: 'Bakı',
            country: 'Azərbaycan',
            phone: '+994501112233',
            whatsapp: '+994501112233',
            workingHours: 'Hər gün: 10:00-19:00',
            slug: 'avtoline-motors',
            verified: true,
            officialRepresentative: true,
            activeListingCount: 8,
          ),
        );
        final repository = DealerRepositoryImpl(remote, const FailureMapper());

        final result = await repository.getProfile('avtoline-motors');

        expect(result, isA<Success>());
        final profile = (result as Success).value;
        expect(profile.companyName, 'Avtoline Motors MMC');
        expect(profile.tagline, 'Avtomobil lizinqi');
        expect(profile.businessType, 'SHOWROOM');
        expect(profile.slug, 'avtoline-motors');
        expect(profile.verified, isTrue);
        expect(profile.officialRepresentative, isTrue);
        expect(profile.activeListingCount, 8);
      },
    );

    test('maps transport errors to typed failures', () async {
      final remote = _FakeDealerRemote(
        error: DioException(
          requestOptions: RequestOptions(path: '/dealer/profile/x'),
          type: DioExceptionType.connectionError,
        ),
      );
      final repository = DealerRepositoryImpl(remote, const FailureMapper());

      final result = await repository.getProfile('x');

      expect(result, isA<Failure>());
      expect((result as Failure).failure, isA<NetworkFailure>());
    });

    test('rejects a malformed profile without an id', () async {
      final remote = _FakeDealerRemote(
        profile: MobileDealerProfileResponse(companyName: 'No id'),
      );
      final repository = DealerRepositoryImpl(remote, const FailureMapper());

      final result = await repository.getProfile('no-id');

      expect(result, isA<Failure>());
      expect((result as Failure).failure, isA<UnexpectedFailure>());
    });

    test(
      'maps a generated dealer directory page into stable domain models',
      () async {
        final remote = _FakeDealerRemote(
          page: MobileDealerSummaryPageResponse(
            items: [
              MobileDealerSummaryResponse(
                id: 7,
                companyName: 'Avtoline Motors MMC',
                tagline: 'Avtomobil lizinqi',
                description: 'Rəsmi diler, geniş stok.',
                businessType: 'SHOWROOM',
                logoUrl: 'https://cdn.example/logo.png',
                coverPhotoUrl: 'https://cdn.example/cover.png',
                address: 'Nizami r., 6',
                city: 'Bakı',
                slug: 'avtoline-motors',
                verified: true,
                officialRepresentative: true,
                activeListingCount: 8,
              ),
            ],
            page: 0,
            totalPages: 2,
            totalItems: 13,
            hasNextPage: true,
          ),
        );
        final repository = DealerRepositoryImpl(remote, const FailureMapper());

        final result = await repository.getDealers(search: 'avtoline');

        expect(result, isA<Success>());
        final page = (result as Success).value;
        expect(page.items.single.companyName, 'Avtoline Motors MMC');
        expect(page.items.single.tagline, 'Avtomobil lizinqi');
        expect(page.items.single.description, 'Rəsmi diler, geniş stok.');
        expect(
          page.items.single.coverPhotoUrl,
          'https://cdn.example/cover.png',
        );
        expect(page.items.single.verified, isTrue);
        expect(page.items.single.officialRepresentative, isTrue);
        expect(page.items.single.activeListingCount, 8);
        expect(page.totalItems, 13);
        expect(page.hasNextPage, isTrue);
        expect(remote.lastSearch, 'avtoline');
      },
    );

    test('getDealers maps transport errors to typed failures', () async {
      final remote = _FakeDealerRemote(
        error: DioException(
          requestOptions: RequestOptions(path: '/dealer'),
          type: DioExceptionType.connectionError,
        ),
      );
      final repository = DealerRepositoryImpl(remote, const FailureMapper());

      final result = await repository.getDealers();

      expect(result, isA<Failure>());
      expect((result as Failure).failure, isA<NetworkFailure>());
    });

    test(
      'maps a generated dealer-listings page into stable domain models',
      () async {
        final remote = _FakeDealerRemote(
          listingsPage: MobileCatalogPageResponse(
            items: [
              MobileCatalogListingResponse(
                id: 55,
                make: 'Toyota',
                model: 'Camry',
              ),
            ],
            page: 0,
            totalPages: 1,
            totalItems: 1,
            hasNextPage: false,
          ),
        );
        final repository = DealerRepositoryImpl(remote, const FailureMapper());

        final result = await repository.getDealerListings(dealerId: 7);

        expect(result, isA<Success>());
        final page = (result as Success).value;
        expect(page.items.single.id, 55);
        expect(page.items.single.title, 'Toyota Camry');
        expect(remote.lastDealerId, 7);
      },
    );

    test('getDealerListings maps transport errors to typed failures', () async {
      final remote = _FakeDealerRemote(
        error: DioException(
          requestOptions: RequestOptions(path: '/dealer/7/listings'),
          type: DioExceptionType.connectionError,
        ),
      );
      final repository = DealerRepositoryImpl(remote, const FailureMapper());

      final result = await repository.getDealerListings(dealerId: 7);

      expect(result, isA<Failure>());
      expect((result as Failure).failure, isA<NetworkFailure>());
    });

    test('getDealerListings passes the make filter through', () async {
      final remote = _FakeDealerRemote(
        listingsPage: MobileCatalogPageResponse(items: const []),
      );
      final repository = DealerRepositoryImpl(remote, const FailureMapper());

      await repository.getDealerListings(dealerId: 7, make: 'Kia');

      expect(remote.lastMake, 'Kia');
    });

    test('getDealerMakes maps rows and drops blank makes', () async {
      final remote = _FakeDealerRemote()
        ..makes = [
          DealerMakeCount(make: 'Kia', count: 3),
          DealerMakeCount(make: '  ', count: 1),
          DealerMakeCount(make: 'Toyota', count: 1),
        ];
      final repository = DealerRepositoryImpl(remote, const FailureMapper());

      final result = await repository.getDealerMakes(7);

      final makes = (result as Success<List<DealerMake>>).value;
      expect(makes.map((m) => '${m.make}:${m.count}'), ['Kia:3', 'Toyota:1']);
      expect(remote.lastDealerId, 7);
    });
  });
}

final class _FakeDealerRemote implements DealerRemoteDataSource {
  _FakeDealerRemote({this.profile, this.page, this.listingsPage, this.error});

  final MobileDealerProfileResponse? profile;
  final MobileDealerSummaryPageResponse? page;
  final MobileCatalogPageResponse? listingsPage;
  final Object? error;
  String? lastSearch;
  int? lastDealerId;

  @override
  Future<MobileDealerProfileResponse> getProfile(String slug) async {
    if (error != null) throw error!;
    return profile!;
  }

  @override
  Future<MobileDealerSummaryPageResponse> getDealers({
    String? search,
    required int page,
    required int size,
  }) async {
    lastSearch = search;
    if (error != null) throw error!;
    return this.page!;
  }

  @override
  Future<MobileCatalogPageResponse> getDealerListings({
    required int dealerId,
    String? make,
    required int page,
    required int size,
  }) async {
    lastDealerId = dealerId;
    lastMake = make;
    if (error != null) throw error!;
    return listingsPage!;
  }

  String? lastMake;
  List<DealerMakeCount>? makes;

  @override
  Future<List<DealerMakeCount>> getDealerMakes(int dealerId) async {
    lastDealerId = dealerId;
    if (error != null) throw error!;
    return makes!;
  }
}
