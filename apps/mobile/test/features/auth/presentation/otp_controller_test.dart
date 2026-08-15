import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_repository.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/otp/otp_controller.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('normalizes phone and completes the OTP state machine', () async {
    final repository = _FakeAuthRepository();
    final controller = OtpController(repository);

    await controller.send('+994 (50) 123-45-67');
    expect(controller.step, OtpStep.code);
    expect(repository.phone, '+994501234567');

    await controller.verify('123456');
    expect(controller.step, OtpStep.authenticated);
  });

  test('keeps code step and exposes typed failure on invalid code', () async {
    final repository = _FakeAuthRepository(
      verifyResult: const Failure(
        UnauthorizedFailure(code: 'auth.otp_invalid'),
      ),
    );
    final controller = OtpController(repository);

    await controller.send('+994501234567');
    await controller.verify('000000');

    expect(controller.step, OtpStep.code);
    expect(controller.failure?.code, 'auth.otp_invalid');
  });

  test('exposes the dev OTP code only when showDevCode is set', () async {
    final repository = _FakeAuthRepository(sentCode: '654321');
    final controller = OtpController(repository);

    await controller.send('+994501234567');

    expect(
      controller.devCode,
      isNull,
      reason: 'the caller must opt in via showDevCode before this leaks '
          'anywhere near a non-development build',
    );
  });

  test('surfaces the dev OTP code when showDevCode is true', () async {
    final repository = _FakeAuthRepository(sentCode: '654321');
    final controller = OtpController(repository, showDevCode: true);

    await controller.send('+994501234567');

    expect(controller.devCode, '654321');
  });
}

final class _FakeAuthRepository implements AuthRepository {
  _FakeAuthRepository({
    this.verifyResult = const Success(AuthUser(id: 1, phone: '+994501234567')),
    this.sentCode,
  });
  final Result<AuthUser> verifyResult;
  final String? sentCode;
  String? phone;

  @override
  Future<Result<String?>> sendOtp(String phone) async {
    this.phone = phone;
    return Success(sentCode);
  }

  @override
  Future<Result<AuthUser>> verifyOtp({
    required String phone,
    required String code,
  }) async => verifyResult;

  @override
  Future<Result<AuthUser?>> restoreSession() async => const Success(null);

  @override
  Future<Result<AuthUser>> validateSession() async =>
      const Success(AuthUser(id: 7, phone: '+994501234567'));

  @override
  Future<Result<void>> logout() async => const Success(null);

  @override
  Future<Result<void>> logoutAll() async => const Success(null);

  @override
  Future<void> clearLocalSession() async {}
}
