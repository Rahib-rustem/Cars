import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/core/device/app_device.dart';

abstract interface class AuthRemoteDataSource {
  Future<void> sendOtp(String phone);

  Future<MobileTokenResponse> verifyOtp({
    required String phone,
    required String code,
    required AppDevice device,
  });
}

final class ApiAuthRemoteDataSource implements AuthRemoteDataSource {
  const ApiAuthRemoteDataSource(this._api);

  final MobileAuthApi _api;

  @override
  Future<void> sendOtp(String phone) async {
    await _api.sendOtp(otpRequest: OtpRequest(phone: phone));
  }

  @override
  Future<MobileTokenResponse> verifyOtp({
    required String phone,
    required String code,
    required AppDevice device,
  }) async {
    final response = await _api.verifyOtp(
      mobileOtpVerifyRequest: MobileOtpVerifyRequest(
        phone: phone,
        code: code,
        deviceId: device.id,
        platform: device.platform,
        appVersion: device.appVersion,
      ),
    );
    final data = response.data;
    if (data == null) throw const FormatException('Empty auth response');
    return data;
  }
}
