import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';

abstract interface class AuthRepository {
  Future<Result<void>> sendOtp(String phone);

  Future<Result<AuthUser>> verifyOtp({
    required String phone,
    required String code,
  });
}
