import 'package:avtoline_mobile/src/core/config/app_environment.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('each flavor has an isolated identity and API origin', () {
    final environments = [
      AppEnvironment.development,
      AppEnvironment.staging,
      AppEnvironment.production,
    ];

    expect(environments.map((item) => item.appName).toSet(), hasLength(3));
    expect(
      environments.map((item) => item.apiBaseUri.origin).toSet(),
      hasLength(3),
    );
    expect(AppEnvironment.production.apiBaseUri.scheme, 'https');
    expect(AppEnvironment.production.apiBaseUri.host, 'avtoline.az');
    expect(AppEnvironment.production.apiBaseUri.path, '/api/mobile/v1');
    expect(
      AppEnvironment.production.publicSiteUri.toString(),
      'https://avtoline.az',
    );
  });

  group('devApiBaseUri', () {
    test('defaults to the emulator loopback aliases per platform', () {
      expect(
        AppEnvironment.devApiBaseUri(
          hostOverride: '',
          platform: TargetPlatform.android,
        ).toString(),
        'http://10.0.2.2:8080/api/mobile/v1',
      );
      expect(
        AppEnvironment.devApiBaseUri(
          hostOverride: '',
          platform: TargetPlatform.iOS,
        ).toString(),
        'http://127.0.0.1:8080/api/mobile/v1',
      );
    });

    test(
      'a non-empty override wins on every platform — a physical device '
      "needs the Mac's real LAN address instead of a loopback alias",
      () {
        for (final platform in TargetPlatform.values) {
          expect(
            AppEnvironment.devApiBaseUri(
              hostOverride: '192.168.1.13',
              platform: platform,
            ).toString(),
            'http://192.168.1.13:8080/api/mobile/v1',
          );
        }
      },
    );
  });
}
