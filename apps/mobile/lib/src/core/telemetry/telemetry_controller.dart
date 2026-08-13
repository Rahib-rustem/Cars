import 'package:flutter/foundation.dart';

import 'package:avtoline_mobile/src/core/telemetry/telemetry_backend.dart';
import 'package:avtoline_mobile/src/core/telemetry/telemetry_consent_store.dart';
import 'package:avtoline_mobile/src/core/telemetry/telemetry_sanitizer.dart';

final class TelemetryController extends ChangeNotifier {
  TelemetryController(this._backend, this._consent, this._sanitizer);

  final TelemetryBackend _backend;
  final TelemetryConsentStore _consent;
  final TelemetrySanitizer _sanitizer;
  bool enabled = false;
  bool initialized = false;

  Future<void> initialize() async {
    enabled = await _consent.read();
    await _backend.setCollectionEnabled(enabled);
    initialized = true;
    notifyListeners();
  }

  Future<void> setEnabled(bool value) async {
    await _backend.setCollectionEnabled(value);
    await _consent.write(value);
    enabled = value;
    notifyListeners();
  }

  Future<void> recordError(
    Object error,
    StackTrace stackTrace, {
    bool fatal = false,
    String reason = 'unhandled',
  }) async {
    if (!enabled) return;
    await _backend.recordError(
      _sanitizer.message(error),
      stackTrace,
      fatal: fatal,
      reason: _sanitizer.message(reason),
    );
  }

  Future<void> event(String name, Map<String, Object?> attributes) async {
    if (!enabled || !_validEventName(name)) return;
    await _backend.event(name, _sanitizer.attributes(attributes));
  }

  bool _validEventName(String value) =>
      RegExp(r'^[a-z][a-z0-9_]{0,39}$').hasMatch(value);
}
