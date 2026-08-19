import 'package:flutter/material.dart';

import 'package:avtoline_mobile/src/core/settings/app_settings_store.dart';

final class AppSettingsController extends ChangeNotifier {
  AppSettingsController(this._store);

  final AppSettingsStore _store;

  /// Null means "follow the device locale" — MaterialApp falls back to its
  /// own resolution callback whenever this is null.
  Locale? localeOverride;
  ThemeMode themeMode = ThemeMode.system;
  bool initialized = false;

  Future<void> initialize() async {
    final localeCode = await _store.readLocale();
    if (localeCode != null) localeOverride = Locale(localeCode);
    themeMode = _themeModeFrom(await _store.readThemeMode());
    initialized = true;
    notifyListeners();
  }

  Future<void> setLocale(Locale? locale) async {
    await _store.writeLocale(locale?.languageCode);
    localeOverride = locale;
    notifyListeners();
  }

  Future<void> setThemeMode(ThemeMode mode) async {
    await _store.writeThemeMode(mode.name);
    themeMode = mode;
    notifyListeners();
  }

  static ThemeMode _themeModeFrom(String? value) => switch (value) {
    'light' => ThemeMode.light,
    'dark' => ThemeMode.dark,
    _ => ThemeMode.system,
  };
}
