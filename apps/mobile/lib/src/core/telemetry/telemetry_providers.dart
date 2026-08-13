import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/legacy.dart';
import 'package:firebase_core/firebase_core.dart';

import 'package:avtoline_mobile/src/core/network/network_providers.dart';
import 'package:avtoline_mobile/src/core/telemetry/firebase_telemetry_backend.dart';
import 'package:avtoline_mobile/src/core/telemetry/telemetry_backend.dart';
import 'package:avtoline_mobile/src/core/telemetry/telemetry_consent_store.dart';
import 'package:avtoline_mobile/src/core/telemetry/telemetry_controller.dart';
import 'package:avtoline_mobile/src/core/telemetry/telemetry_sanitizer.dart';

final telemetryBackendProvider = Provider<TelemetryBackend>(
  (_) => Firebase.apps.isEmpty
      ? const NoopTelemetryBackend()
      : const FirebaseTelemetryBackend(),
);

final telemetryConsentStoreProvider = Provider<TelemetryConsentStore>(
  (ref) => SecureTelemetryConsentStore(ref.watch(secureStorageProvider)),
);

final telemetryControllerProvider = ChangeNotifierProvider<TelemetryController>(
  (ref) => TelemetryController(
    ref.watch(telemetryBackendProvider),
    ref.watch(telemetryConsentStoreProvider),
    const TelemetrySanitizer(),
  ),
);
