import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/core/device/app_device.dart';

abstract interface class PushDeviceRemoteDataSource {
  Future<void> register({
    required AppDevice device,
    required String token,
    required String locale,
  });
  Future<void> revoke(String deviceId);
}

final class ApiPushDeviceRemoteDataSource
    implements PushDeviceRemoteDataSource {
  const ApiPushDeviceRemoteDataSource(this._api);

  final MobileDevicesApi _api;

  @override
  Future<void> register({
    required AppDevice device,
    required String token,
    required String locale,
  }) async {
    await _api.register(
      registerDeviceRequest: RegisterDeviceRequest(
        deviceId: device.id,
        platform: device.platform,
        pushToken: token,
        locale: locale,
        appVersion: device.appVersion,
      ),
    );
  }

  @override
  Future<void> revoke(String deviceId) =>
      _api.revoke(deviceId: deviceId).then<void>((_) {});
}
