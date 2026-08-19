import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Persists the user's manual language/theme overrides — mirrors
/// TelemetryConsentStore's shape (same secure-storage mechanism as every
/// other small persisted flag in this app; no separate local-storage
/// pattern introduced).
abstract interface class AppSettingsStore {
  Future<String?> readLocale();
  Future<void> writeLocale(String? languageCode);
  Future<String?> readThemeMode();
  Future<void> writeThemeMode(String mode);
}

final class SecureAppSettingsStore implements AppSettingsStore {
  const SecureAppSettingsStore(this._storage);

  static const _localeKey = 'settings_locale_override_v1';
  static const _themeModeKey = 'settings_theme_mode_v1';

  final FlutterSecureStorage _storage;

  @override
  Future<String?> readLocale() => _storage.read(key: _localeKey);

  @override
  Future<void> writeLocale(String? languageCode) => languageCode == null
      ? _storage.delete(key: _localeKey)
      : _storage.write(key: _localeKey, value: languageCode);

  @override
  Future<String?> readThemeMode() => _storage.read(key: _themeModeKey);

  @override
  Future<void> writeThemeMode(String mode) =>
      _storage.write(key: _themeModeKey, value: mode);
}
