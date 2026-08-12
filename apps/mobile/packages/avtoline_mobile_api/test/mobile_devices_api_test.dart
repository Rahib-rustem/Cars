import 'package:test/test.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

/// tests for MobileDevicesApi
void main() {
  final instance = AvtolineMobileApi().getMobileDevicesApi();

  group(MobileDevicesApi, () {
    //Future<DeviceRegistrationResponse> register(RegisterDeviceRequest registerDeviceRequest) async
    test('test register', () async {
      // TODO
    });

    //Future revoke(String deviceId) async
    test('test revoke', () async {
      // TODO
    });
  });
}
