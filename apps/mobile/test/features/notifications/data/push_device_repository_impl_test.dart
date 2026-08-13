import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/core/device/app_device.dart';
import 'package:avtoline_mobile/src/core/device/app_device_provider.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/notifications/data/push_device_remote_data_source.dart';
import 'package:avtoline_mobile/src/features/notifications/data/push_device_repository_impl.dart';

void main() {
  const device = AppDevice(
    id: 'device-1',
    platform: 'ios',
    appVersion: '1.0.0',
  );

  test('register forwards the resolved device, token and locale', () async {
    final remote = _Remote();
    final repository = PushDeviceRepositoryImpl(
      remote,
      _Devices(device),
      const FailureMapper(),
    );

    final result = await repository.register(token: 'token-a', locale: 'az');

    expect(result, isA<Success<void>>());
    expect(remote.lastRegister, ('device-1', 'token-a', 'az'));
  });

  test('register maps a remote failure instead of throwing', () async {
    final repository = PushDeviceRepositoryImpl(
      _Remote(registerError: StateError('boom')),
      _Devices(device),
      const FailureMapper(),
    );

    final result = await repository.register(token: 'token-a', locale: 'az');

    expect(result, isA<Failure<void>>());
    expect((result as Failure<void>).failure, isA<UnexpectedFailure>());
  });

  test('revoke targets the current device id', () async {
    final remote = _Remote();
    final repository = PushDeviceRepositoryImpl(
      remote,
      _Devices(device),
      const FailureMapper(),
    );

    final result = await repository.revoke();

    expect(result, isA<Success<void>>());
    expect(remote.lastRevokedId, 'device-1');
  });

  test('revoke maps a remote failure instead of throwing', () async {
    final repository = PushDeviceRepositoryImpl(
      _Remote(revokeError: StateError('boom')),
      _Devices(device),
      const FailureMapper(),
    );

    final result = await repository.revoke();

    expect(result, isA<Failure<void>>());
  });
}

final class _Devices implements AppDeviceProvider {
  _Devices(this.device);
  final AppDevice device;

  @override
  Future<AppDevice> get() async => device;
}

final class _Remote implements PushDeviceRemoteDataSource {
  _Remote({this.registerError, this.revokeError});

  final Object? registerError;
  final Object? revokeError;
  (String, String, String)? lastRegister;
  String? lastRevokedId;

  @override
  Future<void> register({
    required AppDevice device,
    required String token,
    required String locale,
  }) async {
    lastRegister = (device.id, token, locale);
    if (registerError != null) throw registerError!;
  }

  @override
  Future<void> revoke(String deviceId) async {
    lastRevokedId = deviceId;
    if (revokeError != null) throw revokeError!;
  }
}
