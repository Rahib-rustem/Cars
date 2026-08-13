import 'package:flutter_secure_storage/flutter_secure_storage.dart';

abstract interface class TelemetryConsentStore {
  Future<bool> read();
  Future<void> write(bool enabled);
  Future<void> clear();
}

final class SecureTelemetryConsentStore implements TelemetryConsentStore {
  const SecureTelemetryConsentStore(this._storage);
  static const _key = 'privacy_telemetry_consent_v1';
  final FlutterSecureStorage _storage;

  @override
  Future<bool> read() async => (await _storage.read(key: _key)) == 'true';

  @override
  Future<void> write(bool enabled) =>
      _storage.write(key: _key, value: enabled.toString());

  @override
  Future<void> clear() => _storage.delete(key: _key);
}
