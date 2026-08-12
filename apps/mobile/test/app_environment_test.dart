import 'package:avtoline_mobile/src/core/config/app_environment.dart';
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
}
