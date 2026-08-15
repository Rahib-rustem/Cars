import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';

abstract interface class AuthRepository {
  /// Sends the OTP; the returned value is the code itself, but only ever
  /// non-null in the dev backend (`app.otp.expose-code-in-response`) —
  /// staging/production never include it in the response body.
  Future<Result<String?>> sendOtp(String phone);

  Future<Result<AuthUser>> verifyOtp({
    required String phone,
    required String code,
  });

  Future<Result<AuthUser?>> restoreSession();

  Future<Result<AuthUser>> validateSession();

  Future<Result<void>> logout();

  Future<Result<void>> logoutAll();

  Future<void> clearLocalSession();
}
