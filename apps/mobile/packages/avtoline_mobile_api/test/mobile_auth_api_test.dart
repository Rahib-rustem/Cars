import 'package:test/test.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

/// tests for MobileAuthApi
void main() {
  final instance = AvtolineMobileApi().getMobileAuthApi();

  group(MobileAuthApi, () {
    //Future<Map<String, String>> logout(MobileRefreshRequest mobileRefreshRequest) async
    test('test logout', () async {
      // TODO
    });

    //Future<Map<String, String>> logoutAll() async
    test('test logoutAll', () async {
      // TODO
    });

    //Future<AuthResponse> me() async
    test('test me', () async {
      // TODO
    });

    //Future<MobileTokenResponse> refresh(MobileRefreshRequest mobileRefreshRequest) async
    test('test refresh', () async {
      // TODO
    });

    //Future<OtpSendResponse> sendOtp(OtpRequest otpRequest) async
    test('test sendOtp', () async {
      // TODO
    });

    //Future<MobileTokenResponse> verifyOtp(MobileOtpVerifyRequest mobileOtpVerifyRequest) async
    test('test verifyOtp', () async {
      // TODO
    });
  });
}
