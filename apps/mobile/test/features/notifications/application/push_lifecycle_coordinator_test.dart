import 'dart:async';

import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_repository.dart';
import 'package:avtoline_mobile/src/features/auth/domain/auth_user.dart';
import 'package:avtoline_mobile/src/features/auth/presentation/session/session_controller.dart';
import 'package:avtoline_mobile/src/features/notifications/application/push_lifecycle_coordinator.dart';
import 'package:avtoline_mobile/src/features/notifications/data/push_messaging_gateway.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/push_device_repository.dart';
import 'package:avtoline_mobile/src/features/notifications/domain/push_permission.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  late SessionController session;
  late _Messaging messaging;
  late _Devices devices;
  late PushLifecycleCoordinator coordinator;

  setUp(() {
    session = SessionController(_Auth());
    messaging = _Messaging();
    devices = _Devices();
    coordinator = PushLifecycleCoordinator(
      session: session,
      messaging: messaging,
      devices: devices,
      locale: () => 'ru',
    );
  });

  tearDown(() async {
    await coordinator.dispose();
    await messaging.close();
    session.dispose();
  });

  test('does not request permission or register anonymous device', () async {
    await session.restore();
    await coordinator.start();

    expect(messaging.permissionRequests, 0);
    expect(devices.registrations, isEmpty);
  });

  test('explicit enable requests permission and registers token', () async {
    session.authenticated(const AuthUser(id: 1, phone: '+994501111111'));
    await coordinator.start();
    await coordinator.enable();

    expect(messaging.permissionRequests, 1);
    expect(devices.registrations, [('token-a', 'ru')]);
  });

  test('token rotation replaces registration for authenticated user', () async {
    messaging.currentPermission = PushPermission.authorized;
    session.authenticated(const AuthUser(id: 1, phone: '+994501111111'));
    await coordinator.start();
    messaging.refreshes.add('token-b');
    await Future<void>.delayed(Duration.zero);

    expect(devices.registrations, contains(('token-b', 'ru')));
  });

  test('revoke removes current device before logout', () async {
    session.authenticated(const AuthUser(id: 1, phone: '+994501111111'));
    await coordinator.start();
    await coordinator.revoke();

    expect(devices.revocations, 1);
  });

  test(
    'status reflects not-determined until permission is requested',
    () async {
      session.authenticated(const AuthUser(id: 1, phone: '+994501111111'));
      await coordinator.start();

      expect(coordinator.status.value, PushPermission.notDetermined);
    },
  );

  test('status reflects denied without registering a token', () async {
    messaging.currentPermission = PushPermission.denied;
    session.authenticated(const AuthUser(id: 1, phone: '+994501111111'));
    await coordinator.start();
    await coordinator.enable();

    expect(coordinator.status.value, PushPermission.denied);
    expect(devices.registrations, isEmpty);
  });

  test('status reflects authorized after a successful enable', () async {
    session.authenticated(const AuthUser(id: 1, phone: '+994501111111'));
    await coordinator.start();
    await coordinator.enable();

    expect(coordinator.status.value, PushPermission.authorized);
  });
}

final class _Messaging implements PushMessagingGateway {
  final refreshes = StreamController<String>.broadcast();
  PushPermission currentPermission = PushPermission.notDetermined;
  int permissionRequests = 0;

  @override
  Future<bool> initialize() async => true;

  @override
  Future<PushPermission> permission() async => currentPermission;

  @override
  Future<PushPermission> requestPermission() async {
    permissionRequests++;
    return currentPermission = PushPermission.authorized;
  }

  @override
  Future<String?> token() async => 'token-a';

  @override
  Stream<String> get tokenRefreshes => refreshes.stream;

  Future<void> close() => refreshes.close();
}

final class _Devices implements PushDeviceRepository {
  final registrations = <(String, String)>[];
  int revocations = 0;

  @override
  Future<Result<void>> register({
    required String token,
    required String locale,
  }) async {
    registrations.add((token, locale));
    return const Success(null);
  }

  @override
  Future<Result<void>> revoke() async {
    revocations++;
    return const Success(null);
  }
}

final class _Auth implements AuthRepository {
  @override
  Future<Result<AuthUser?>> restoreSession() async => const Success(null);
  @override
  Future<void> clearLocalSession() async {}
  @override
  Future<Result<void>> logout() async => const Success(null);
  @override
  Future<Result<void>> logoutAll() async => const Success(null);
  @override
  Future<Result<String?>> sendOtp(String phone) async => const Success(null);
  @override
  Future<Result<AuthUser>> validateSession() async =>
      const Success(AuthUser(id: 1, phone: '+994501111111'));
  @override
  Future<Result<AuthUser>> verifyOtp({
    required String phone,
    required String code,
  }) async => const Success(AuthUser(id: 1, phone: '+994501111111'));
}
