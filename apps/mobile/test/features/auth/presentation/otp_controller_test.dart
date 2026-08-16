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

  test(
    'a phone typed without the leading "+" still normalizes to the exact '
    'same +994XXXXXXXXX string as one typed with it — the backend does no '
    'normalization of its own, so a mismatch here silently creates a second '
    'account instead of matching the caller\'s real one',
    () async {
      final repository = _FakeAuthRepository();
      final controller = OtpController(repository);

      await controller.send('994501234567');

      expect(repository.phone, '+994501234567');
    },
  );

  test(
    'an unresolvable phone is rejected before ever reaching the network — '
    'no request is sent',
    () async {
      final repository = _FakeAuthRepository();
      final controller = OtpController(repository);

      await controller.send('12345');

      expect(controller.step, OtpStep.phone);
      expect(controller.failure?.code, 'validation.phone');
      expect(
        repository.phone,
        isNull,
        reason: 'an invalid number must never be sent to the backend',
      );
    },
  );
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
