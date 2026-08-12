import 'package:test/test.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

/// tests for MobileBootstrapApi
void main() {
  final instance = AvtolineMobileApi().getMobileBootstrapApi();

  group(MobileBootstrapApi, () {
    //Future<MobileAppConfigResponse> callGet(String platform, String appVersion) async
    test('test callGet', () async {
      // TODO
    });
  });
}
