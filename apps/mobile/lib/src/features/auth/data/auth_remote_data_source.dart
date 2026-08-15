import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

import 'package:avtoline_mobile/src/core/device/app_device.dart';

abstract interface class AuthRemoteDataSource {
  Future<String?> sendOtp(String phone);

  Future<MobileTokenResponse> verifyOtp({
    required String phone,
    required String code,
    required AppDevice device,
  });

  Future<AuthResponse> me();

  Future<void> logout(String refreshToken);

  Future<void> logoutAll();
}

final class ApiAuthRemoteDataSource implements AuthRemoteDataSource {
  const ApiAuthRemoteDataSource(this._api);

  final MobileAuthApi _api;

  @override
  Future<String?> sendOtp(String phone) async {
    final response = await _api.sendOtp(otpRequest: OtpRequest(phone: phone));
    return response.data?.code;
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

  @override
  Future<AuthResponse> me() async {
    final data = (await _api.me()).data;
    if (data == null) throw const FormatException('Empty user response');
    return data;
  }

  @override
  Future<void> logout(String refreshToken) async {
    await _api.logout(
      mobileRefreshRequest: MobileRefreshRequest(refreshToken: refreshToken),
    );
  }

  @override
  Future<void> logoutAll() async {
    await _api.logoutAll();
  }
}
