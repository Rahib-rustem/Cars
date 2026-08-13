import 'dart:async';

import 'package:avtoline_mobile/src/core/device/app_device.dart';
import 'package:avtoline_mobile/src/core/device/app_device_provider.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/bootstrap/application/app_bootstrap_controller.dart';
import 'package:avtoline_mobile/src/features/bootstrap/domain/app_config.dart';
import 'package:avtoline_mobile/src/features/bootstrap/domain/app_config_repository.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('allows supported version', () async {
    final controller = AppBootstrapController(
      _Repository(const Success(_ready)),
      _Devices(),
    );

    await controller.load();

    expect(controller.status, AppBootstrapStatus.ready);
  });

  test('maintenance takes precedence and blocks application', () async {
    final controller = AppBootstrapController(
      _Repository(
        const Success(
          AppConfig(
            platform: 'IOS',
            minimumSupportedVersion: '2.0.0',
            updateRequired: true,
            maintenance: true,
            maintenanceMessage: 'Scheduled maintenance',
          ),
        ),
      ),
      _Devices(),
    );

    await controller.load();

    expect(controller.status, AppBootstrapStatus.maintenance);
  });

  test('requires update and preserves canonical store URL', () async {
    final controller = AppBootstrapController(
      _Repository(
        Success(
          AppConfig(
            platform: 'IOS',
            minimumSupportedVersion: '2.0.0',
            updateRequired: true,
            maintenance: false,
            storeUri: Uri.parse('https://apps.apple.com/app/id123'),
          ),
        ),
      ),
      _Devices(),
    );

    await controller.load();

    expect(controller.status, AppBootstrapStatus.updateRequired);
    expect(controller.config?.storeUri?.host, 'apps.apple.com');
  });

  test('network failure fails open in degraded mode', () async {
    final controller = AppBootstrapController(
      _Repository(const Failure(NetworkFailure())),
      _Devices(),
    );

    await controller.load();

    expect(controller.status, AppBootstrapStatus.degraded);
    expect(controller.failure, isA<NetworkFailure>());
  });

  test('hung bootstrap endpoint fails open after bounded timeout', () async {
    final controller = AppBootstrapController(
      _Repository(Completer<Result<AppConfig>>().future),
      _Devices(),
      timeout: const Duration(milliseconds: 1),
    );

    await controller.load();

    expect(controller.status, AppBootstrapStatus.degraded);
    expect(controller.failure, isA<UnexpectedFailure>());
  });
}

const _ready = AppConfig(
  platform: 'IOS',
  minimumSupportedVersion: '1.0.0',
  updateRequired: false,
  maintenance: false,
);

final class _Devices implements AppDeviceProvider {
  @override
  Future<AppDevice> get() async => const AppDevice(
    id: 'installation-id',
    platform: 'IOS',
    appVersion: '1.0.0',
  );
}

final class _Repository implements AppConfigRepository {
  _Repository(this.result);
  final FutureOr<Result<AppConfig>> result;

  @override
  Future<Result<AppConfig>> fetch({
    required String platform,
    required String appVersion,
  }) async => result;
}
