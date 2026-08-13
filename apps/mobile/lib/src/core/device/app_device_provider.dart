import 'dart:math';

import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:package_info_plus/package_info_plus.dart';

import 'package:avtoline_mobile/src/core/device/app_device.dart';
import 'package:avtoline_mobile/src/core/network/network_providers.dart';

abstract interface class AppDeviceProvider {
  Future<AppDevice> get();
}

final class PlatformAppDeviceProvider implements AppDeviceProvider {
  PlatformAppDeviceProvider(this._storage, {Random? random})
    : _random = random ?? Random.secure();

  static const _deviceIdKey = 'app_installation_id';

  final FlutterSecureStorage _storage;
  final Random _random;

  @override
  Future<AppDevice> get() async {
    var deviceId = await _storage.read(key: _deviceIdKey);
    if (deviceId == null || deviceId.isEmpty) {
      deviceId = List.generate(
        32,
        (_) => _random.nextInt(16).toRadixString(16),
      ).join();
      await _storage.write(key: _deviceIdKey, value: deviceId);
    }
    final package = await PackageInfo.fromPlatform();
    return AppDevice(
      id: deviceId,
      platform: defaultTargetPlatform == TargetPlatform.iOS ? 'IOS' : 'ANDROID',
      appVersion: package.version,
    );
  }
}

final appDeviceProvider = Provider<AppDeviceProvider>((ref) {
  return PlatformAppDeviceProvider(ref.watch(secureStorageProvider));
});
