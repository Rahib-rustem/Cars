import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_repository.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  const user = AuthUser(id: 7, phone: '+994501234567');

  test('cold start restores an authenticated session', () async {
    final controller = SessionController(_FakeRepository(restoredUser: user));

    await controller.restore();

    expect(controller.status, SessionStatus.authenticated);
    expect(controller.user, user);
  });

  test('cold start without credentials becomes anonymous', () async {
    final controller = SessionController(_FakeRepository());

    await controller.restore();

    expect(controller.status, SessionStatus.anonymous);
    expect(controller.user, isNull);
  });

  test('failed foreground validation closes the local session', () async {
    final repository = _FakeRepository(
      restoredUser: user,
      validationResult: const Failure(UnauthorizedFailure()),
    );
    final controller = SessionController(repository);
    await controller.restore();

    await controller.resume();

    expect(controller.status, SessionStatus.anonymous);
    expect(controller.user, isNull);
    expect(controller.failure, isA<UnauthorizedFailure>());
  });

  test('logout becomes anonymous even when remote revoke fails', () async {
    final repository = _FakeRepository(
      restoredUser: user,
      logoutResult: const Failure(NetworkFailure()),
    );
    final controller = SessionController(repository);
    await controller.restore();

    await controller.logout();

    expect(controller.status, SessionStatus.anonymous);
    expect(controller.user, isNull);
    expect(controller.failure, isA<NetworkFailure>());
  });

  test(
    'deleted account clears local session without another API revoke',
    () async {
      final repository = _FakeRepository(restoredUser: user);
      final controller = SessionController(repository);
      await controller.restore();

      await controller.accountDeleted();

      expect(repository.localCleared, isTrue);
      expect(controller.status, SessionStatus.anonymous);
      expect(controller.user, isNull);
    },
  );
}

final class _FakeRepository implements AuthRepository {
  _FakeRepository({
    this.restoredUser,
    this.validationResult,
    this.logoutResult = const Success(null),
  });

  final AuthUser? restoredUser;
  final Result<AuthUser>? validationResult;
  final Result<void> logoutResult;
  bool localCleared = false;

  @override
  Future<Result<AuthUser?>> restoreSession() async => Success(restoredUser);

  @override
  Future<Result<AuthUser>> validateSession() async =>
      validationResult ?? Success(restoredUser!);

  @override
  Future<Result<void>> logout() async => logoutResult;

  @override
  Future<Result<void>> logoutAll() async => logoutResult;

  @override
  Future<void> clearLocalSession() async {
    localCleared = true;
  }

  @override
  Future<Result<String?>> sendOtp(String phone) async => const Success(null);

  @override
  Future<Result<AuthUser>> verifyOtp({
    required String phone,
    required String code,
  }) async => Success(restoredUser!);
}
