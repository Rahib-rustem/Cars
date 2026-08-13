import 'package:avtoline_mobile/src/core/telemetry/telemetry_backend.dart';
import 'package:avtoline_mobile/src/core/telemetry/telemetry_consent_store.dart';
import 'package:avtoline_mobile/src/core/telemetry/telemetry_controller.dart';
import 'package:avtoline_mobile/src/core/telemetry/telemetry_sanitizer.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('collection is disabled by default and emits nothing', () async {
    final backend = _Backend();
    final controller = TelemetryController(
      backend,
      _Consent(false),
      const TelemetrySanitizer(),
    );

    await controller.initialize();
    await controller.event('catalog_opened', {'screen': 'catalog'});
    await controller.recordError(
      StateError('owner@example.com'),
      StackTrace.current,
    );

    expect(backend.collectionStates, [false]);
    expect(backend.events, isEmpty);
    expect(backend.errors, isEmpty);
  });

  test('consent enables SDKs and telemetry payload is sanitized', () async {
    final backend = _Backend();
    final consent = _Consent(false);
    final controller = TelemetryController(
      backend,
      consent,
      const TelemetrySanitizer(),
    );
    await controller.initialize();

    await controller.setEnabled(true);
    await controller.event('login_completed', {
      'result': 'success',
      'phone': '+994501234567',
    });
    await controller.recordError(
      StateError('Bearer access-secret'),
      StackTrace.current,
    );

    expect(consent.value, isTrue);
    expect(backend.collectionStates, [false, true]);
    expect(backend.events.single.$2['phone'], TelemetrySanitizer.redacted);
    expect(backend.errors.single, isNot(contains('access-secret')));
  });

  test('rejects arbitrary analytics event names', () async {
    final backend = _Backend();
    final controller = TelemetryController(
      backend,
      _Consent(true),
      const TelemetrySanitizer(),
    );
    await controller.initialize();

    await controller.event('user@example.com', const {});

    expect(backend.events, isEmpty);
  });
}

final class _Consent implements TelemetryConsentStore {
  _Consent(this.value);
  bool value;
  @override
  Future<bool> read() async => value;
  @override
  Future<void> write(bool enabled) async => value = enabled;
  @override
  Future<void> clear() async => value = false;
}

final class _Backend implements TelemetryBackend {
  final collectionStates = <bool>[];
  final events = <(String, Map<String, Object>)>[];
  final errors = <String>[];

  @override
  Future<void> setCollectionEnabled(bool enabled) async {
    collectionStates.add(enabled);
  }

  @override
  Future<void> event(String name, Map<String, Object> attributes) async {
    events.add((name, attributes));
  }

  @override
  Future<void> recordError(
    Object error,
    StackTrace stackTrace, {
    required bool fatal,
    required String reason,
  }) async {
    errors.add('$error $reason');
  }
}
