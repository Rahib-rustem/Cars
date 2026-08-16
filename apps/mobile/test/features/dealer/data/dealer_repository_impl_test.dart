import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/dealer/data/dealer_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/dealer/data/dealer_repository_impl.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  group('DealerRepositoryImpl', () {
    test('maps a generated profile response into a stable domain model', () async {
      final remote = _FakeDealerRemote(
        profile: MobileDealerProfileResponse(
          id: 7,
          companyName: 'Avtoline Motors MMC',
          businessType: 'SHOWROOM',
          description: 'Rəsmi diler',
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
          activeListingCount: 8,
        ),
      );
      final repository = DealerRepositoryImpl(remote, const FailureMapper());

      final result = await repository.getProfile('avtoline-motors');

      expect(result, isA<Success>());
      final profile = (result as Success).value;
      expect(profile.companyName, 'Avtoline Motors MMC');
      expect(profile.businessType, 'SHOWROOM');
      expect(profile.isImporter, isFalse);
      expect(profile.slug, 'avtoline-motors');
      expect(profile.verified, isTrue);
      expect(profile.activeListingCount, 8);
    });

    test('an IMPORTER businessType is exposed via isImporter', () async {
      final remote = _FakeDealerRemote(
        profile: MobileDealerProfileResponse(
          id: 8,
          companyName: 'Global Import',
          businessType: 'IMPORTER',
          slug: 'global-import',
        ),
      );
      final repository = DealerRepositoryImpl(remote, const FailureMapper());

      final result = await repository.getProfile('global-import');

      expect((result as Success).value.isImporter, isTrue);
    });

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
  });
}

final class _FakeDealerRemote implements DealerRemoteDataSource {
  _FakeDealerRemote({this.profile, this.error});

  final MobileDealerProfileResponse? profile;
  final Object? error;

  @override
  Future<MobileDealerProfileResponse> getProfile(String slug) async {
    if (error != null) throw error!;
    return profile!;
  }
}
