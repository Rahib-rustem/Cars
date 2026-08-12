import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/bootstrap/data/app_config_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/bootstrap/data/app_config_repository_impl.dart';
import 'package:avtoline_mobile/src/features/bootstrap/domain/app_config.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('repository maps generated API model to a domain model', () async {
    final repository = AppConfigRepositoryImpl(
      _FakeRemoteDataSource(
        MobileAppConfigResponse(
          platform: 'ANDROID',
          minimumSupportedVersion: '1.2.0',
          updateRequired: true,
          maintenance: false,
          storeUrl:
              'https://play.google.com/store/apps/details?id=az.avtoline.app',
        ),
      ),
      const FailureMapper(),
    );

    final result = await repository.fetch(
      platform: 'ANDROID',
      appVersion: '1.0.0',
    );

    expect(result, isA<Success<AppConfig>>());
    final config = (result as Success<AppConfig>).value;
    expect(config.platform, 'ANDROID');
    expect(config.minimumSupportedVersion, '1.2.0');
    expect(config.updateRequired, isTrue);
    expect(config.storeUri?.host, 'play.google.com');
  });
}

final class _FakeRemoteDataSource implements AppConfigRemoteDataSource {
  const _FakeRemoteDataSource(this.response);

  final MobileAppConfigResponse response;

  @override
  Future<MobileAppConfigResponse> fetch({
    required String platform,
    required String appVersion,
  }) async => response;
}
