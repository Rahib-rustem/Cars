import 'package:flutter/foundation.dart';

import 'package:avtoline_mobile/src/core/device/app_device_provider.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/bootstrap/domain/app_config.dart';
import 'package:avtoline_mobile/src/features/bootstrap/domain/app_config_repository.dart';

enum AppBootstrapStatus {
  checking,
  ready,
  degraded,
  maintenance,
  updateRequired,
}

final class AppBootstrapController extends ChangeNotifier {
  AppBootstrapController(
    AppConfigRepository repository,
    AppDeviceProvider devices, {
    Duration timeout = const Duration(seconds: 4),
  }) : this._(repository, devices, timeout);

  AppBootstrapController._(this._repository, this._devices, this._timeout);

  final AppConfigRepository _repository;
  final AppDeviceProvider _devices;
  final Duration _timeout;
  AppBootstrapStatus status = AppBootstrapStatus.checking;
  AppConfig? config;
  AppFailure? failure;
  bool _loading = false;

  Future<void> load() async {
    if (_loading) return;
    _loading = true;
    status = AppBootstrapStatus.checking;
    failure = null;
    notifyListeners();
    try {
      final device = await _devices.get();
      final result = await _repository
          .fetch(platform: device.platform, appVersion: device.appVersion)
          .timeout(_timeout);
      switch (result) {
        case Success(value: final value):
          config = value;
          status = value.maintenance
              ? AppBootstrapStatus.maintenance
              : value.updateRequired
              ? AppBootstrapStatus.updateRequired
              : AppBootstrapStatus.ready;
        case Failure(failure: final nextFailure):
          // Availability config must never make a healthy installed app unusable
          // merely because the bootstrap endpoint is temporarily unreachable.
          failure = nextFailure;
          status = AppBootstrapStatus.degraded;
      }
    } on Object {
      status = AppBootstrapStatus.degraded;
      failure = const UnexpectedFailure();
    } finally {
      _loading = false;
      notifyListeners();
    }
  }
}
